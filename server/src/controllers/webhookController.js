const asyncHandler = require("../utils/asyncHandler");
const Order = require("../models/Order");
const { handleRefundEvent } = require("./refundController");
const razorpay = require("../config/razorpay");

const PAYMENT_STATUS = require("../constants/paymentStatus");
const PAYMENT_CREATION_STATUS = require("../constants/paymentCreationStatus");

const convertToPaise = require("../utils/convertToPaise");
const validateCapturedPayment = require("../utils/validateCapturedPayment");
const validateRazorpayOrder = require("../utils/validateRazorpayOrder");
const validateWebhookSignature = require("../utils/validateWebhookSignature");

const handleRazorpayWebhook = asyncHandler(async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!secret) {
    return res.status(503).json({
      success: false,
      message: "Webhook unavailable",
    });
  }

  const signature = req.get("x-razorpay-signature");

  if (!validateWebhookSignature(req.body, signature, secret)) {
    return res.status(400).json({
      success: false,
      message: "Invalid webhook signature",
    });
  }

  let event;

  try {
    event = JSON.parse(req.body.toString("utf8"));
  } catch {
    return res.status(400).json({
      success: false,
      message: "Invalid webhook payload",
    });
  }

  if (!event || typeof event.event !== "string") {
    return res.sendStatus(400);
  }

  const monitoredEvents = [
    "payment.captured",
    "order.paid",
    "refund.created",
    "refund.processed",
    "refund.failed",
  ];

  if (monitoredEvents.includes(event.event)) {
    res.once("finish", () => {
      console.info("[razorpay-webhook]", JSON.stringify({
        event: event.event,
        status: res.statusCode,
      }));
    });
  }

  if (["refund.created", "refund.processed", "refund.failed"].includes(event.event)) {
    const status = await handleRefundEvent(
      event.payload?.refund?.entity
    );

    return res.sendStatus(status);
  }

  if (!["payment.captured", "order.paid"].includes(event.event)) {
    return res.sendStatus(200);
  }

  const entity = event.payload?.payment?.entity;

  if (
    !entity ||
    typeof entity.id !== "string" ||
    !/^pay_[a-zA-Z0-9]+$/.test(entity.id) ||
    typeof entity.order_id !== "string" ||
    !/^order_[a-zA-Z0-9]+$/.test(entity.order_id)
  ) {
    return res.sendStatus(400);
  }

  const order = await Order.findOne({
    razorpayOrderId: entity.order_id,
  });

  if (!order) {
    console.error("Webhook order not found:", entity.order_id);
    return res.sendStatus(503);
  }

  if (
    order.paymentStatus === PAYMENT_STATUS.REFUNDED &&
    order.razorpayPaymentId === entity.id
  ) {
    return res.sendStatus(200);
  }

  if (
    order.paymentCreationStatus !== PAYMENT_CREATION_STATUS.CREATED ||
    order.paymentStatus === PAYMENT_STATUS.REFUNDED ||
    (
      order.razorpayPaymentId &&
      order.razorpayPaymentId !== entity.id
    )
  ) {
    console.error("Webhook reconciliation required:", order.orderId);
    return res.sendStatus(409);
  }

  const amount = convertToPaise(order.totalAmount);

  // Fetch current gateway state rather than trusting an old snapshot.
  const payment = await razorpay.payments.fetch(entity.id);

  if (!validateCapturedPayment(
    payment,
    entity.id,
    order.razorpayOrderId,
    amount
  )) {
    console.error("Webhook capture mismatch:", order.orderId);
    return res.sendStatus(409);
  }

  const gatewayOrder = await razorpay.orders.fetch(
    order.razorpayOrderId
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
    return res.sendStatus(409);
  }

  const updated = await Order.findOneAndUpdate(
    {
      _id: order._id,
      razorpayOrderId: order.razorpayOrderId,
      totalAmount: order.totalAmount,
      paymentCreationStatus: PAYMENT_CREATION_STATUS.CREATED,
      paymentStatus: {
        $in: [
          PAYMENT_STATUS.PENDING,
          PAYMENT_STATUS.FAILED,
        ],
      },
      razorpayPaymentId: "",
      paymentVerifiedAt: null,
    },
    {
      $set: {
        paymentStatus: PAYMENT_STATUS.PAID,
        paymentVerifiedAt: new Date(),
        razorpayPaymentId: entity.id,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
      writeConcern: { w: "majority" },
    }
  );

  if (!updated) {
    const alreadyProcessed = await Order.exists({
      _id: order._id,
      razorpayOrderId: order.razorpayOrderId,
      razorpayPaymentId: entity.id,
      totalAmount: order.totalAmount,
      paymentStatus: PAYMENT_STATUS.PAID,
      paymentVerifiedAt: { $type: "date" },
    });

    if (!alreadyProcessed) {
      return res.sendStatus(409);
    }
  }

  return res.sendStatus(200);
});

module.exports = { handleRazorpayWebhook };
