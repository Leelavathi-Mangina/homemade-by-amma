const Cart = require("../models/Cart");
const Product = require("../models/Product");

const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");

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

const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity } = req.body;

  if (!productId || !quantity) {
    return res
      .status(400)
      .json(new ApiResponse(false, "Product ID and quantity are required"));
  }
  const product = await Product.findById(productId).populate("category");

  if (!product) {
    return res.status(404).json(new ApiResponse(false, "Product not found"));
  }

  if (!product.isAvailable) {
    return res
      .status(400)
      .json(new ApiResponse(false, `${product.name} is currently unavailable`));
  }

  if (!product.category || !product.category.isActive) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          false,
          `${product.name} is currently unavailable because its category is inactive`,
        ),
      );
  }

  let cart = await Cart.findOne({
    user: req.user._id,
  });

  if (!cart) {
    cart = await Cart.create({
      user: req.user._id,
      items: [],
    });
  }

  const existingItem = cart.items.find(
    (item) => item.product.toString() === productId,
  );

  const finalQuantity = existingItem
    ? existingItem.quantity + quantity
    : quantity;

  const roundedFinalQuantity = Math.round(finalQuantity * 100) / 100;

  const quantityError = validateProductQuantity(product, roundedFinalQuantity);

  if (quantityError) {
    return res.status(400).json(new ApiResponse(false, quantityError));
  }

  if (existingItem) {
    existingItem.quantity = roundedFinalQuantity;
  } else {
    cart.items.push({
      product: productId,
      quantity: roundedFinalQuantity,
    });
  }

  await cart.save();

  await cart.populate("items.product");

  res.status(200).json(new ApiResponse(true, "Product added to cart", cart));
});

const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({
    user: req.user._id,
  }).populate("items.product");

  res
    .status(200)
    .json(new ApiResponse(true, "Cart fetched successfully", cart));
});

const updateCartItem = asyncHandler(async (req, res) => {
  const { productId, quantity } = req.body;

  const cart = await Cart.findOne({
    user: req.user._id,
  });

  if (!cart) {
    return res.status(404).json(new ApiResponse(false, "Cart not found"));
  }

  const item = cart.items.find((item) => item.product.toString() === productId);

  if (!item) {
    return res
      .status(404)
      .json(new ApiResponse(false, "Product not found in cart"));
  }

  const product = await Product.findById(productId).populate("category");

  if (!product) {
    return res
      .status(404)
      .json(new ApiResponse(false, "Product no longer exists"));
  }

  if (!product.isAvailable) {
    return res
      .status(400)
      .json(new ApiResponse(false, `${product.name} is currently unavailable`));
  }

  if (!product.category || !product.category.isActive) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          false,
          `${product.name} is currently unavailable because its category is inactive`,
        ),
      );
  }

  const quantityError = validateProductQuantity(product, quantity);

  if (quantityError) {
    return res.status(400).json(new ApiResponse(false, quantityError));
  }

  item.quantity = quantity;

  await cart.save();

  await cart.populate("items.product");

  res
    .status(200)
    .json(new ApiResponse(true, "Cart updated successfully", cart));
});

const removeCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  const cart = await Cart.findOne({
    user: req.user._id,
  });

  if (!cart) {
    return res.status(404).json(new ApiResponse(false, "Cart not found"));
  }

  cart.items = cart.items.filter(
    (item) => item.product.toString() !== productId,
  );

  await cart.save();

  await cart.populate("items.product");

  res.status(200).json(new ApiResponse(true, "Item removed from cart", cart));
});

const clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({
    user: req.user._id,
  });

  if (!cart) {
    return res.status(404).json(new ApiResponse(false, "Cart not found"));
  }

  cart.items = [];

  await cart.save();

  await cart.populate("items.product");

  res
    .status(200)
    .json(new ApiResponse(true, "Cart cleared successfully", cart));
});

module.exports = {
  addToCart,
  getCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
