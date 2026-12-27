
function convertToPaise(amount) {
  // Validate the original amount in rupees.
  if (
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    throw new Error("Invalid payment amount");
  }

  // Convert rupees to paise.
  const amountInPaise = Math.round(amount * 100);

  // Ensure the converted amount is a safe positive integer.
  if (
    !Number.isSafeInteger(amountInPaise) ||
    amountInPaise <= 0
  ) {
    throw new Error("Invalid payment amount in paise");
  }

  return amountInPaise;
}

module.exports = convertToPaise;
