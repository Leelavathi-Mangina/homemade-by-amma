const BusinessSettings = require("../models/BusinessSettings");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");

const {
  validateBusinessContact,
  isSupportedImage,
} = require("../utils/businessSettingsValidation");

const { uploadImage } = require("../services/cloudinaryService");

function publicSettings(settings) {
  return {
    phone: settings?.phone ?? "",
    email: settings?.email ?? "",
    whatsapp: settings?.whatsapp ?? "",
    location: settings?.location ?? "Andhra Pradesh, India",
    heroImageUrl: settings?.heroImageUrl ?? "",
  };
}

const getBusinessSettings = asyncHandler(async (req, res) => {
  const settings = await BusinessSettings.findById("main").lean();

  res.set("Cache-Control", "no-store");

  res.status(200).json(
    new ApiResponse(
      true,
      "Business settings fetched",
      publicSettings(settings)
    )
  );
});

const updateBusinessContact = asyncHandler(async (req, res) => {
  let contact;

  try {
    contact = validateBusinessContact(req.body);
  } catch (error) {
    return res.status(400).json(
      new ApiResponse(false, error.message)
    );
  }

  const settings = await BusinessSettings.findOneAndUpdate(
    { _id: "main" },
    { $set: contact },
    { upsert: true, new: true, runValidators: true }
  );

  res.status(200).json(
    new ApiResponse(
      true,
      "Business contact updated",
      publicSettings(settings)
    )
  );
});

const updateHeroImage = asyncHandler(async (req, res) => {
  if (!req.file || !isSupportedImage(req.file.buffer)) {
    return res.status(400).json(
      new ApiResponse(false, "Choose a JPEG, PNG or WebP image")
    );
  }

  const uploaded = await uploadImage(
    req.file.buffer,
    "homemade-by-amma/business"
  );

  if (
    typeof uploaded?.url !== "string" ||
    !uploaded.url.startsWith("https://") ||
    !uploaded.publicId
  ) {
    throw new Error("Invalid image upload response");
  }

  const settings = await BusinessSettings.findOneAndUpdate(
    { _id: "main" },
    {
      $set: {
        heroImageUrl: uploaded.url,
        heroImagePublicId: uploaded.publicId,
      },
    },
    { upsert: true, new: true, runValidators: true }
  );

  res.status(200).json(
    new ApiResponse(
      true,
      "Home page photo updated",
      publicSettings(settings)
    )
  );
});

const removeHeroImage = asyncHandler(async (req, res) => {
  const settings = await BusinessSettings.findOneAndUpdate(
    { _id: "main" },
    {
      $set: {
        heroImageUrl: "",
        heroImagePublicId: "",
      },
    },
    { upsert: true, new: true }
  );

  res.status(200).json(
    new ApiResponse(
      true,
      "Home page photo removed",
      publicSettings(settings)
    )
  );
});

module.exports = {
  getBusinessSettings,
  updateBusinessContact,
  updateHeroImage,
  removeHeroImage,
};
