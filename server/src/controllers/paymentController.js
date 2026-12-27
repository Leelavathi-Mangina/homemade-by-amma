const validateCapturedPayment = require("../utils/validateCapturedPayment");
const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");

const Order = require("../models/Order");

const razorpay = require("../config/razorpay");

const PAYMENT_STATUS = require("../constants/paymentStatus");

const PAYMENT_CREATION_STATUS = require("../constants/paymentCreationStatus");

const getPaymentEligibility = require("../utils/paymentEligibility");

const convertToPaise = require("../utils/convertToPaise");

const validateRazorpayOrder = require("../utils/validateRazorpayOrder");

const getPaymentRetryEligibility = require("../utils/getPaymentRetryEligibility");

const crypto = require("crypto");

const createRazorpayOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.body || {};

  // Test mode only during development.
  if (!process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_")) {
    return res.status(503).json(
      new ApiResponse(false, "Test payment service unavailable")
    );
  }

  if (typeof orderId !== "string" || orderId.trim() === "") {
    return res.status(400).json(new ApiResponse(false, "Order ID is required"));
  }

  const order = await Order.findOne({
    orderId,
    user: req.user._id,
  });

  if (!order) {
    return res.status(404).json(new ApiResponse(false, "Order not found"));
  }
  if (order.paymentVerifiedAt != null) {
    return res.status(409).json(
      new ApiResponse(false, "Payment already verified or requires reconciliation")
    );
  }

  const eligibility = getPaymentEligibility(order);

  if (!eligibility.canPay) {
    return res
      .status(400)
      .json(new ApiResponse(false, eligibility.paymentUnavailableReason));
  }

  const amountInPaise = convertToPaise(order.totalAmount);

  if (
    order.paymentCreationStatus ===
    PAYMENT_CREATION_STATUS.RECONCILIATION_REQUIRED
  ) {
    return res
      .status(409)
      .json(new ApiResponse(false, "Payment creation requires reconciliation"));
  }

  if (order.paymentCreationStatus === PAYMENT_CREATION_STATUS.CREATING) {
    return res
      .status(409)
      .json(new ApiResponse(false, "Payment creation is already in progress"));
  }

  if (
    (order.razorpayOrderId &&
      order.paymentCreationStatus !== PAYMENT_CREATION_STATUS.CREATED) ||
    (!order.razorpayOrderId &&
      order.paymentCreationStatus !== PAYMENT_CREATION_STATUS.IDLE)
  ) {
    return res
      .status(409)
      .json(new ApiResponse(false, "Inconsistent payment creation state"));
  }

  if (order.razorpayOrderId) {
    // Retrieve the actual order from Razorpay.
    const existingRazorpayOrder = await razorpay.orders.fetch(
      order.razorpayOrderId,
    );

    // Verify gateway information against our database.
    validateRazorpayOrder(
      existingRazorpayOrder,
      order.razorpayOrderId,
      order.orderId,
      amountInPaise,
    );

    // Prevent another payment for a paid gateway order.
    if (existingRazorpayOrder.status === "paid") {
      return res
        .status(409)
        .json(
          new ApiResponse(
            false,
            "Payment already recorded by Razorpay. Payment reconciliation required",
          ),
        );
    }

    // V1 requires the entire order amount to be unpaid.
    if (
      existingRazorpayOrder.amount_paid !== 0 ||
      existingRazorpayOrder.amount_due !== amountInPaise
    ) {
      return res
        .status(409)
        .json(new ApiResponse(false, "Payment amount requires reconciliation"));
    }

    // Inspect previous payment attempts before allowing a retry.
    if (existingRazorpayOrder.status === "attempted") {
      const paymentCollection = await razorpay.orders.fetchPayments(
        existingRazorpayOrder.id,
      );

      // Verify the completeness of the returned collection.
      if (
        !paymentCollection ||
        paymentCollection.entity !== "collection" ||
        !Array.isArray(paymentCollection.items) ||
        !Number.isSafeInteger(existingRazorpayOrder.attempts) ||
        existingRazorpayOrder.attempts <= 0 ||
        paymentCollection.count !== paymentCollection.items.length ||
        paymentCollection.items.length !== existingRazorpayOrder.attempts
      ) {
        return res
          .status(409)
          .json(
            new ApiResponse(
              false,
              "Previous payment attempts could not be fully verified",
            ),
          );
      }

      // Validate every previous payment attempt.
      const retryEligibility = getPaymentRetryEligibility(
        paymentCollection.items,
        existingRazorpayOrder.id,
        amountInPaise,
      );

      if (!retryEligibility.canRetry) {
        return res
          .status(409)
          .json(
            new ApiResponse(false, retryEligibility.retryUnavailableReason),
          );
      }
    }

    // Reuse the validated, unpaid Razorpay order.
    return res.status(200).json(
      new ApiResponse(true, "Existing Razorpay order found", {
        orderId: order.orderId,
        razorpayOrderId: existingRazorpayOrder.id,
        amount: existingRazorpayOrder.amount,
        currency: existingRazorpayOrder.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
      }),
    );
  }

  const options = {
    amount: amountInPaise,
    currency: "INR",
    receipt: order.orderId,
    partial_payment: false,
  };

  const operationId = crypto.randomUUID();

  const lockedOrder = await Order.findOneAndUpdate(
    {
      _id: order._id,
      user: req.user._id,
      paymentCreationStatus: PAYMENT_CREATION_STATUS.IDLE,
      paymentVerifiedAt: null,
      paymentCreationOperationId: "",
      razorpayOrderId: "",
      status: order.status,
      paymentStatus: order.paymentStatus,
      totalAmount: order.totalAmount,
    },
    {
      $set: {
        paymentCreationStatus: PAYMENT_CREATION_STATUS.CREATING,
        paymentCreationOperationId: operationId,
        paymentCreationStartedAt: new Date(),
      },
    },
    {
      new: true,
      runValidators: true,
      writeConcern: { w: "majority" },
    },
  );

  if (!lockedOrder) {
    return res
      .status(409)
      .json(
        new ApiResponse(
          false,
          "Order state has changed. Please refresh and try again.",
        ),
      );
  }

  const operationFilter = {
    _id: order._id,
    user: req.user._id,
    paymentCreationStatus: PAYMENT_CREATION_STATUS.CREATING,
    paymentCreationOperationId: operationId,
    razorpayOrderId: "",
  };

  try {
    const razorpayOrder = await razorpay.orders.create(options);

    if (
      !razorpayOrder ||
      typeof razorpayOrder.id !== "string" ||
      !razorpayOrder.id.startsWith("order_")
    ) {
      throw new Error("Invalid Razorpay order response");
    }

    validateRazorpayOrder(
      razorpayOrder,
      razorpayOrder.id,
      order.orderId,
      amountInPaise,
    );

    if (
      razorpayOrder.status !== "created" ||
      razorpayOrder.amount_paid !== 0 ||
      razorpayOrder.amount_due !== amountInPaise ||
      razorpayOrder.attempts !== 0
    ) {
      throw new Error("Unexpected Razorpay order state");
    }

    const updatedOrder = await Order.findOneAndUpdate(
      operationFilter,
      {
        $set: {
          razorpayOrderId: razorpayOrder.id,
          razorpayOrderCreatedAt: new Date(),
          paymentCreationStatus: PAYMENT_CREATION_STATUS.CREATED,
        },
      },
      {
        new: true,
        runValidators: true,
        writeConcern: { w: "majority" },
      },
    );

    if (!updatedOrder) {
      throw new Error("Payment creation ownership lost");
    }

    const latestEligibility = getPaymentEligibility(updatedOrder);

    if (
      !latestEligibility.canPay ||
      updatedOrder.totalAmount !== order.totalAmount
    ) {
      return res
        .status(409)
        .json(
          new ApiResponse(
            false,
            "Order state has changed. Payment unavailable.",
          ),
        );
    }

    return res.status(201).json(
      new ApiResponse(true, "Razorpay order created successfully", {
        orderId: updatedOrder.orderId,
        razorpayOrderId: updatedOrder.razorpayOrderId,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
      }),
    );
  } catch (error) {
    try {
      await Order.updateOne(
        operationFilter,
        {
          $set: {
            paymentCreationStatus:
              PAYMENT_CREATION_STATUS.RECONCILIATION_REQUIRED,
          },
        },
        {
          runValidators: true,
          writeConcern: { w: "majority" },
        },
      );
    } catch (reconciliationError) {
      console.error(
        "Unable to persist payment reconciliation state:",
        order.orderId,
      );
    }

    console.error("Payment creation requires investigation:", order.orderId);

    return res
      .status(503)
      .json(
        new ApiResponse(
          false,
          "Payment creation could not be confirmed. Please contact support.",
        ),
      );
  }
});

