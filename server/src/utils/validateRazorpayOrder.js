
function validateRazorpayOrder(
  razorpayOrder,
  expectedOrderId,
  expectedReceipt,
  expectedAmount
) {
  if (!razorpayOrder) {
    throw new Error("Razorpay order not found");
  }

  if (razorpayOrder.id !== expectedOrderId) {
    throw new Error("Razorpay order ID mismatch");
  }

  if (razorpayOrder.receipt !== expectedReceipt) {
    throw new Error("Razorpay order receipt mismatch");
  }

  if (razorpayOrder.amount !== expectedAmount) {
    throw new Error("Razorpay order amount mismatch");
  }

  if (razorpayOrder.currency !== "INR") {
    throw new Error("Razorpay order currency mismatch");
  }

  const validStatuses = [
    "created",
    "attempted",
    "paid",
  ];

  if (!validStatuses.includes(razorpayOrder.status)) {
    throw new Error("Invalid Razorpay order status");
  }

  return true;
}

module.exports = validateRazorpayOrder;
