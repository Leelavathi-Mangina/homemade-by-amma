const test = require("node:test");
const assert = require("node:assert/strict");

const summarizeOrders = require("../src/utils/dashboardStats");

const verifiedOrder = {
  status: "Preparing",
  paymentStatus: "Paid",
  paymentCreationStatus: "created",
  paymentVerifiedAt: new Date(),
  razorpayOrderId: "order_example",
  razorpayPaymentId: "pay_example",
  totalAmount: 9000,
  items: [{ isLargeOrder: true }],
};

test("Empty dashboard returns zero totals", () => {
  const stats = summarizeOrders([]);

  assert.equal(stats.totalOrders, 0);
  assert.equal(stats.netAmountInPaise, 0);
});

test("Counts verified captured payment", () => {
  const stats = summarizeOrders([verifiedOrder]);

  assert.equal(stats.verifiedPayments, 1);
  assert.equal(stats.preparingOrders, 1);
  assert.equal(stats.receivedAmountInPaise, 900000);
  assert.equal(stats.netAmountInPaise, 900000);
});

test("Subtracts confirmed full refund", () => {
  const refundedOrder = {
    ...verifiedOrder,
    status: "Cancelled",
    paymentStatus: "Refunded",
    totalAmount: 450,
    refundStatus: "processed",
    refundProcessedAt: new Date(),
    refundAmountInPaise: 45000,
    razorpayRefundId: "rfnd_example",
  };

  const stats = summarizeOrders([
    verifiedOrder,
    refundedOrder,
  ]);

  assert.equal(stats.receivedAmountInPaise, 945000);
  assert.equal(stats.refundedAmountInPaise, 45000);
  assert.equal(stats.completedRefunds, 1);
  assert.equal(stats.netAmountInPaise, 900000);
});

test("Excludes historical unverified paid order", () => {
  const stats = summarizeOrders([{
    status: "Delivered",
    paymentStatus: "Paid",
    totalAmount: 5000,
  }]);

  assert.equal(stats.receivedAmountInPaise, 0);
  assert.equal(stats.ordersRequiringReview, 1);
});

test("Excludes unverified refunded order", () => {
  const stats = summarizeOrders([{
    ...verifiedOrder,
    paymentStatus: "Refunded",
    refundStatus: "pending",
  }]);

  assert.equal(stats.completedRefunds, 0);
  assert.equal(stats.netAmountInPaise, 0);
  assert.equal(stats.ordersRequiringReview, 1);
});

test("Pending refund is not treated as completed", () => {
  const stats = summarizeOrders([{
    ...verifiedOrder,
    refundStatus: "pending",
  }]);

  assert.equal(stats.pendingRefunds, 1);
  assert.equal(stats.completedRefunds, 0);
  assert.equal(stats.refundedAmountInPaise, 0);
});

test("Multiple large items count as one large order", () => {
  const stats = summarizeOrders([{
    status: "Pending",
    paymentStatus: "Pending",
    totalAmount: 9000,
    items: [
      { isLargeOrder: true },
      { isLargeOrder: true },
    ],
  }]);

  assert.equal(stats.largeOrders, 1);
  assert.equal(stats.largeOrdersAwaitingConfirmation, 1);
});

test("Reconciliation-required orders are flagged", () => {
  const stats = summarizeOrders([{
    status: "Pending",
    paymentStatus: "Pending",
    paymentCreationStatus: "reconciliation_required",
  }]);

  assert.equal(stats.ordersRequiringReview, 1);
});