const verifyPayment = asyncHandler(async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  } = req.body || {};

  if (
    typeof razorpay_order_id !== "string" ||
    !/^order_[a-zA-Z0-9]+$/.test(razorpay_order_id) ||
    typeof razorpay_payment_id !== "string" ||
    !/^pay_[a-zA-Z0-9]+$/.test(razorpay_payment_id) ||
    typeof razorpay_signature !== "string" ||
    !/^[a-fA-F0-9]{64}$/.test(razorpay_signature)
  ) {
    return res.status(400).json(
      new ApiResponse(false, "Invalid payment verification data")
    );
  }

  const order = await Order.findOne({
    razorpayOrderId: razorpay_order_id,
    user: req.user._id,
  });

  if (!order) {
    return res.status(404).json(
      new ApiResponse(false, "Order not found")
    );
  }

  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${order.razorpayOrderId}|${razorpay_payment_id}`)
    .digest();

  const receivedSignature = Buffer.from(
    razorpay_signature,
    "hex"
  );

  if (!crypto.timingSafeEqual(
    expectedSignature,
    receivedSignature
  )) {
    return res.status(400).json(
      new ApiResponse(false, "Invalid payment signature")
    );
  }

  if (
    order.paymentCreationStatus !==
      PAYMENT_CREATION_STATUS.CREATED ||
    order.paymentStatus === PAYMENT_STATUS.REFUNDED ||
    (
      order.razorpayPaymentId &&
      order.razorpayPaymentId !== razorpay_payment_id
    )
  ) {
    return res.status(409).json(
      new ApiResponse(false, "Payment requires reconciliation")
    );
  }

  const amountInPaise = convertToPaise(order.totalAmount);

  const payment = await razorpay.payments.fetch(
    razorpay_payment_id
  );

  if (!validateCapturedPayment(
    payment,
    razorpay_payment_id,
    order.razorpayOrderId,
    amountInPaise
  )) {
    return res.status(409).json(
      new ApiResponse(
        false,
        "Full payment capture could not be confirmed"
      )
    );
  }

  const gatewayOrder = await razorpay.orders.fetch(
    order.razorpayOrderId
  );

  validateRazorpayOrder(
    gatewayOrder,
    order.razorpayOrderId,
    order.orderId,
    amountInPaise
  );

  if (
    gatewayOrder.status !== "paid" ||
    gatewayOrder.amount_paid !== amountInPaise ||
    gatewayOrder.amount_due !== 0
  ) {
    return res.status(409).json(
      new ApiResponse(false, "Gateway order requires reconciliation")
    );
  }

  const updatedOrder = await Order.findOneAndUpdate(
    {
      _id: order._id,
      user: req.user._id,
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
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
      },
    },
    {
      new: true,
      runValidators: true,
      writeConcern: { w: "majority" },
    }
  );

  const verifiedOrder = updatedOrder || await Order.findOne({
    _id: order._id,
    user: req.user._id,
    razorpayOrderId: order.razorpayOrderId,
    razorpayPaymentId: razorpay_payment_id,
    totalAmount: order.totalAmount,
    paymentCreationStatus: PAYMENT_CREATION_STATUS.CREATED,
    paymentStatus: PAYMENT_STATUS.PAID,
    paymentVerifiedAt: { $type: "date" },
  });

  if (!verifiedOrder) {
    return res.status(409).json(
      new ApiResponse(false, "Payment requires reconciliation")
    );
  }

  return res.status(200).json(
    new ApiResponse(true, "Payment verified successfully", {
      orderId: verifiedOrder.orderId,
      paymentStatus: verifiedOrder.paymentStatus,
      razorpayPaymentId: verifiedOrder.razorpayPaymentId,
      paymentVerifiedAt: verifiedOrder.paymentVerifiedAt,
    })
  );
});


module.exports = {
  createRazorpayOrder,
  verifyPayment,
};

