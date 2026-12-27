const convertToPaise = require("./convertToPaise");

function isValidDate(value) {
  return value instanceof Date && !Number.isNaN(value.getTime());
}

function hasGatewayId(value, prefix) {
  return (
    typeof value === "string" &&
    value.startsWith(prefix) &&
    value.length > prefix.length
  );
}

function summarizeOrders(orders) {
  const stats = {
    totalOrders: orders.length,
    pendingOrders: 0,
    confirmedOrders: 0,
    preparingOrders: 0,
    readyOrders: 0,
    outForDeliveryOrders: 0,
    deliveredOrders: 0,
    cancelledOrders: 0,
    largeOrders: 0,
    largeOrdersAwaitingConfirmation: 0,
    verifiedPayments: 0,
    completedRefunds: 0,
    pendingRefunds: 0,
    ordersRequiringReview: 0,
    receivedAmountInPaise: 0,
    refundedAmountInPaise: 0,
    netAmountInPaise: 0,
  };

  const statusKeys = {
    Pending: "pendingOrders",
    Confirmed: "confirmedOrders",
    Preparing: "preparingOrders",
    "Ready for Delivery": "readyOrders",
    "Out for Delivery": "outForDeliveryOrders",
    Delivered: "deliveredOrders",
    Cancelled: "cancelledOrders",
  };

  for (const order of orders) {
    const statusKey = statusKeys[order.status];

    if (statusKey) {
      stats[statusKey]++;
    }

    const isLargeOrder = order.items?.some(
      (item) => item.isLargeOrder === true
    );

    if (isLargeOrder) {
      stats.largeOrders++;

      if (order.status === "Pending") {
        stats.largeOrdersAwaitingConfirmation++;
      }
    }

    if (["creating", "pending"].includes(order.refundStatus)) {
      stats.pendingRefunds++;
    }

    let requiresReview =
      order.paymentCreationStatus === "reconciliation_required" ||
      ["reconciliation_required", "failed"].includes(order.refundStatus);

    const hasRecordedPayment = ["Paid", "Refunded"].includes(
      order.paymentStatus
    );

    if (hasRecordedPayment) {
      let amountInPaise = null;

      try {
        amountInPaise = convertToPaise(order.totalAmount);
      } catch {
        requiresReview = true;
      }

      const verified =
        Number.isSafeInteger(amountInPaise) &&
        amountInPaise > 0 &&
        order.paymentCreationStatus === "created" &&
        isValidDate(order.paymentVerifiedAt) &&
        hasGatewayId(order.razorpayOrderId, "order_") &&
        hasGatewayId(order.razorpayPaymentId, "pay_");

      const validFullRefund =
        verified &&
        order.paymentStatus === "Refunded" &&
        order.refundStatus === "processed" &&
        isValidDate(order.refundProcessedAt) &&
        hasGatewayId(order.razorpayRefundId, "rfnd_") &&
        order.refundAmountInPaise === amountInPaise;

      if (
        verified &&
        order.paymentStatus === "Paid" &&
        order.refundStatus !== "processed"
      ) {
        stats.verifiedPayments++;
        stats.receivedAmountInPaise += amountInPaise;
      } else if (validFullRefund) {
        stats.verifiedPayments++;
        stats.completedRefunds++;
        stats.receivedAmountInPaise += amountInPaise;
        stats.refundedAmountInPaise += order.refundAmountInPaise;
      } else {
        requiresReview = true;
      }
    }

    if (requiresReview) {
      stats.ordersRequiringReview++;
    }
  }

  stats.netAmountInPaise =
    stats.receivedAmountInPaise - stats.refundedAmountInPaise;

  return stats;
}

module.exports = summarizeOrders;
