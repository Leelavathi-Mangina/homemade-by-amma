
const test = require("node:test");
const assert = require("node:assert/strict");

const getPaymentRetryEligibility = require(
  "../src/utils/getPaymentRetryEligibility"
);

const expectedOrderId = "order_ABC123";
const expectedAmount = 900000;

// Mock failed Razorpay payment
const failedPayment = {
  id: "pay_ABC123",
  order_id: expectedOrderId,
  amount: expectedAmount,
  currency: "INR",
  status: "failed",
  captured: false,
  amount_refunded: 0,
  refund_status: null,
};

// Eligible retry scenarios
const validTestCases = [
  {
    name: "Allows retry after a single failed payment",
    payments: [failedPayment],
  },
  {
    name: "Allows retry after multiple failed payments",
    payments: [
      failedPayment,
      {
        ...failedPayment,
        id: "pay_XYZ456",
      },
    ],
  },
];

for (const testCase of validTestCases) {
  test(testCase.name, () => {
    const result = getPaymentRetryEligibility(
      testCase.payments,
      expectedOrderId,
      expectedAmount
    );

    assert.equal(result.canRetry, true);
    assert.equal(result.retryUnavailableReason, null);
  });
}

// Ineligible retry scenarios
const invalidTestCases = [
  {
    name: "Rejects empty payment collection",
    payments: [],
  },
  {
    name: "Rejects invalid payment collection",
    payments: null,
  },
  {
    name: "Rejects missing payment object",
    payments: [null],
  },
  {
    name: "Rejects missing payment ID",
    payments: [
      { ...failedPayment, id: undefined },
    ],
  },
  {
    name: "Rejects empty payment ID",
    payments: [
      { ...failedPayment, id: " " },
    ],
  },
  {
    name: "Rejects duplicate payment IDs",
    payments: [
      failedPayment,
      { ...failedPayment },
    ],
  },
  {
    name: "Rejects incorrect gateway order ID",
    payments: [
      { ...failedPayment, order_id: "order_WRONG" },
    ],
  },
  {
    name: "Rejects incorrect payment amount",
    payments: [
      { ...failedPayment, amount: 450000 },
    ],
  },
  {
    name: "Rejects incorrect currency",
    payments: [
      { ...failedPayment, currency: "USD" },
    ],
  },
  {
    name: "Blocks retry for created payment",
    payments: [
      { ...failedPayment, status: "created" },
    ],
  },
  {
    name: "Blocks retry for authorized payment",
    payments: [
      { ...failedPayment, status: "authorized" },
    ],
  },
  {
    name: "Blocks retry for captured payment",
    payments: [
      {
        ...failedPayment,
        status: "captured",
        captured: true,
      },
    ],
  },
  {
    name: "Blocks retry for refunded payment",
    payments: [
      {
        ...failedPayment,
        status: "refunded",
        captured: true,
        amount_refunded: expectedAmount,
        refund_status: "full",
      },
    ],
  },
  {
    name: "Rejects unknown payment status",
    payments: [
      { ...failedPayment, status: "unknown" },
    ],
  },
  {
    name: "Blocks retry when one attempt is authorized",
    payments: [
      failedPayment,
      {
        ...failedPayment,
        id: "pay_XYZ456",
        status: "authorized",
      },
    ],
  },
  {
    name: "Rejects failed payment with captured flag",
    payments: [
      { ...failedPayment, captured: true },
    ],
  },
  {
    name: "Rejects failed payment with refunded amount",
    payments: [
      { ...failedPayment, amount_refunded: 100000 },
    ],
  },
  {
    name: "Rejects failed payment with refund status",
    payments: [
      { ...failedPayment, refund_status: "partial" },
    ],
  },
  {
    name: "Rejects missing capture information",
    payments: [
      { ...failedPayment, captured: undefined },
    ],
  },
];

for (const testCase of invalidTestCases) {
  test(testCase.name, () => {
    const result = getPaymentRetryEligibility(
      testCase.payments,
      expectedOrderId,
      expectedAmount
    );

    assert.equal(result.canRetry, false);

    assert.equal(
      typeof result.retryUnavailableReason,
      "string"
    );

    assert.ok(
      result.retryUnavailableReason.trim().length > 0
    );
  });
}
