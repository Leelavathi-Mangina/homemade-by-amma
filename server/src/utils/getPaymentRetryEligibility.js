
function getPaymentRetryEligibility(
  payments,
  expectedOrderId,
  expectedAmount
) {
  function unavailable(reason) {
    return {
      canRetry: false,
      retryUnavailableReason: reason,
    };
  }

  // Reject missing or empty payment attempt information.
  if (!Array.isArray(payments) || payments.length === 0) {
    return unavailable(
      "Previous payment attempts could not be verified"
    );
  }

  const paymentIds = new Set();

  for (const payment of payments) {
    // Validate the payment identity.
    if (
      !payment ||
      typeof payment.id !== "string" ||
      payment.id.trim() === "" ||
      paymentIds.has(payment.id)
    ) {
      return unavailable("Invalid payment attempt information");
    }

    paymentIds.add(payment.id);

    // Validate the relationship with the gateway order.
    if (payment.order_id !== expectedOrderId) {
      return unavailable("Payment order ID mismatch");
    }

    // Validate the payment amount.
    if (payment.amount !== expectedAmount) {
      return unavailable("Payment attempt amount mismatch");
    }

    // Validate the currency.
    if (payment.currency !== "INR") {
      return unavailable("Payment attempt currency mismatch");
    }

    // Allow retries only when every attempt has failed.
    if (payment.status !== "failed") {
      return unavailable(
        "Previous payment requires reconciliation"
      );
    }

    // Reject inconsistent capture or refund information.
    if (
      payment.captured !== false ||
      payment.amount_refunded !== 0 ||
      payment.refund_status !== null
    ) {
      return unavailable(
        "Inconsistent payment attempt information"
      );
    }
  }

  return {
    canRetry: true,
    retryUnavailableReason: null,
  };
}

module.exports = getPaymentRetryEligibility;
