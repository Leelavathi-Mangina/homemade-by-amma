const crypto = require("crypto");

const Order = require("../models/Order");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");

const ORDER_STATUS = require("../constants/orderStatus");
const PAYMENT_STATUS = require("../constants/paymentStatus");
const REFUND_STATUS = require("../constants/refundStatus");

const convertToPaise = require("../utils/convertToPaise");
const validateCapturedPayment = require("../utils/validateCapturedPayment");
const validateRazorpayOrder = require("../utils/validateRazorpayOrder");

const {
  getRefundEligibility,
  isMatchingRefund,
  isFullRefundConfirmed,
} = require("../utils/refundPolicy");

const writeOptions = {
  returnDocument: "after",
  runValidators: true,
  writeConcern: { w: "majority" },
};

function safeLogToken(value) {
  return typeof value === "string" &&
    /^[a-zA-Z0-9_]{1,80}$/.test(value)
    ? value : "unknown";
}

async function gateway(path, options = {}) {
  const action =
    options.method === "POST" ? "create_refund" :
    path.startsWith("/orders/") ? "fetch_order" :
    path.includes("/refunds/") ? "fetch_refund" :
    path.includes("/refunds?") ? "list_refunds" :
    "fetch_payment";
  const keyId = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;

  // Refunds are restricted to test mode during development.
  if (!keyId?.startsWith("rzp_test_") || !secret) {
    throw new Error("Test refund service unavailable");
  }

  const authorization = Buffer.from(
    `${keyId}:${secret}`
  ).toString("base64");

  const response = await fetch(
    `https://api.razorpay.com/v1${path}`,
    {
      ...options,
      headers: {
        Authorization: `Basic ${authorization}`,
        "Content-Type": "application/json",
        ...options.headers,
      },
      signal: AbortSignal.timeout(15000),
    }
  ).catch((error) => {
    console.warn("[refund-gateway]", JSON.stringify({
      action,
      outcome: "transport_error",
      type: safeLogToken(error.name),
      code: safeLogToken(error.cause?.code)
    }));
    throw error;
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    console.warn("[refund-gateway]", JSON.stringify({
      action,
      status: response.status,
      code: safeLogToken(body?.error?.code),
      reason: safeLogToken(body?.error?.reason)
    }));
    throw new Error(`Gateway request failed: ${response.status}`);
  }

  return response.json();
}

async function fetchRefund(paymentId, refundId) {
  const refund = await gateway(
    `/payments/${paymentId}/refunds/${refundId}`
  );

  if (refund.id !== refundId || refund.payment_id !== paymentId) {
    throw new Error("Refund identifier mismatch");
  }

  return refund;
}

function refundFilter(order) {
  return {
    _id: order._id,
    status: ORDER_STATUS.CANCELLED,
    refundOperationId: order.refundOperationId,
    refundAmountInPaise: order.refundAmountInPaise,
    razorpayPaymentId: order.razorpayPaymentId,
    razorpayOrderId: order.razorpayOrderId,
    totalAmount: order.totalAmount,
    paymentVerifiedAt: order.paymentVerifiedAt,
  };
}

async function synchronizeRefund(order, refund) {
  if (!isMatchingRefund(refund, order)) {
    throw new Error("Refund requires reconciliation");
  }

  if (
    order.refundStatus === REFUND_STATUS.PROCESSED &&
    order.paymentStatus === PAYMENT_STATUS.REFUNDED
  ) {
    return order;
  }

  const update = {
    razorpayRefundId: refund.id,
    refundStatus: REFUND_STATUS.PENDING,
  };

  const allowedStates = [
    REFUND_STATUS.CREATING,
    REFUND_STATUS.PENDING,
    REFUND_STATUS.RECONCILIATION_REQUIRED,
  ];

  if (refund.status === "failed") {
    update.refundStatus = REFUND_STATUS.FAILED;
    allowedStates.push(REFUND_STATUS.FAILED);
  }

  if (refund.status === "processed") {
    try {
      const payment = await gateway(
        `/payments/${order.razorpayPaymentId}`
      );

      if (isFullRefundConfirmed(payment, order)) {
        update.refundStatus = REFUND_STATUS.PROCESSED;
        update.paymentStatus = PAYMENT_STATUS.REFUNDED;
        update.refundProcessedAt = new Date();

        allowedStates.push(REFUND_STATUS.FAILED);
      } else {
        update.refundStatus =
          REFUND_STATUS.RECONCILIATION_REQUIRED;
      }
    } catch {
      update.refundStatus =
        REFUND_STATUS.RECONCILIATION_REQUIRED;
    }
  }

  const updated = await Order.findOneAndUpdate(
    {
      ...refundFilter(order),
      paymentStatus: PAYMENT_STATUS.PAID,
      refundStatus: { $in: allowedStates },
      $or: [
        { razorpayRefundId: refund.id },
        { razorpayRefundId: { $in: ["", null] } },
      ],
    },
    {
      $set: update,
    },
    writeOptions
  );

  if (updated) return updated;

  // A concurrent webhook or refresh may have finished first.
  const current = await Order.findById(order._id);

  if (
    current &&
    current.status === ORDER_STATUS.CANCELLED &&
    current.refundOperationId === order.refundOperationId &&
    current.razorpayRefundId === refund.id &&
    current.refundAmountInPaise === order.refundAmountInPaise
  ) {
    return current;
  }

  throw new Error("Refund state changed");
}

function refundSummary(order) {
  return {
    orderId: order.orderId,
    status: order.status,
    paymentStatus: order.paymentStatus,
    refundStatus: order.refundStatus,
    refundAmountInPaise: order.refundAmountInPaise,
    razorpayRefundId: order.razorpayRefundId,
    refundRequestedAt: order.refundRequestedAt,
    refundProcessedAt: order.refundProcessedAt,
  };
}

function respondRefund(res, order) {
  const messages = {
    processed: "Full refund confirmed by Razorpay",
    pending: "Refund awaiting gateway confirmation",
    failed: "Refund failed. Admin review is required",
    reconciliation_required: "Refund requires reconciliation",
  };

  const finished = [
    REFUND_STATUS.PROCESSED,
    REFUND_STATUS.FAILED,
  ].includes(order.refundStatus);

  return res.status(finished ? 200 : 202).json(
    new ApiResponse(
      true,
      messages[order.refundStatus] || "Refund processing",
      refundSummary(order)
    )
  );
}

const cancelAndRefund = asyncHandler(async (req, res) => {
  if (!process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_")) {
    return res.status(503).json(
      new ApiResponse(false, "Test refund service unavailable")
    );
  }

  const { reason, exceptionApproved } = req.body || {};

  if (
    typeof reason !== "string" ||
    reason.trim().length < 5 ||
    reason.trim().length > 500
  ) {
    return res.status(400).json(
      new ApiResponse(false, "Provide a refund reason of 5 to 500 characters")
    );
  }

  const order = await Order.findOne({
    orderId: req.params.orderId,
  });

  if (!order) {
    return res.status(404).json(
      new ApiResponse(false, "Order not found")
    );
  }

  const eligibility = getRefundEligibility(
    order,
    exceptionApproved
  );

  if (!eligibility.canRefund) {
    return res.status(409).json(
      new ApiResponse(false, eligibility.reason)
    );
  }

  const amount = convertToPaise(order.totalAmount);

  // Confirm that the original payment is still fully captured.
  try {
    const payment = await gateway(
      `/payments/${order.razorpayPaymentId}`
    );

    if (!validateCapturedPayment(
      payment,
      order.razorpayPaymentId,
      order.razorpayOrderId,
      amount
    )) {
      return res.status(409).json(
        new ApiResponse(false, "Original payment requires reconciliation")
      );
    }

    const gatewayOrder = await gateway(
      `/orders/${order.razorpayOrderId}`
    );

    validateRazorpayOrder(
      gatewayOrder,
      order.razorpayOrderId,
      order.orderId,
      amount
    );

    if (
      gatewayOrder.status !== "paid" ||
      gatewayOrder.amount_paid !== amount ||
      gatewayOrder.amount_due !== 0
    ) {
      return res.status(409).json(
        new ApiResponse(false, "Gateway order requires reconciliation")
      );
    }
  } catch {
    return res.status(503).json(
      new ApiResponse(false, "Unable to verify original payment")
    );
  }

  const operationId = crypto.randomUUID();

  // Atomically cancel the order and reserve exactly one refund.
  const locked = await Order.findOneAndUpdate(
    {
      _id: order._id,
      status: order.status,
      paymentStatus: PAYMENT_STATUS.PAID,
      paymentCreationStatus: order.paymentCreationStatus,
      paymentVerifiedAt: order.paymentVerifiedAt,
      razorpayPaymentId: order.razorpayPaymentId,
      razorpayOrderId: order.razorpayOrderId,
      totalAmount: order.totalAmount,
      refundStatus: { $in: [REFUND_STATUS.IDLE, null] },
      refundOperationId: { $in: ["", null] },
      razorpayRefundId: { $in: ["", null] },
    },
    {
      $set: {
        status: ORDER_STATUS.CANCELLED,
        refundStatus: REFUND_STATUS.CREATING,
        refundOperationId: operationId,
        refundAmountInPaise: amount,
        refundReason: reason.trim(),
        refundPreviousOrderStatus: order.status,
        refundRequestedBy: req.user._id,
        refundRequestedAt: new Date(),
      },
    },
    writeOptions
  );

  if (!locked) {
    return res.status(409).json(
      new ApiResponse(false, "Order state changed. Refresh and try again")
    );
  }

  try {
    const refund = await gateway(
      `/payments/${locked.razorpayPaymentId}/refund`,
      {
        method: "POST",
        headers: {
          "X-Refund-Idempotency": operationId,
        },
        body: JSON.stringify({
          amount,
          speed: "normal",
          receipt: operationId,
        }),
      }
    );

    const updated = await synchronizeRefund(locked, refund);

    return respondRefund(res, updated);
  } catch {
    // Never submit another refund blindly after an uncertain outcome.
    await Order.updateOne(
      {
        ...refundFilter(locked),
        refundStatus: REFUND_STATUS.CREATING,
        paymentStatus: PAYMENT_STATUS.PAID,
      },
      {
        $set: {
          refundStatus: REFUND_STATUS.RECONCILIATION_REQUIRED,
        },
      },
      {
        writeConcern: { w: "majority" },
      }
    );

    return res.status(503).json(
      new ApiResponse(
        false,
        "Refund outcome uncertain. Refresh refund status before taking further action"
      )
    );
  }
});

const refreshRefundStatus = asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    orderId: req.params.orderId,
  });

  if (!order) {
    return res.status(404).json(
      new ApiResponse(false, "Order not found")
    );
  }

  if (
    order.status !== ORDER_STATUS.CANCELLED ||
    !order.refundOperationId ||
    !order.razorpayPaymentId
  ) {
    return res.status(409).json(
      new ApiResponse(false, "No application refund operation to reconcile")
    );
  }

  if (
    order.refundStatus === REFUND_STATUS.PROCESSED &&
    order.paymentStatus === PAYMENT_STATUS.REFUNDED
  ) {
    return respondRefund(res, order);
  }

  try {
    let refund;

    if (order.razorpayRefundId) {
      refund = await fetchRefund(
        order.razorpayPaymentId,
        order.razorpayRefundId
      );
    } else {
      const collection = await gateway(
        `/payments/${order.razorpayPaymentId}/refunds?count=100`
      );

      const matches = Array.isArray(collection.items)
        ? collection.items.filter(
            item => item.receipt === order.refundOperationId
          )
        : [];

      if (matches.length !== 1) {
        return res.status(409).json(
          new ApiResponse(false, "Refund could not be uniquely identified. Manual review required")
        );
      }

      refund = await fetchRefund(
        order.razorpayPaymentId,
        matches[0].id
      );
    }

    const updated = await synchronizeRefund(order, refund);

    return respondRefund(res, updated);
  } catch {
    return res.status(503).json(
      new ApiResponse(false, "Refund reconciliation unavailable")
    );
  }
});

async function handleRefundEvent(entity) {
  if (
    !entity ||
    !/^rfnd_[a-zA-Z0-9]+$/.test(entity.id || "") ||
    !/^pay_[a-zA-Z0-9]+$/.test(entity.payment_id || "")
  ) {
    return 400;
  }

  const order = await Order.findOne({
    razorpayPaymentId: entity.payment_id,
  });

  if (!order) return 503;

  try {
    const refund = await fetchRefund(
      entity.payment_id,
      entity.id
    );

    if (!order.refundOperationId) {
      // External refunds must be reviewed, not silently accepted.
      await Order.updateOne(
        {
          _id: order._id,
          paymentStatus: PAYMENT_STATUS.PAID,
          refundOperationId: { $in: ["", null] },
        },
        {
          $set: {
            refundStatus: REFUND_STATUS.RECONCILIATION_REQUIRED,
          },
        },
        {
          writeConcern: { w: "majority" },
        }
      );

      return 409;
    }

    await synchronizeRefund(order, refund);

    return 200;
  } catch {
    return 503;
  }
}

module.exports = {
  cancelAndRefund,
  refreshRefundStatus,
  handleRefundEvent,
};