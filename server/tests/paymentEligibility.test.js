
const test = require("node:test");
const assert = require("node:assert/strict");

const getPaymentEligibility = require(
  "../src/utils/paymentEligibility"
);

const ORDER_STATUS = require(
  "../src/constants/orderStatus"
);

const PAYMENT_STATUS = require(
  "../src/constants/paymentStatus"
);

const normalItems = [
  { isLargeOrder: false },
];

const largeItems = [
  { isLargeOrder: true },
];

const mixedItems = [
  { isLargeOrder: false },
  { isLargeOrder: true },
];

const testCases = [
  {
    name: "Normal pending order can be paid",
    items: normalItems,
    status: ORDER_STATUS.PENDING,
    paymentStatus: PAYMENT_STATUS.PENDING,
    expected: true,
  },
  {
    name: "Normal confirmed order can be paid",
    items: normalItems,
    status: ORDER_STATUS.CONFIRMED,
    paymentStatus: PAYMENT_STATUS.PENDING,
    expected: true,
  },
  {
    name: "Large pending order cannot be paid",
    items: largeItems,
    status: ORDER_STATUS.PENDING,
    paymentStatus: PAYMENT_STATUS.PENDING,
    expected: false,
  },
  {
    name: "Large confirmed order can be paid",
    items: largeItems,
    status: ORDER_STATUS.CONFIRMED,
    paymentStatus: PAYMENT_STATUS.PENDING,
    expected: true,
  },
  {
    name: "Cancelled order cannot be paid",
    items: normalItems,
    status: ORDER_STATUS.CANCELLED,
    paymentStatus: PAYMENT_STATUS.PENDING,
    expected: false,
  },
  {
    name: "Already paid order cannot be paid again",
    items: normalItems,
    status: ORDER_STATUS.PENDING,
    paymentStatus: PAYMENT_STATUS.PAID,
    expected: false,
  },
  {
    name: "Refunded order cannot be paid again",
    items: normalItems,
    status: ORDER_STATUS.CONFIRMED,
    paymentStatus: PAYMENT_STATUS.REFUNDED,
    expected: false,
  },
  {
    name: "Normal failed payment is business eligible for retry",
    items: normalItems,
    status: ORDER_STATUS.PENDING,
    paymentStatus: PAYMENT_STATUS.FAILED,
    expected: true,
  },
  {
    name: "Unconfirmed large order cannot retry payment",
    items: largeItems,
    status: ORDER_STATUS.PENDING,
    paymentStatus: PAYMENT_STATUS.FAILED,
    expected: false,
  },
  {
    name: "Preparing order cannot initiate payment",
    items: normalItems,
    status: ORDER_STATUS.PREPARING,
    paymentStatus: PAYMENT_STATUS.PENDING,
    expected: false,
  },
  {
    name: "Delivered order cannot initiate payment",
    items: normalItems,
    status: ORDER_STATUS.DELIVERED,
    paymentStatus: PAYMENT_STATUS.PENDING,
    expected: false,
  },
  {
    name: "Mixed pending order requires confirmation",
    items: mixedItems,
    status: ORDER_STATUS.PENDING,
    paymentStatus: PAYMENT_STATUS.PENDING,
    expected: false,
  },
  {
    name: "Mixed confirmed order can be paid",
    items: mixedItems,
    status: ORDER_STATUS.CONFIRMED,
    paymentStatus: PAYMENT_STATUS.PENDING,
    expected: true,
  },
  {
    name: "Invalid payment status is rejected",
    items: normalItems,
    status: ORDER_STATUS.PENDING,
    paymentStatus: "Unknown",
    expected: false,
  },
];

for (const testCase of testCases) {
  test(testCase.name, () => {
    const order = {
      items: testCase.items,
      status: testCase.status,
      paymentStatus: testCase.paymentStatus,
    };

    const result = getPaymentEligibility(order);

    assert.equal(result.canPay, testCase.expected);

    assert.equal(
      result.hasLargeOrder,
      testCase.items.some(
        (item) => item.isLargeOrder === true
      )
    );

    if (testCase.expected) {
      assert.equal(
        result.paymentUnavailableReason,
        null
      );
    } else {
      assert.equal(
        typeof result.paymentUnavailableReason,
        "string"
      );

      assert.ok(
        result.paymentUnavailableReason.length > 0
      );
    }
  });
}
