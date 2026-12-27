const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");

const validate = require(
  "../src/utils/validateWebhookSignature"
);

const secret = "test-webhook-secret";
const body = Buffer.from('{"event":"payment.captured"}');

const signature = crypto
  .createHmac("sha256", secret)
  .update(body)
  .digest("hex");

test("Accepts valid webhook signature", () => {
  assert.equal(validate(body, signature, secret), true);
});

test("Rejects tampered webhook body", () => {
  assert.equal(
    validate(Buffer.from("{}"), signature, secret),
    false
  );
});

test("Rejects incorrect secret", () => {
  assert.equal(validate(body, signature, "wrong"), false);
});

test("Rejects missing signature", () => {
  assert.equal(validate(body, undefined, secret), false);
});

test("Rejects malformed signature", () => {
  assert.equal(validate(body, "abc", secret), false);
});

test("Rejects invalid hexadecimal signature", () => {
  assert.equal(validate(body, "z".repeat(64), secret), false);
});

test("Rejects parsed JSON instead of raw body", () => {
  assert.equal(
    validate(JSON.parse(body.toString()), signature, secret),
    false
  );
});

test("Rejects missing webhook secret", () => {
  assert.equal(validate(body, signature, undefined), false);
});

test("Rejects empty webhook secret", () => {
  assert.equal(validate(body, signature, ""), false);
});

test("Rejects modified JSON whitespace", () => {
  const modified = Buffer.from(
    '{ "event": "payment.captured" }'
  );

  assert.equal(validate(modified, signature, secret), false);
});
