const test = require("node:test");
const assert = require("node:assert/strict");

const validateCapturedPayment = require(
  "../src/utils/validateCapturedPayment"
);

const validPayment = {
  id: "pay_ABC123",
  order_id: "order_ABC123",
  amount: 45000,
  currency: "INR",
  status: "captured",
  captured: true,
  amount_refunded: 0,
  refund_status: null,
};

function validate(payment) {
  return validateCapturedPayment(
    payment,
    "pay_ABC123",
    "order_ABC123",
    45000
  );
}

test("Accepts fully captured payment", () => {
  assert.equal(validate(validPayment), true);
});

test("Rejects missing payment", () => {
  assert.equal(validate(null), false);
});

const invalidCases = [
  ["Incorrect payment ID", { id: "pay_OTHER" }],
  ["Incorrect order ID", { order_id: "order_OTHER" }],
  ["Incorrect amount", { amount: 100 }],
  ["Incorrect currency", { currency: "USD" }],
  ["Authorized payment", { status: "authorized" }],
  ["Failed payment", { status: "failed" }],
  ["Created payment", { status: "created" }],
  ["Refunded payment", { status: "refunded" }],
  ["Not captured", { captured: false }],
  ["Missing capture flag", { captured: undefined }],
  ["Partial refund", { amount_refunded: 100 }],
  ["Refund status present", { refund_status: "partial" }],
  ["Missing refund information", { refund_status: undefined }],
  ["String amount", { amount: "45000" }],
];

for (const [name, changes] of invalidCases) {
  test(`Rejects ${name}`, () => {
    assert.equal(
      validate({ ...validPayment, ...changes }),
      false
    );
  });
}
