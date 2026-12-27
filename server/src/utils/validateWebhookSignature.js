const crypto = require("crypto");

function validateWebhookSignature(body, signature, secret) {
  if (
    !Buffer.isBuffer(body) ||
    typeof signature !== "string" ||
    !/^[a-fA-F0-9]{64}$/.test(signature) ||
    typeof secret !== "string" ||
    !secret
  ) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest();

  return crypto.timingSafeEqual(
    expected,
    Buffer.from(signature, "hex")
  );
}

module.exports = validateWebhookSignature;
