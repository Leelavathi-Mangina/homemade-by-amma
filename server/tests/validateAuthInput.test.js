const test = require("node:test");
const assert = require("node:assert/strict");

const validateAuthInput = require("../src/utils/validateAuthInput");

const valid = {
  name: "Test Customer",
  email: "Customer@Example.com ",
  phone: "9876543210",
  password: "Unique-test-password-2026",
};

test("Accepts valid registration and normalizes email", () => {
  const result = validateAuthInput(valid, true);

  assert.equal(result.error, undefined);
  assert.equal(result.value.email, "customer@example.com");
});

test("Ignores client-supplied role", () => {
  const result = validateAuthInput({
    ...valid,
    role: "admin",
  }, true);

  assert.equal(result.value.role, undefined);
});

test("Existing shorter passwords remain eligible for login", () => {
  const result = validateAuthInput({
    email: valid.email,
    password: "old-password",
  });

  assert.equal(result.error, undefined);
});

const invalidCases = [
  ["Rejects invalid email", { email: "invalid" }],
  ["Rejects short registration password", { password: "short" }],
  ["Rejects excessive password length", { password: "a".repeat(73) }],
  ["Rejects object email", { email: { $ne: null } }],
  ["Rejects object password", { password: { value: "password" } }],
  ["Rejects invalid mobile number", { phone: "12345" }],
  ["Rejects missing name", { name: "" }],
];

for (const [name, changes] of invalidCases) {
  test(name, () => {
    assert.ok(validateAuthInput({ ...valid, ...changes }, true).error);
  });
}
