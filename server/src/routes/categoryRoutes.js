const express = require("express");

const {
  createCategory,
  getCategories,
  getAllCategories,
  updateCategory,
  updateCategoryStatus,
} = require("../controllers/categoryController");

const {
  protect,
  adminOnly,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, adminOnly, createCategory);


router.get(
  "/admin/all",
  protect,
  adminOnly,
  getAllCategories
);

router.get("/", getCategories);

router.patch(
  "/:categoryId",
  protect,
  adminOnly,
  updateCategory
);

router.patch(
  "/:categoryId/status",
  protect,
  adminOnly,
  updateCategoryStatus
);

module.exports = router;