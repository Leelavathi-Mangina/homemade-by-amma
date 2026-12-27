const test = require("node:test");
const assert = require("node:assert/strict");

const {
  validateBusinessContact,
  isSupportedImage,
} = require("../src/utils/businessSettingsValidation");

const valid = {
  phone: "9876543210",
  email: "example@example.com",
  whatsapp: "+91 9876543210",
  location: "Andhra Pradesh, India",
};

test("Normalizes business contact information", () => {
  const data = validateBusinessContact(valid);
  assert.equal(data.phone, "+919876543210");
  assert.equal(data.whatsapp, "+919876543210");
});

test("Allows unconfigured contact details", () => {
  const data = validateBusinessContact({
    phone: "",
    email: "",
    whatsapp: "",
    location: "",
  });
  assert.equal(data.email, "");
});

test("Rejects invalid phone", () => {
  assert.throws(() => validateBusinessContact({
    ...valid,
    phone: "12345",
  }));
});

test("Rejects invalid email", () => {
  assert.throws(() => validateBusinessContact({
    ...valid,
    email: "invalid",
  }));
});

test("Rejects non-string fields", () => {
  assert.throws(() => validateBusinessContact({
    ...valid,
    phone: {},
  }));
});

test("Rejects excessively long location", () => {
  assert.throws(() => validateBusinessContact({
    ...valid,
    location: "a".repeat(161),
  }));
});

test("Does not accept a client supplied role", () => {
  assert.equal(
    validateBusinessContact({ ...valid, role: "admin" }).role,
    undefined
  );
});

test("Rejects non-image data", () => {
  assert.equal(
    isSupportedImage(Buffer.from("not an image")),
    false
  );
});

test("Recognizes JPEG header", () => {
  assert.equal(
    isSupportedImage(Buffer.from([255, 216, 255])),
    true
  );
});

test("Recognizes PNG header", () => {
  assert.equal(
    isSupportedImage(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    true
  );
});
