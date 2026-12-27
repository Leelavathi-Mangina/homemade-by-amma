const Order = require("../models/Order");
const Product = require("../models/Product");
const Category = require("../models/Category");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");
const summarizeOrders = require("../utils/dashboardStats");

const getDashboardStats = asyncHandler(async (req, res) => {
  const [orders, totalProducts, availableProducts, activeCategories] =
    await Promise.all([
      Order.find()
        .select(
          "orderId status paymentStatus totalAmount createdAt preferredDeliveryDate " +
          "items.isLargeOrder paymentCreationStatus paymentVerifiedAt " +
          "razorpayOrderId razorpayPaymentId refundStatus refundAmountInPaise " +
          "refundProcessedAt razorpayRefundId -_id"
        )
        .sort({ createdAt: -1 })
        .lean(),

      Product.countDocuments(),

      Product.countDocuments({ isAvailable: true }),

      Category.countDocuments({ isActive: true }),
    ]);

  const stats = {
    ...summarizeOrders(orders),
    totalProducts,
    availableProducts,
    activeCategories,
  };

  const recentOrders = orders.slice(0, 5).map((order) => ({
    orderId: order.orderId,
    status: order.status,
    paymentStatus: order.paymentStatus,
    totalAmount: order.totalAmount,
    createdAt: order.createdAt,
    preferredDeliveryDate: order.preferredDeliveryDate,
    isLargeOrder: order.items?.some(
      (item) => item.isLargeOrder === true
    ) ?? false,
  }));

  res.set("Cache-Control", "no-store");

  return res.status(200).json(
    new ApiResponse(true, "Dashboard statistics fetched", {
      stats,
      recentOrders,
      generatedAt: new Date().toISOString(),
    })
  );
});

module.exports = { getDashboardStats };
