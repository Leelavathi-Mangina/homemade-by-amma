const Enquiry = require("../models/Enquiry");

const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");
const validateEnquiry = require("../utils/validateEnquiry");

const createEnquiry = asyncHandler(async (req, res) => {
  const result = validateEnquiry(req.body);

  if (result.error) {
    return res
      .status(400)
      .json(new ApiResponse(false, result.error));
  }

  await Enquiry.create(result.value);

  res.status(201).json(
    new ApiResponse(
      true,
      "Enquiry submitted successfully. We will contact you soon."
    )
  );
});

const getEnquiries = asyncHandler(async (req, res) => {
  const rawPage = req.query.page ?? "1";

  if (
    typeof rawPage !== "string" ||
    !/^[1-9]\d{0,4}$/.test(rawPage)
  ) {
    return res
      .status(400)
      .json(new ApiResponse(false, "Invalid page number"));
  }

  const page = Number(rawPage);
  const limit = 20;

  const [items, total] = await Promise.all([
    Enquiry.find()
      .select("-__v")
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    Enquiry.countDocuments(),
  ]);

  res.set("Cache-Control", "no-store");

  res.status(200).json(
    new ApiResponse(true, "Enquiries fetched successfully", {
      items,
      page,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
    })
  );
});

const updateEnquiryStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const status = req.body?.status;

  if (!/^[a-f\d]{24}$/i.test(id)) {
    return res
      .status(400)
      .json(new ApiResponse(false, "Invalid enquiry ID"));
  }

  if (!["New", "Contacted", "Resolved"].includes(status)) {
    return res
      .status(400)
      .json(new ApiResponse(false, "Invalid enquiry status"));
  }

  const enquiry = await Enquiry.findByIdAndUpdate(
    id,
    { $set: { status } },
    { new: true, runValidators: true }
  ).select("_id status");

  if (!enquiry) {
    return res
      .status(404)
      .json(new ApiResponse(false, "Enquiry not found"));
  }

  res.status(200).json(
    new ApiResponse(true, "Enquiry status updated", enquiry)
  );
});

module.exports = {
  createEnquiry,
  getEnquiries,
  updateEnquiryStatus,
};
