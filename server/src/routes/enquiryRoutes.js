const express = require("express");
const { rateLimit } = require("express-rate-limit");

const {
  protect,
  adminOnly,
} = require("../middleware/authMiddleware");

const {
  createEnquiry,
  getEnquiries,
  updateEnquiryStatus,
} = require("../controllers/enquiryController");

const ApiResponse = require("../utils/ApiResponse");

const router = express.Router();

const enquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,

  handler: (req, res) => {
    res.status(429).json(
      new ApiResponse(
        false,
        "Too many enquiries. Please try again later."
      )
    );
  },
});

router.post("/", enquiryLimiter, createEnquiry);

router.get("/", protect, adminOnly, getEnquiries);

router.patch(
  "/:id/status",
  protect,
  adminOnly,
  updateEnquiryStatus
);

module.exports = router;
