const Category = require("../models/Category");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");

const createCategory = asyncHandler(async (req, res) => {
  const { categoryId, name, slug, description, image } = req.body;

  if (!categoryId || !name || !slug || !description) {
    return res
      .status(400)
      .json(new ApiResponse(false, "All required fields must be provided"));
  }

  const category = await Category.create({
    categoryId,
    name,
    slug,
    description,
    image,
  });

  res
    .status(201)
    .json(new ApiResponse(true, "Category created successfully", category));
});

const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true });

  res
    .status(200)
    .json(new ApiResponse(true, "Categories fetched successfully", categories));
});

const getAllCategories = asyncHandler(
  async (req, res) => {
    const categories = await Category.find();

    res.status(200).json(
      new ApiResponse(
        true,
        "All categories fetched successfully",
        categories
      )
    );
  }
);

const updateCategory = asyncHandler(async (req, res) => {
  const { categoryId } = req.params;

  const { name, slug, description, image } = req.body;

  const category = await Category.findOne({ categoryId });

  if (!category) {
    return res.status(404).json(new ApiResponse(false, "Category not found"));
  }

  if (name && name !== category.name) {
    const existingName = await Category.findOne({
      name,
      _id: { $ne: category._id },
    });

    if (existingName) {
      return res
        .status(409)
        .json(new ApiResponse(false, "Category name already exists"));
    }
  }

  if (slug && slug !== category.slug) {
    const existingSlug = await Category.findOne({
      slug,
      _id: { $ne: category._id },
    });

    if (existingSlug) {
      return res
        .status(409)
        .json(new ApiResponse(false, "Category slug already exists"));
    }
  }

  category.name = name ?? category.name;
  category.slug = slug ?? category.slug;
  category.description = description ?? category.description;
  category.image = image ?? category.image;

  await category.save();

  res
    .status(200)
    .json(new ApiResponse(true, "Category updated successfully", category));
});

const updateCategoryStatus = asyncHandler(async (req, res) => {
  const { categoryId } = req.params;
  const { isActive } = req.body;

  if (typeof isActive !== "boolean") {
    return res
      .status(400)
      .json(new ApiResponse(false, "isActive must be a boolean"));
  }

  const category = await Category.findOne({ categoryId });

  if (!category) {
    return res.status(404).json(new ApiResponse(false, "Category not found"));
  }

  category.isActive = isActive;

  await category.save();

  res.status(200).json(
    new ApiResponse(true, "Category status updated successfully", {
      categoryId: category.categoryId,
      name: category.name,
      isActive: category.isActive,
    }),
  );
});

module.exports = {
  createCategory,
  getCategories,
  getAllCategories,
  updateCategory,
  updateCategoryStatus,
};
