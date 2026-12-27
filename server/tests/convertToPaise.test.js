
const test = require("node:test");
const assert = require("node:assert/strict");

const convertToPaise = require(
  "../src/utils/convertToPaise"
);

// Valid payment amounts
const validTestCases = [
  {
    name: "Converts whole rupees to paise",
    input: 450,
    expected: 45000,
  },
  {
    name: "Converts decimal rupees to paise",
    input: 450.50,
    expected: 45050,
  },
  {
    name: "Handles floating-point precision for 19.99",
    input: 19.99,
    expected: 1999,
  },
  {
    name: "Handles floating-point precision for 0.29",
    input: 0.29,
    expected: 29,
  },
  {
    name: "Converts one paisa correctly",
    input: 0.01,
    expected: 1,
  },
  {
    name: "Converts large-order amount correctly",
    input: 9000,
    expected: 900000,
  },
  {
    name: "Handles floating-point addition",
    input: 0.1 + 0.2,
    expected: 30,
  },
];

// Invalid payment amounts
const invalidTestCases = [
  {
    name: "Rejects zero amount",
    input: 0,
  },
  {
    name: "Rejects negative amount",
    input: -450,
  },
  {
    name: "Rejects string amount",
    input: "450",
  },
  {
    name: "Rejects NaN",
    input: NaN,
  },
  {
    name: "Rejects Infinity",
    input: Infinity,
  },
  {
    name: "Rejects negative Infinity",
    input: -Infinity,
  },
  {
    name: "Rejects undefined",
    input: undefined,
  },
  {
    name: "Rejects null",
    input: null,
  },
  {
    name: "Rejects amount that rounds to zero paise",
    input: 0.001,
  },
  {
    name: "Rejects unsafe integer after conversion",
    input: Number.MAX_SAFE_INTEGER,
  },
];

// Test valid amounts
for (const testCase of validTestCases) {
  test(testCase.name, () => {
    const result = convertToPaise(testCase.input);

    assert.equal(result, testCase.expected);

    assert.ok(Number.isSafeInteger(result));

    assert.ok(result > 0);
  });
}

// Test invalid amounts
for (const testCase of invalidTestCases) {
  test(testCase.name, () => {
    assert.throws(
      () => convertToPaise(testCase.input),
      /Invalid payment amount/
    );
  });
}
