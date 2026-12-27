const mongoose = require("mongoose");

const businessSettingsSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: "main",
    },
    phone: {
      type: String,
      default: "",
    },
    email: {
      type: String,
      default: "",
    },
    whatsapp: {
      type: String,
      default: "",
    },
    location: {
      type: String,
      default: "Andhra Pradesh, India",
    },
    heroImageUrl: {
      type: String,
      default: "",
    },
    heroImagePublicId: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "BusinessSettings",
  businessSettingsSchema
);
