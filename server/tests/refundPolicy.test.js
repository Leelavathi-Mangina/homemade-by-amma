const test = require("node:test");
const assert = require("node:assert/strict");

const {
  getRefundEligibility,
  isMatchingRefund,
  isFullRefundConfirmed,
} = require("../src/utils/refundPolicy");

const order = {
  status: "Pending",
  paymentStatus: "Paid",
  paymentCreationStatus: "created",
  paymentVerifiedAt: new Date(),
  razorpayOrderId: "order_ABC123",
  razorpayPaymentId: "pay_ABC123",
  refundStatus: "idle",
  refundOperationId: "",
  razorpayRefundId: "",
};

test("Paid pending order is refund eligible", () => {
  assert.equal(getRefundEligibility(order).canRefund, true);
});

test("Paid confirmed order is refund eligible", () => {
  assert.equal(
    getRefundEligibility({
      ...order,
      status: "Confirmed",
    }).canRefund,
    true
  );
});

test("Preparing order requires exceptional approval", () => {
  assert.equal(
    getRefundEligibility({
      ...order,
      status: "Preparing",
    }).canRefund,
    false
  );
});

test("Preparing order permits explicit exceptional refund", () => {
  assert.equal(
    getRefundEligibility({
      ...order,
      status: "Preparing",
    }, true).canRefund,
    true
  );
});

for (const changes of [
  { status: "Delivered" },
  { status: "Cancelled" },
  { paymentStatus: "Pending" },
  { paymentStatus: "Refunded" },
  { paymentVerifiedAt: null },
  { razorpayPaymentId: "" },
  { refundStatus: "creating" },
  { refundOperationId: "existing-operation" },
  { refundStatus: "reconciliation_required" },
]) {
  test(`Reject refund: ${JSON.stringify(changes)}`, () => {
    assert.equal(
      getRefundEligibility({
        ...order,
        ...changes,
      }).canRefund,
      false
    );
  });
}

const refundOrder = {
  ...order,
  refundAmountInPaise: 45000,
  refundOperationId: "operation123",
};

const refund = {
  id: "rfnd_ABC123",
  entity: "refund",
  payment_id: "pay_ABC123",
  currency: "INR",
  amount: 45000,
  receipt: "operation123",
  status: "processed",
};

test("Valid full refund response", () => {
  assert.equal(isMatchingRefund(refund, refundOrder), true);
});

for (const changes of [
  { amount: 10000 },
  { currency: "USD" },
  { payment_id: "pay_OTHER" },
  { receipt: "wrong-operation" },
  { status: "unknown" },
]) {
  test(`Reject refund response: ${JSON.stringify(changes)}`, () => {
    assert.equal(
      isMatchingRefund({
        ...refund,
        ...changes,
      }, refundOrder),
      false
    );
  });
}

const payment = {
  id: "pay_ABC123",
  order_id: "order_ABC123",
  amount: 45000,
  currency: "INR",
  status: "refunded",
  amount_refunded: 45000,
  refund_status: "full",
};

test("Confirmed full refund", () => {
  assert.equal(
    isFullRefundConfirmed(payment, refundOrder),
    true
  );
});

test("Partial refund rejected", () => {
  assert.equal(
    isFullRefundConfirmed({
      ...payment,
      amount_refunded: 10000,
      refund_status: "partial",
    }, refundOrder),
    false
  );
});

test("Still captured payment cannot be marked Refunded", () => {
  assert.equal(
    isFullRefundConfirmed({
      ...payment,
      status: "captured",
    }, refundOrder),
    false
  );
});