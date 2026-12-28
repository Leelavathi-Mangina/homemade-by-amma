function validateProductCreation(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Invalid product data");
  }

  const product = {};

  for (const key of [
    "productId", "name", "slug", "category",
    "shortDescription", "description", "shelfLife"
  ]) {
    if (typeof body[key] !== "string" || !body[key].trim()) {
      throw new Error(`${key} is required`);
    }

    product[key] = body[key].trim();
  }

  if (!/^[a-zA-Z0-9_-]+$/.test(product.productId) ||
      product.productId.toLowerCase() === "new") {
    throw new Error("Invalid product ID");
  }

  product.slug = product.slug.toLowerCase();

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.slug)) {
    throw new Error("Invalid product slug");
  }

  if (!/^[a-fA-F0-9]{24}$/.test(product.category)) {
    throw new Error("Invalid category");
  }

  const fields = [
    ["price", undefined, 1],
    ["minOrderQuantity", 1, 0.25],
    ["quantityStep", 0.5, 0.25],
    ["estimatedDeliveryDays", 3, 1],
    ["largeOrderThreshold", 20, 0.25],
  ];

  for (const [key, fallback, minimum] of fields) {
    const value = body[key] === undefined ? fallback : body[key];

    if (typeof value !== "number" ||
        !Number.isFinite(value) ||
        value < minimum) {
      throw new Error(`Invalid ${key}`);
    }

    product[key] = value;
  }

  if (!Number.isInteger(product.estimatedDeliveryDays)) {
    throw new Error("Delivery days must be a whole number");
  }

  if (body.approximatePiecesPerKg !== undefined) {
    if (!Number.isInteger(body.approximatePiecesPerKg) ||
        body.approximatePiecesPerKg < 1) {
      throw new Error("Invalid approximate pieces per kg");
    }

    product.approximatePiecesPerKg = body.approximatePiecesPerKg;
  }

  if (body.unit !== undefined && body.unit !== "kg") {
    throw new Error("Only kg is supported for new food products");
  }

  product.unit = "kg";

  const ingredients = body.ingredients === undefined
    ? []
    : body.ingredients;

  if (!Array.isArray(ingredients) ||
      ingredients.some((item) => typeof item !== "string")) {
    throw new Error("Ingredients must be a list of strings");
  }

  product.ingredients = ingredients
    .map((item) => item.trim())
    .filter(Boolean);

  for (const [key, fallback] of [
    ["madeToOrder", true],
    ["customizable", false],
    ["featured", false],
  ]) {
    const value = body[key] === undefined ? fallback : body[key];

    if (typeof value !== "boolean") {
      throw new Error(`Invalid ${key}`);
    }

    product[key] = value;
  }

  // New products remain unpublished until explicitly enabled.
  product.isAvailable = false;

  return product;
}

module.exports = validateProductCreation;