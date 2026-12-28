const Order = require("../models/Order");
const getPaymentEligibility = require("../utils/paymentEligibility");
const Cart = require("../models/Cart");
const Product = require("../models/Product");

const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");
const generateOrderId = require("../utils/generateOrderId");
const isValidOrderTransition = require("../utils/orderStatusValidator");
const PAYMENT_CREATION_STATUS = require("../constants/paymentCreationStatus");

const API_MESSAGES = require("../constants/apiMessages");
const ORDER_STATUS = require("../constants/orderStatus");
const PAYMENT_STATUS = require("../constants/paymentStatus");

function validateProductQuantity(product, quantity) {
  const minimumQuantity = product.minOrderQuantity ?? 1;
  const quantityStep = product.quantityStep ?? 0.5;

  if (
    typeof quantity !== "number" ||
    !Number.isFinite(quantity) ||
    quantity <= 0
  ) {
    return "Quantity must be a valid positive number";
  }

  if (quantity < minimumQuantity) {
    return `Minimum order quantity for ${product.name} is ${minimumQuantity} ${product.unit}`;
  }

  const stepsFromMinimum = (quantity - minimumQuantity) / quantityStep;

  const followsStep =
    Math.abs(stepsFromMinimum - Math.round(stepsFromMinimum)) < 1e-9;

  if (!followsStep) {
    return `Quantity for ${product.name} must increase in steps of ${quantityStep} ${product.unit}`;
  }

  return null;
}

const placeOrder = asyncHandler(async (req, res) => {
  const { deliveryAddress, phone, orderNotes, preferredDeliveryDate } =
    req.body;

  if (
    !deliveryAddress ||
    !deliveryAddress.fullName?.trim() ||
    !deliveryAddress.houseNo?.trim() ||
    !deliveryAddress.street?.trim() ||
    !deliveryAddress.villageOrCity?.trim() ||
    !deliveryAddress.district?.trim() ||
    !deliveryAddress.state?.trim() ||
    !deliveryAddress.pincode?.trim()
  ) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          false,
          "Please provide all required delivery address details",
        ),
      );
  }

  if (!/^[6-9]\d{9}$/.test(phone?.trim() || "")) {
    return res
      .status(400)
      .json(
        new ApiResponse(false, "Please enter a valid 10-digit mobile number"),
      );
  }

  if (!/^[1-9]\d{5}$/.test(deliveryAddress.pincode.trim())) {
    return res
      .status(400)
      .json(new ApiResponse(false, "Please enter a valid 6-digit pincode"));
  }

  const cart = await Cart.findOne({
    user: req.user._id,
  }).populate({
    path: "items.product",
    populate: {
      path: "category",
    },
  });

  if (!cart || cart.items.length === 0) {
    return res.status(400).json(new ApiResponse(false, "Cart is empty"));
  }

  for (const item of cart.items) {
    if (!item.product) {
      return res
        .status(400)
        .json(
          new ApiResponse(
            false,
            "A product in your cart is no longer available",
          ),
        );
    }

    if (!item.product.isAvailable) {
      return res
        .status(400)
        .json(
          new ApiResponse(
            false,
            `${item.product.name} is currently unavailable`,
          ),
        );
    }

    const quantityError = validateProductQuantity(item.product, item.quantity);

    if (quantityError) {
      return res.status(400).json(new ApiResponse(false, quantityError));
    }

    if (!item.product.category) {
      return res
        .status(400)
        .json(
          new ApiResponse(
            false,
            `${item.product.name} does not have a valid category`,
          ),
        );
    }

    if (!item.product.category.isActive) {
      return res
        .status(400)
        .json(
          new ApiResponse(
            false,
            `${item.product.name} is currently unavailable because its category is inactive`,
          ),
        );
    }
  }

  const maximumDeliveryDays = Math.max(
    ...cart.items.map((item) => item.product.estimatedDeliveryDays ?? 3),
  );

  const earliestDeliveryDate = new Date();

  earliestDeliveryDate.setHours(0, 0, 0, 0);

  earliestDeliveryDate.setDate(
    earliestDeliveryDate.getDate() + maximumDeliveryDays,
  );

  if (!preferredDeliveryDate) {
    return res
      .status(400)
      .json(new ApiResponse(false, "Please select a preferred delivery date"));
  }

  const requestedDeliveryDate = new Date(`${preferredDeliveryDate}T00:00:00`);

  if (Number.isNaN(requestedDeliveryDate.getTime())) {
    return res
      .status(400)
      .json(new ApiResponse(false, "Please select a valid delivery date"));
  }

  if (requestedDeliveryDate < earliestDeliveryDate) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          false,
          `Please select a delivery date at least ${maximumDeliveryDays} day(s) from today`,
        ),
      );
  }

  let totalAmount = 0;

  const orderItems = cart.items.map((item) => {
    totalAmount += item.product.price * item.quantity;

    const largeOrderThreshold = item.product.largeOrderThreshold ?? 20;

    const isLargeOrder = item.quantity >= largeOrderThreshold;

    return {
      product: item.product._id,
      productName: item.product.name,
      unit: item.product.unit,
      quantity: item.quantity,
      price: item.product.price,
      isLargeOrder,
    };
  });

  const orderId = await generateOrderId();

  const order = await Order.create({
    orderId,
    user: req.user._id,
    items: orderItems,
    totalAmount,
    deliveryAddress,
    phone,
    orderNotes,
    preferredDeliveryDate,
  });

  cart.items = [];
  await cart.save();

  res
    .status(201)
    .json(new ApiResponse(true, "Order placed successfully", order));
});

