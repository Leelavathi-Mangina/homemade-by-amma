const test = require("node:test");
const assert = require("node:assert/strict");
const validate = require("../src/utils/validateProductCreation");

const valid = {
  productId: "001",
  name: "Sunnundalu",
  slug: "sunnundalu",
  category: "507f1f77bcf86cd799439011",
  shortDescription: "Traditional homemade sweet",
  description: "Homemade Andhra sweet",
  shelfLife: "Demo only",
  price: 500,
};

test("Accepts valid product creation", () => {
  assert.equal(validate(valid).price, 500);
});

test("Applies product configuration defaults", () => {
  const result = validate(valid);
  assert.equal(result.unit, "kg");
  assert.equal(result.minOrderQuantity, 1);
  assert.equal(result.quantityStep, 0.5);
  assert.equal(result.estimatedDeliveryDays, 3);
  assert.equal(result.largeOrderThreshold, 20);
});

test("New product remains unavailable", () => {
  assert.equal(validate({...valid, isAvailable: true}).isAvailable, false);
});

test("Rejects missing name", () => {
  assert.throws(() => validate({...valid, name: ""}));
});

test("Rejects invalid price", () => {
  for (const price of [0, -5, "500", NaN, Infinity, null]) {
    assert.throws(() => validate({...valid, price}));
  }
});

test("Rejects invalid category", () => {
  assert.throws(() => validate({...valid, category: "invalid"}));
});

test("Rejects invalid quantity settings", () => {
  assert.throws(() => validate({...valid, quantityStep: 0}));
  assert.throws(() => validate({...valid, minOrderQuantity: -1}));
});

test("Rejects invalid boolean settings", () => {
  assert.throws(() => validate({...valid, featured: "true"}));
});

test("Ignores arbitrary image references and extra fields", () => {
  const result = validate({
    ...valid,
    images: [{url: "example", publicId: "example"}],
    _id: "invalid",
  });

  assert.equal(result.images, undefined);
  assert.equal(result._id, undefined);
});

test("Rejects reserved product ID", () => {
  assert.throws(() => validate({...valid, productId: "new"}));
});