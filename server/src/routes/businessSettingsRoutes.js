const express = require("express");
const multer = require("multer");

const {
  protect,
  adminOnly,
} = require("../middleware/authMiddleware");

const {
  getBusinessSettings,
  updateBusinessContact,
  updateHeroImage,
  removeHeroImage,
} = require("../controllers/businessSettingsController");

const ApiResponse = require("../utils/ApiResponse");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 0,
  },
});

function receiveImage(req, res, next) {
  upload.single("image")(req, res, (error) => {
    if (error) {
      return res.status(400).json(
        new ApiResponse(
          false,
          "Upload one image with a maximum size of 5 MB"
        )
      );
    }

    next();
  });
}

const router = express.Router();

router.get("/", getBusinessSettings);

router.put(
  "/contact",
  protect,
  adminOnly,
  updateBusinessContact
);

router.post(
  "/hero-image",
  protect,
  adminOnly,
  receiveImage,
  updateHeroImage
);

router.delete(
  "/hero-image",
  protect,
  adminOnly,
  removeHeroImage
);

module.exports = router;