const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({
    user: req.user._id,
  })
    .select("-_id orderId totalAmount status paymentStatus createdAt")
    .sort({ createdAt: -1 });

  res
    .status(200)
    .json(new ApiResponse(true, "Orders fetched successfully", orders));
});

const getOrderById = asyncHandler(async (req, res) => {
  const { orderId } = req.params;

  const order = await Order.findOne({
    orderId,
    user: req.user._id,
  }).select("-_id -__v -items._id -razorpaySignature -paymentCreationOperationId -refundOperationId -refundRequestedBy -refundReason");

  if (!order) {
    return res.status(404).json(new ApiResponse(false, "Order not found"));
  }

  let paymentEligibility = getPaymentEligibility(order);

  const validCreationState =
    (
      order.paymentCreationStatus === PAYMENT_CREATION_STATUS.IDLE &&
      !order.razorpayOrderId
    ) ||
    (
      order.paymentCreationStatus === PAYMENT_CREATION_STATUS.CREATED &&
      Boolean(order.razorpayOrderId)
    );

  if (
    paymentEligibility.canPay &&
    (!validCreationState || order.paymentVerifiedAt != null)
  ) {
    paymentEligibility = {
      canPay: false,
      paymentUnavailableReason:
        "Payment requires review. Please contact support.",
    };
  }

  res.status(200).json(
    new ApiResponse(true, "Order fetched successfully", {
      ...order.toObject(),
      paymentEligibility,
    })
  );
});

const OrderCustomer = require("../models/User");

const {
  parseAdminOrderQuery,
  makeSearchRegex,
  buildAdminOrderFilter,
} = require("../utils/adminOrderQuery");

const getAllOrders = asyncHandler(async (req, res) => {
  const validation = parseAdminOrderQuery(req.query);

  if (validation.error) {
    return res
      .status(400)
      .json(new ApiResponse(false, validation.error));
  }

  const options = validation.value;

  let customerIds = [];

  if (options.search) {
    const regex = makeSearchRegex(options.search);

    customerIds = await OrderCustomer.distinct("_id", {
      $or: [
        { name: regex },
        { phone: regex },
      ],
    });
  }

  const filter = buildAdminOrderFilter(options, customerIds);

  const total = await Order.countDocuments(filter);

  const pages = Math.max(
    1,
    Math.ceil(total / options.limit)
  );

  const page = Math.min(options.page, pages);

  const direction = options.sort === "oldest" ? 1 : -1;

  const orders = await Order.find(filter)
    .select(
      "orderId user items.isLargeOrder totalAmount deliveryAddress.fullName phone status paymentStatus preferredDeliveryDate createdAt -_id"
    )
    .populate("user", "name phone -_id")
    .sort({ createdAt: direction, _id: direction })
    .skip((page - 1) * options.limit)
    .limit(options.limit)
    .lean();

  res.set("Cache-Control", "no-store");

  res.status(200).json(
    new ApiResponse(true, "Orders fetched successfully", {
      items: orders,
      total,
      page,
      limit: options.limit,
      pages,
    })
  );
});


const getSingleOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    orderId: req.params.orderId,
  })
    .populate("user", "name email phone -_id")
    .select("-_id -__v -items._id -items.product -updatedAt");

  if (!order) {
    return res.status(404).json(new ApiResponse(false, "Order not found"));
  }

  res
    .status(200)
    .json(new ApiResponse(true, "Order fetched successfully", order));
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body || {};

  if (!Object.values(ORDER_STATUS).includes(status)) {
    return res.status(400).json(
      new ApiResponse(false, "Invalid order status")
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

  if (!isValidOrderTransition(order.status, status)) {
    return res.status(400).json(
      new ApiResponse(
        false,
        `Cannot change status from ${order.status} to ${status}`
      )
    );
  }

  const hasLargeOrder = order.items.some(
    (item) => item.isLargeOrder === true
  );

  const verifiedPaid =
    (order.refundStatus ?? "idle") === "idle" &&
    order.paymentVerifiedAt instanceof Date &&
    Number.isFinite(order.paymentVerifiedAt.getTime()) &&
    order.paymentStatus === PAYMENT_STATUS.PAID &&
    order.paymentCreationStatus === PAYMENT_CREATION_STATUS.CREATED &&
    /^order_[a-zA-Z0-9]+$/.test(order.razorpayOrderId || "") &&
    /^pay_[a-zA-Z0-9]+$/.test(order.razorpayPaymentId || "");

  const requiresPayment =
    [
      ORDER_STATUS.PREPARING,
      ORDER_STATUS.READY,
      ORDER_STATUS.OUT_FOR_DELIVERY,
      ORDER_STATUS.DELIVERED,
    ].includes(status) ||
    (
      status === ORDER_STATUS.CONFIRMED &&
      !hasLargeOrder
    );

  if (requiresPayment && !verifiedPaid) {
    return res.status(409).json(
      new ApiResponse(false, "Verified payment is required")
    );
  }

  const safeUnpaidOrder =
    (order.refundStatus ?? "idle") === "idle" &&
    [
      PAYMENT_STATUS.PENDING,
      PAYMENT_STATUS.FAILED,
    ].includes(order.paymentStatus) &&
    order.paymentCreationStatus === PAYMENT_CREATION_STATUS.IDLE &&
    order.razorpayOrderId === "" &&
    order.razorpayPaymentId === "" &&
    order.paymentVerifiedAt == null;

  if (
    status === ORDER_STATUS.CONFIRMED &&
    hasLargeOrder &&
    !verifiedPaid &&
    !safeUnpaidOrder
  ) {
    return res.status(409).json(
      new ApiResponse(false, "Payment requires reconciliation")
    );
  }

  if (
    status === ORDER_STATUS.CANCELLED &&
    !safeUnpaidOrder
  ) {
    return res.status(409).json(
      new ApiResponse(
        false,
        "Payment must be resolved before cancellation"
      )
    );
  }

  const updatedOrder = await Order.findOneAndUpdate(
    {
      _id: order._id,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentVerifiedAt: order.paymentVerifiedAt ?? null,
      refundStatus: (order.refundStatus ?? "idle") === "idle" ? { $in: ["idle", null] } : order.refundStatus,
      paymentCreationStatus: order.paymentCreationStatus,
      razorpayOrderId: order.razorpayOrderId,
      razorpayPaymentId: order.razorpayPaymentId,
      totalAmount: order.totalAmount,
    },
    {
      $set: { status },
    },
    {
      new: true,
      runValidators: true,
      writeConcern: { w: "majority" },
    }
  );

  if (!updatedOrder) {
    return res.status(409).json(
      new ApiResponse(
        false,
        "Order state changed. Refresh and try again."
      )
    );
  }

  return res.status(200).json(
    new ApiResponse(true, "Order status updated successfully", {
      orderId: updatedOrder.orderId,
      status: updatedOrder.status,
    })
  );
});

const updatePaymentStatus = asyncHandler(async (req, res) => {
  return res.status(403).json(
    new ApiResponse(
      false,
      "Manual payment status updates are disabled"
    )
  );
});


module.exports = {
  placeOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  getSingleOrder,
  updateOrderStatus,
  updatePaymentStatus,
};
