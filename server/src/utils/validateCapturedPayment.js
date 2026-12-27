function validateCapturedPayment(
  payment,
  expectedPaymentId,
  expectedOrderId,
  expectedAmount
) {
  return Boolean(
    payment &&
    payment.id === expectedPaymentId &&
    payment.order_id === expectedOrderId &&
    payment.amount === expectedAmount &&
    payment.currency === "INR" &&
    payment.status === "captured" &&
    payment.captured === true &&
    payment.amount_refunded === 0 &&
    payment.refund_status === null
  );
}

module.exports = validateCapturedPayment;
