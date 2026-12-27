const test = require("node:test");
const assert = require("node:assert/strict");

const validateEnquiry = require("../src/utils/validateEnquiry");

const valid = {
  fullName: "Test Customer",
  phone: "9876543210",
  email: "customer@example.com",
  occasion: "Birthday",
  message: "I would like to order homemade sweets.",
};

test("Accepts valid enquiry and normalizes phone", () => {
  const result = validateEnquiry(valid);

  assert.equal(result.error, undefined);
  assert.equal(result.value.phone, "+919876543210");
});

test("Accepts formatted Indian mobile number", () => {
  const result = validateEnquiry({
    ...valid,
    phone: "+91 98765 43210",
  });

  assert.equal(result.value.phone, "+919876543210");
});

test("Allows optional fields to be omitted", () => {
  const result = validateEnquiry({
    fullName: valid.fullName,
    phone: valid.phone,
    message: valid.message,
  });

  assert.equal(result.value.email, "");
  assert.equal(result.value.occasion, "");
});

test("Ignores unauthorized status and extra fields", () => {
  const result = validateEnquiry({
    ...valid,
    status: "Resolved",
    role: "admin",
  });

  assert.equal(result.value.status, undefined);
  assert.equal(result.value.role, undefined);
});

const invalidCases = [
  ["Rejects missing name", { fullName: "" }],
  ["Rejects invalid phone", { phone: "12345" }],
  ["Rejects invalid email", { email: "not-an-email" }],
  ["Rejects empty message", { message: "" }],
  ["Rejects excessive message", { message: "a".repeat(2001) }],
  ["Rejects object input", { phone: { number: 123 } }],
  ["Rejects excessive occasion", { occasion: "a".repeat(201) }],
];

for (const [name, changes] of invalidCases) {
  test(name, () => {
    assert.ok(validateEnquiry({ ...valid, ...changes }).error);
  });
}

test("Rejects null request body", () => {
  assert.ok(validateEnquiry(null).error);
});
