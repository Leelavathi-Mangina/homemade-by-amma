
const ORDER_STATUS = require("../constants/orderStatus");
const PAYMENT_STATUS = require("../constants/paymentStatus");

function getPaymentEligibility(order) {
  const hasLargeOrder =
    order.items?.some(
      (item) => item.isLargeOrder === true
    ) ?? false;

  function unavailable(reason) {
    return {
      hasLargeOrder,
      canPay: false,
      paymentUnavailableReason: reason,
    };
  }

  // Cancelled orders cannot receive new payments.
  if (order.status === ORDER_STATUS.CANCELLED) {
    return unavailable("This order has been cancelled");
  }

  // Prevent payment for already-paid orders.
  if (order.paymentStatus === PAYMENT_STATUS.PAID) {
    return unavailable("This order is already paid");
  }

  // Prevent payment for refunded orders.
  if (order.paymentStatus === PAYMENT_STATUS.REFUNDED) {
    return unavailable("This order has been refunded");
  }

  // Only pending or failed payments may be eligible.
  if (
    ![
      PAYMENT_STATUS.PENDING,
      PAYMENT_STATUS.FAILED,
    ].includes(order.paymentStatus)
  ) {
    return unavailable("Invalid payment status");
  }

  // Payment is allowed only before preparation.
  if (
    ![
      ORDER_STATUS.PENDING,
      ORDER_STATUS.CONFIRMED,
    ].includes(order.status)
  ) {
    return unavailable(
      "Payment is unavailable for the current order status"
    );
  }

  // Large orders require admin confirmation.
  if (
    hasLargeOrder &&
    order.status !== ORDER_STATUS.CONFIRMED
  ) {
    return unavailable(
      "Awaiting admin confirmation for large order"
    );
  }

  return {
    hasLargeOrder,
    canPay: true,
    paymentUnavailableReason: null,
  };
}

module.exports = getPaymentEligibility;
