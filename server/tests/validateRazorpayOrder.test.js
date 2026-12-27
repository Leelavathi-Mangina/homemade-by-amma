
const test = require("node:test");
const assert = require("node:assert/strict");

const validateRazorpayOrder = require(
  "../src/utils/validateRazorpayOrder"
);

// Expected values from our database
const expectedOrderId = "order_ABC123";
const expectedReceipt = "ORD-000014";
const expectedAmount = 900000;

// Mock Razorpay API response
const validOrder = {
  id: expectedOrderId,
  receipt: expectedReceipt,
  amount: expectedAmount,
  currency: "INR",
  status: "created",
};

// Valid gateway statuses
const validStatuses = [
  "created",
  "attempted",
  "paid",
];

for (const status of validStatuses) {
  test(`Accepts valid Razorpay order with ${status} status`, () => {
    const razorpayOrder = {
      ...validOrder,
      status,
    };

    const result = validateRazorpayOrder(
      razorpayOrder,
      expectedOrderId,
      expectedReceipt,
      expectedAmount
    );

    assert.equal(result, true);
  });
}

// Invalid gateway responses
const invalidTestCases = [
  {
    name: "Rejects missing Razorpay order",
    input: null,
    error: /Razorpay order not found/,
  },
  {
    name: "Rejects incorrect Razorpay order ID",
    input: {
      ...validOrder,
      id: "order_XYZ456",
    },
    error: /Razorpay order ID mismatch/,
  },
  {
    name: "Rejects incorrect receipt",
    input: {
      ...validOrder,
      receipt: "ORD-000015",
    },
    error: /Razorpay order receipt mismatch/,
  },
  {
    name: "Rejects incorrect amount",
    input: {
      ...validOrder,
      amount: 450000,
    },
    error: /Razorpay order amount mismatch/,
  },
  {
    name: "Rejects incorrect currency",
    input: {
      ...validOrder,
      currency: "USD",
    },
    error: /Razorpay order currency mismatch/,
  },
  {
    name: "Rejects unknown order status",
    input: {
      ...validOrder,
      status: "unknown",
    },
    error: /Invalid Razorpay order status/,
  },
  {
    name: "Rejects missing order status",
    input: {
      ...validOrder,
      status: undefined,
    },
    error: /Invalid Razorpay order status/,
  },
  {
    name: "Rejects amount received as a string",
    input: {
      ...validOrder,
      amount: "900000",
    },
    error: /Razorpay order amount mismatch/,
  },
  {
    name: "Rejects missing receipt",
    input: {
      ...validOrder,
      receipt: undefined,
    },
    error: /Razorpay order receipt mismatch/,
  },
];

for (const testCase of invalidTestCases) {
  test(testCase.name, () => {
    assert.throws(
      () =>
        validateRazorpayOrder(
          testCase.input,
          expectedOrderId,
          expectedReceipt,
          expectedAmount
        ),
      testCase.error
    );
  });
}
