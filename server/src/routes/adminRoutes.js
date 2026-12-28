const express = require("express");

const {
  protect,
  adminOnly,
} = require("../middleware/authMiddleware");

const ApiResponse = require("../utils/ApiResponse");

const {
  getAllOrders,
  getSingleOrder,
  updateOrderStatus,
  updatePaymentStatus,
} = require("../controllers/orderController");


const {
  createProduct,
  getAdminProducts,
  updateProduct,
  updateProductAvailability,
} = require("../controllers/productController");

const {
  cancelAndRefund,
  refreshRefundStatus,
} = require("../controllers/refundController");

const { getDashboardStats } = require(
  "../controllers/dashboardController"
);

const router = express.Router();

router.get(
  "/dashboard/stats",
  protect,
  adminOnly,
  getDashboardStats
);

router.post(
  "/orders/:orderId/cancel-and-refund",
  protect,
  adminOnly,
  cancelAndRefund
);

router.post(
  "/orders/:orderId/refund-status",
  protect,
  adminOnly,
  refreshRefundStatus
);

router.get(
  "/dashboard",
  protect,
  adminOnly,
  (req, res) => {
    res.status(200).json(
      new ApiResponse(
        true,
        "Welcome Admin",
        req.user
      )
    );
  }
);

router.get(
  "/orders",
  protect,
  adminOnly,
  getAllOrders
);

router.get(
  "/orders/:orderId",
  protect,
  adminOnly,
  getSingleOrder
);

router.patch(
  "/orders/:orderId/status",
  protect,
  adminOnly,
  updateOrderStatus
);

router.patch(
  "/orders/:orderId/payment-status",
  protect,
  adminOnly,
  updatePaymentStatus
);

router.patch(
  "/products/:productId",
  protect,
  adminOnly,
  updateProduct
);

router.patch(
  "/products/:slug/availability",
  protect,
  adminOnly,
  updateProductAvailability
);


router.post(
  "/products",
  protect,
  adminOnly,
  createProduct
);

router.get(
  "/products",
  protect,
  adminOnly,
  getAdminProducts
);

module.exports = router;
