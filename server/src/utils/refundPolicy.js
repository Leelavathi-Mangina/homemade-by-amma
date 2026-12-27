const ORDER_STATUS = require("../constants/orderStatus");
const PAYMENT_STATUS = require("../constants/paymentStatus");
const PAYMENT_CREATION_STATUS = require("../constants/paymentCreationStatus");
const REFUND_STATUS = require("../constants/refundStatus");

function getRefundEligibility(order, exceptionApproved = false) {
  const reject = (reason) => ({
    canRefund: false,
    reason,
  });

  if (!order) {
    return reject("Order not found");
  }

  if (
    ![
      ORDER_STATUS.PENDING,
      ORDER_STATUS.CONFIRMED,
      ORDER_STATUS.PREPARING,
    ].includes(order.status)
  ) {
    return reject("Order status does not permit cancellation");
  }

  if (
    order.status === ORDER_STATUS.PREPARING &&
    exceptionApproved !== true
  ) {
    return reject("Preparation has started. Exceptional approval is required");
  }

  if (
    order.paymentStatus !== PAYMENT_STATUS.PAID ||
    order.paymentCreationStatus !== PAYMENT_CREATION_STATUS.CREATED ||
    !(order.paymentVerifiedAt instanceof Date) ||
    !Number.isFinite(order.paymentVerifiedAt.getTime()) ||
    !/^order_[a-zA-Z0-9]+$/.test(order.razorpayOrderId || "") ||
    !/^pay_[a-zA-Z0-9]+$/.test(order.razorpayPaymentId || "")
  ) {
    return reject("Verified full payment is required");
  }

  if (
    (order.refundStatus ?? REFUND_STATUS.IDLE) !== REFUND_STATUS.IDLE ||
    order.refundOperationId ||
    order.razorpayRefundId
  ) {
    return reject("Refund operation already exists or requires review");
  }

  return {
    canRefund: true,
    reason: null,
  };
}

function isMatchingRefund(refund, order) {
  return Boolean(
    refund &&
    refund.entity === "refund" &&
    /^rfnd_[a-zA-Z0-9]+$/.test(refund.id || "") &&
    refund.payment_id === order.razorpayPaymentId &&
    refund.currency === "INR" &&
    Number.isSafeInteger(order.refundAmountInPaise) &&
    order.refundAmountInPaise > 0 &&
    refund.amount === order.refundAmountInPaise &&
    refund.receipt === order.refundOperationId &&
    (!order.razorpayRefundId || refund.id === order.razorpayRefundId) &&
    ["pending", "processed", "failed"].includes(refund.status)
  );
}

function isFullRefundConfirmed(payment, order) {
  return Boolean(
    payment &&
    payment.id === order.razorpayPaymentId &&
    payment.order_id === order.razorpayOrderId &&
    payment.amount === order.refundAmountInPaise &&
    payment.currency === "INR" &&
    payment.status === "refunded" &&
    payment.amount_refunded === order.refundAmountInPaise &&
    payment.refund_status === "full"
  );
}

module.exports = {
  getRefundEligibility,
  isMatchingRefund,
  isFullRefundConfirmed,
};