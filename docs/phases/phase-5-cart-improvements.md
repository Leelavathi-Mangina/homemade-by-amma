
# Phase 5 — Cart Improvements and Configurable Quantity Validation

## 1. Overview

This phase of Homemade by Amma improves the customer shopping cart by introducing configurable product quantities, fractional ordering, direct quantity input, backend business rule validation and improved frontend error handling.

The implementation connects the product configuration managed by administrators with the customer-facing purchasing experience.

Customers can select quantities according to product-specific ordering requirements instead of being restricted to fixed whole-number quantities.

## 2. Objectives

- Support fractional product quantities.
- Enforce product-specific minimum order quantities.
- Enforce configurable quantity increments.
- Support direct quantity input.
- Validate product availability before cart modifications.
- Validate category activation status.
- Improve frontend cart error handling.
- Display approximate product piece counts.
- Maintain consistency between frontend cart state and backend cart data.
- Improve the bulk-ordering experience.

## 3. Business Requirements

Homemade by Amma primarily serves customers ordering homemade food for celebrations, functions and other occasions.

Customers may require quantities such as:

- 0.25 kg of pickle.
- 1.5 kg of sweets.
- 10 kg of snacks.
- 20 kg of Boondi Laddu.

Different products may have different minimum order quantities and quantity increments.

Customers should also be able to enter large quantities directly instead of repeatedly clicking an increment button.

The application must validate these quantities using the current product configuration stored in the database.

## 4. Dependency on Product Configuration

This phase depends on the product configuration introduced in the previous implementation.

Relevant product fields include:

| Field | Purpose |
|---|---|
| minOrderQuantity | Minimum permitted order quantity |
| quantityStep | Permitted quantity increment |
| approximatePiecesPerKg | Approximate number of pieces per kilogram |
| isAvailable | Product availability |
| category | Reference to the associated category |
| unit | Product measurement unit |

The administrator manages these values through the product management interface.

The cart system uses these values to enforce customer ordering requirements.

---

# PART A — CART DATA MODEL

## 5. Cart Model Location

File:

`server/src/models/Cart.js`

The Cart model stores customer-specific cart information in MongoDB.

## 6. Updated Cart Item Schema

```javascript
const cartItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },

  quantity: {
    type: Number,
    required: true,
    min: 0.25,
  },
});
```

Each cart item contains a reference to a product and its selected quantity.

## 7. Fractional Quantity Support

Previous schema constraint:

```javascript
min: 1
```

Updated schema constraint:

```javascript
min: 0.25
```

The previous constraint prevented quantities below one unit from being stored.

The updated constraint supports fractional quantities.

Examples:

```text
0.25 kg
0.5 kg
0.75 kg
1.5 kg
2.25 kg
```

The schema minimum is a general storage constraint.

Individual product minimum quantities are enforced separately through controller validation.

## 8. Product Reference

```javascript
product: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Product",
  required: true,
}
```

Instead of duplicating the complete product information in every cart item, the cart stores a reference to the Product document.

This allows cart operations to retrieve current product information when required.

Benefits include:

- Reduced product data duplication.
- Access to current product prices.
- Access to current ordering configuration.
- Access to current product availability.

## 9. Complete Cart Schema

```javascript
const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    items: [cartItemSchema],

    expiresAt: {
      type: Date,
      default: () =>
        new Date(
          Date.now() + 7 * 24 * 60 * 60 * 1000
        ),
    },
  },
  {
    timestamps: true,
  },
);
```

## 10. User-Specific Cart

The cart contains a reference to its associated user.

```javascript
unique: true
```

This defines a unique index requirement for the user field, intended to prevent multiple cart documents for the same user.

The actual database index should be verified during final validation.

Cart operations retrieve the cart using the authenticated user's ID.

## 11. Cart Expiration

The existing `expiresAt` field calculates an expiration date seven days after cart creation.

```javascript
Date.now() + 7 * 24 * 60 * 60 * 1000
```

Calculation:

```text
7 days
× 24 hours
× 60 minutes
× 60 seconds
× 1000 milliseconds
```

This field remains unchanged in the current implementation.

However, storing an expiration date does not automatically delete expired documents.

The reviewed schema does not explicitly define a TTL index.

Actual expiration enforcement, existing database indexes and expiration renewal behaviour must be verified separately.

## 12. Automatic Timestamps

```javascript
timestamps: true
```

Mongoose maintains:

- createdAt
- updatedAt

These timestamps provide information about cart creation and modification.

## 13. Model Export

```javascript
module.exports = mongoose.model(
  "Cart",
  cartSchema
);
```

The exported model is used by the cart controller to retrieve, create and modify cart documents.

---

# PART B — BACKEND QUANTITY VALIDATION

## 14. Cart Controller Location

File:

`server/src/controllers/cartController.js`

The controller manages the following operations:

- Add product to cart.
- Retrieve cart.
- Update cart item quantity.
- Remove cart item.
- Clear cart.

A reusable quantity validation function was introduced in this phase.

## 15. Reusable Quantity Validation Function

```javascript
function validateProductQuantity(product, quantity) {
  const minimumQuantity =
    product.minOrderQuantity ?? 1;

  const quantityStep =
    product.quantityStep ?? 0.5;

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

  const stepsFromMinimum =
    (quantity - minimumQuantity) / quantityStep;

  const followsStep =
    Math.abs(
      stepsFromMinimum - Math.round(stepsFromMinimum)
    ) < 1e-9;

  if (!followsStep) {
    return `Quantity for ${product.name} must increase in steps of ${quantityStep} ${product.unit}`;
  }

  return null;
}
```

## 16. Purpose of Reusable Validation

Both adding a product and updating an existing cart item require quantity validation.

Writing the same validation conditions independently in each controller would introduce duplication.

The reusable function centralizes these rules within the cart controller.

Benefits:

- Reduced code duplication.
- Consistent validation.
- Easier maintenance.
- Easier testing.
- Improved readability.

## 17. Minimum Quantity Configuration

```javascript
const minimumQuantity =
  product.minOrderQuantity ?? 1;
```

The product-specific minimum quantity is retrieved from the Product document.

If the field is null or undefined, the fallback value is 1.

This supports compatibility with older product records.

## 18. Quantity Step Configuration

```javascript
const quantityStep =
  product.quantityStep ?? 0.5;
```

The quantity step determines the permitted increment from the minimum order quantity.

The default fallback is 0.5.

For example:

```text
Minimum quantity: 1 kg
Quantity step: 0.5 kg

Valid quantities:
1 kg
1.5 kg
2 kg
2.5 kg
3 kg
```

## 19. Numeric Type Validation

```javascript
typeof quantity !== "number"
```

This condition rejects values that are not JavaScript numbers when passed directly to the validation function.

For example:

```javascript
1.5       // Number
"1.5"     // String
null      // Object
true      // Boolean
```

Only the numeric value is suitable for quantity validation.

The add-to-cart controller currently performs arithmetic before calling this function, which introduces a separate input-validation gap documented later.

## 20. Finite Number Validation

```javascript
!Number.isFinite(quantity)
```

This prevents invalid numeric values such as:

- NaN
- Infinity
- Negative Infinity

A quantity must represent a finite amount of product.

## 21. Positive Quantity Validation

```javascript
quantity <= 0
```

Zero and negative quantities are rejected by the validation function.

Removing a product is handled through the separate remove-cart-item operation rather than by setting its quantity to zero.

## 22. Minimum Quantity Validation

```javascript
if (quantity < minimumQuantity) {
  return `Minimum order quantity for ${product.name} is ${minimumQuantity} ${product.unit}`;
}
```

This ensures that the requested quantity satisfies the product-specific minimum.

Example:

```text
Product: Boondi Laddu
Minimum quantity: 1 kg
Requested quantity: 0.5 kg
```

Expected validation message:

```text
Minimum order quantity for Boondi Laddu is 1 kg
```

## 23. Quantity Step Formula

```javascript
const stepsFromMinimum =
  (quantity - minimumQuantity) / quantityStep;
```

The intended quantity rule is:

```text
Valid quantity =
Minimum quantity + (Number of steps × Quantity step)
```

The number of steps must be a non-negative integer.

The minimum quantity validation ensures that the requested quantity is not below the minimum.

## 24. Valid Quantity Example

```text
Minimum quantity = 1
Quantity step = 0.5
Requested quantity = 2.5
```

Calculation:

```text
Steps from minimum = (2.5 - 1) / 0.5
                   = 1.5 / 0.5
                   = 3
```

Since 3 is an integer, the quantity follows the configured increment.

## 25. Invalid Quantity Example

```text
Minimum quantity = 1
Quantity step = 0.5
Requested quantity = 1.25
```

Calculation:

```text
Steps from minimum = (1.25 - 1) / 0.5
                   = 0.25 / 0.5
                   = 0.5
```

Since 0.5 is not an integer, the requested quantity does not follow the configured increment.

## 26. Why Validation Starts From the Minimum

Consider the following illustrative configuration:

```text
Minimum quantity: 0.75 kg
Quantity step: 0.5 kg
```

Valid quantities include:

```text
0.75 kg
1.25 kg
1.75 kg
2.25 kg
```

Checking only whether the quantity is divisible by 0.5 would incorrectly reject these values.

Subtracting the minimum quantity before dividing by the quantity step correctly represents the intended ordering sequence.

## 27. Floating-Point Precision

JavaScript numbers use floating-point representation.

Some decimal calculations cannot be represented exactly.

Example:

```javascript
0.1 + 0.2
```

Possible result:

```javascript
0.30000000000000004
```

Strict equality comparisons can therefore produce unexpected validation results.

## 28. Floating-Point Tolerance

```javascript
const followsStep =
  Math.abs(
    stepsFromMinimum - Math.round(stepsFromMinimum)
  ) < 1e-9;
```

`Math.round()` returns the nearest integer.

`Math.abs()` returns the absolute difference between the calculated number of steps and that integer.

The tolerance:

```javascript
1e-9
```

Represents:

```text
0.000000001
```

A very small difference is accepted to account for floating-point representation errors.

This is more tolerant than requiring exact integer equality.

## 29. Validation Return Contract

The validation function returns:

- An error message when validation fails.
- `null` when validation succeeds.

The calling controller uses the returned value to decide whether to reject the request.

```javascript
const quantityError =
  validateProductQuantity(product, quantity);

if (quantityError) {
  return res.status(400).json(
    new ApiResponse(false, quantityError)
  );
}
```

This separates validation logic from HTTP response handling.

---

# PART C — ADD TO CART

## 30. Add-to-Cart Controller

The updated `addToCart` controller validates product availability, category activation and the final accumulated quantity before saving the cart item.

## 31. Complete Add-to-Cart Implementation

```javascript
const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity } = req.body;

  if (!productId || !quantity) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          false,
          "Product ID and quantity are required"
        )
      );
  }

  const product = await Product.findById(productId)
    .populate("category");

  if (!product) {
    return res.status(404).json(
      new ApiResponse(false, "Product not found")
    );
  }

  if (!product.isAvailable) {
    return res.status(400).json(
      new ApiResponse(
        false,
        `${product.name} is currently unavailable`
      )
    );
  }

  if (!product.category || !product.category.isActive) {
    return res.status(400).json(
      new ApiResponse(
        false,
        `${product.name} is currently unavailable because its category is inactive`
      )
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
    (item) => item.product.toString() === productId
  );

  const finalQuantity = existingItem
    ? existingItem.quantity + quantity
    : quantity;

  const roundedFinalQuantity =
    Math.round(finalQuantity * 100) / 100;

  const quantityError = validateProductQuantity(
    product,
    roundedFinalQuantity
  );

  if (quantityError) {
    return res.status(400).json(
      new ApiResponse(false, quantityError)
    );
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

  res.status(200).json(
    new ApiResponse(
      true,
      "Product added to cart",
      cart
    )
  );
});
```

The code is presented with formatting adjusted for documentation readability.

## 32. Request Body

```javascript
const { productId, quantity } = req.body;
```

Illustrative request:

```json
{
  "productId": "mongodb-product-object-id",
  "quantity": 2.5
}
```

The product ID used by this controller is the MongoDB Product document ID, not the separate business product ID such as 001.

## 33. Required Field Validation

```javascript
if (!productId || !quantity)
```

The controller rejects requests when the product ID or quantity is missing or falsy.

This condition alone does not guarantee that the requested quantity is a positive number.

Additional raw input validation is required during final cleanup.

## 34. Product Retrieval

```javascript
const product = await Product.findById(productId)
  .populate("category");
```

The backend retrieves the current product record and its associated category.

This is necessary because product configuration and availability may change after the customer opens a product page.

## 35. Product Existence Validation

```javascript
if (!product) {
  return res.status(404).json(
    new ApiResponse(false, "Product not found")
  );
}
```

A nonexistent product cannot be added to the cart.

HTTP status:

`404 Not Found`

Malformed MongoDB IDs may require separate error handling verification.

## 36. Product Availability Validation

```javascript
if (!product.isAvailable) {
  return res.status(400).json(
    new ApiResponse(
      false,
      `${product.name} is currently unavailable`
    )
  );
}
```

This prevents customers from adding products that the administrator has marked as unavailable.

The backend performs this check independently of the public product listing.

## 37. Category Activation Validation

```javascript
if (!product.category || !product.category.isActive) {
  return res.status(400).json(
    new ApiResponse(
      false,
      `${product.name} is currently unavailable because its category is inactive`
    )
  );
}
```

A product cannot be added when its category is inactive or its category reference cannot be resolved.

This connects cart validation with the category management implementation.

## 38. Availability Rules

| Product available | Category active | Add-to-cart behaviour |
|---|---|---|
| Yes | Yes | Continue to quantity validation |
| Yes | No | Reject |
| No | Yes | Reject |
| No | No | Reject |

Product and category availability are independent conditions.

Both must be satisfied.

## 39. Retrieving the Customer Cart

```javascript
let cart = await Cart.findOne({
  user: req.user._id,
});
```

The authenticated user's ID is used to retrieve the cart.

The controller does not accept a customer user ID from the request body.

This helps prevent customers from modifying another customer's cart through a supplied user ID.

The existing authentication middleware must correctly establish `req.user`.

## 40. Creating a Cart When Required

```javascript
if (!cart) {
  cart = await Cart.create({
    user: req.user._id,
    items: [],
  });
}
```

A cart is created when the customer does not already have one.

This is an example of creating a resource when it is first required.

The current implementation creates the empty cart before final quantity validation.

Consequently, an invalid first add-to-cart request may leave an empty cart document.

## 41. Finding an Existing Cart Item

```javascript
const existingItem = cart.items.find(
  (item) => item.product.toString() === productId
);
```

The controller searches the existing cart items for the requested product.

MongoDB ObjectIds are converted to strings for comparison with the supplied product ID.

If a matching item exists, its quantity is updated instead of adding another item for the same product.

## 42. Calculating the Final Quantity

```javascript
const finalQuantity = existingItem
  ? existingItem.quantity + quantity
  : quantity;
```

If the product already exists in the cart, the requested quantity is added to its existing quantity.

Example:

```text
Existing quantity: 2 kg
Additional quantity: 1.5 kg
Final quantity: 3.5 kg
```

If the product does not exist in the cart, the requested quantity becomes its initial quantity.

## 43. Rounding the Final Quantity

```javascript
const roundedFinalQuantity =
  Math.round(finalQuantity * 100) / 100;
```

This rounds the calculated quantity to two decimal places.

Example:

```text
0.30000000000000004 → 0.3
```

This reduces common floating-point representation issues.

However, rounding before validation may also silently change invalid input values into valid quantities.

The intended quantity precision must be finalized consistently across the application.

## 44. Final Quantity Validation

```javascript
const quantityError = validateProductQuantity(
  product,
  roundedFinalQuantity
);
```

The accumulated quantity is validated against the current product configuration.

Validating the final quantity is important because it is the quantity that will be stored in the cart.

The raw requested addition also requires independent validation, which is currently a known improvement.

## 45. Updating an Existing Item

```javascript
if (existingItem) {
  existingItem.quantity = roundedFinalQuantity;
}
```

The existing cart item is updated with the validated accumulated quantity.

## 46. Adding a New Item

```javascript
else {
  cart.items.push({
    product: productId,
    quantity: roundedFinalQuantity,
  });
}
```

A new cart item is added when the product does not already exist in the cart.

## 47. Saving and Populating the Cart

```javascript
await cart.save();

await cart.populate("items.product");
```

`save()` persists the updated cart in MongoDB.

`populate()` retrieves the referenced product information for each cart item.

The populated response allows the frontend to access product details required to display the cart.

## 48. Successful Response

```javascript
res.status(200).json(
  new ApiResponse(
    true,
    "Product added to cart",
    cart
  )
);
```

The backend returns the updated cart after saving it.

The frontend uses this response to synchronize its cart state.

## 49. Add-to-Cart Execution Flow

```text
Customer selects quantity
        |
        v
Frontend sends product ID and quantity
        |
        v
Backend checks required fields
        |
        v
Retrieve product and category
        |
        v
Validate product existence
        |
        v
Validate product availability
        |
        v
Validate category activation
        |
        v
Find or create customer cart
        |
        v
Find existing product item
        |
        v
Calculate accumulated quantity
        |
        v
Round final quantity
        |
        v
Validate product quantity rules
        |
        v
Update or insert cart item
        |
        v
Save cart in MongoDB
        |
        v
Populate product information
        |
        v
Return updated cart
```

---

# PART D — UPDATE CART ITEM

## 50. Update Cart Item Controller

The `updateCartItem` controller replaces the existing quantity of a cart item.

Unlike adding to the cart, it does not accumulate the supplied quantity.

## 51. Complete Update Implementation

```javascript
const updateCartItem = asyncHandler(async (req, res) => {
  const { productId, quantity } = req.body;

  const cart = await Cart.findOne({
    user: req.user._id,
  });

  if (!cart) {
    return res.status(404).json(
      new ApiResponse(false, "Cart not found")
    );
  }

  const item = cart.items.find(
    (item) => item.product.toString() === productId
  );

  if (!item) {
    return res.status(404).json(
      new ApiResponse(
        false,
        "Product not found in cart"
      )
    );
  }

  const product = await Product.findById(productId)
    .populate("category");

  if (!product) {
    return res.status(404).json(
      new ApiResponse(
        false,
        "Product no longer exists"
      )
    );
  }

  if (!product.isAvailable) {
    return res.status(400).json(
      new ApiResponse(
        false,
        `${product.name} is currently unavailable`
      )
    );
  }

  if (!product.category || !product.category.isActive) {
    return res.status(400).json(
      new ApiResponse(
        false,
        `${product.name} is currently unavailable because its category is inactive`
      )
    );
  }

  const quantityError =
    validateProductQuantity(product, quantity);

  if (quantityError) {
    return res.status(400).json(
      new ApiResponse(false, quantityError)
    );
  }

  item.quantity = quantity;

  await cart.save();

  await cart.populate("items.product");

  res.status(200).json(
    new ApiResponse(
      true,
      "Cart updated successfully",
      cart
    )
  );
});
```

## 52. Cart and Item Existence

Before updating a quantity, the controller verifies:

- The authenticated customer's cart exists.
- The requested product exists in that cart.

If either condition fails, the controller returns a 404 response.

## 53. Current Product Configuration

The controller retrieves the Product document again rather than relying only on previously loaded frontend information.

This allows it to validate the requested quantity against the latest configuration.

## 54. Revalidation of Availability

A product may become unavailable after being added to the cart.

Similarly, its category may become inactive.

The quantity update operation checks both conditions before modifying the cart.

## 55. Direct Quantity Replacement

```javascript
item.quantity = quantity;
```

The requested quantity replaces the existing quantity.

Example:

```text
Existing quantity: 2 kg
Requested quantity: 20 kg
Updated quantity: 20 kg
```

This behaviour supports direct quantity entry in the customer cart.

## 56. Add Versus Update

| Operation | Existing quantity | Supplied quantity | Result |
|---|---:|---:|---:|
| Add to cart | 2 kg | 3 kg | 5 kg |
| Update cart item | 2 kg | 3 kg | 3 kg |

Both operations validate the resulting quantity, but they have different business meanings.

## 57. Update Quantity Validation

Unlike the add-to-cart implementation, the update controller passes the supplied quantity directly to the validation function.

This means numeric strings, zero and negative values are rejected by the function.

The current update controller does not explicitly round the supplied quantity to two decimal places.

This difference between add and update precision handling should be reviewed during final validation.

---

# PART E — OTHER CART OPERATIONS

## 58. Retrieve Cart

```javascript
const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({
    user: req.user._id,
  }).populate("items.product");

  res.status(200).json(
    new ApiResponse(
      true,
      "Cart fetched successfully",
      cart
    )
  );
});
```

The controller retrieves the authenticated customer's cart and populates product information.

If no cart exists, the returned cart data may be null.

The frontend must handle this condition.

This operation received formatting changes rather than new functional behaviour in the current commit.

## 59. Remove Cart Item

```javascript
const removeCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  const cart = await Cart.findOne({
    user: req.user._id,
  });

  if (!cart) {
    return res.status(404).json(
      new ApiResponse(false, "Cart not found")
    );
  }

  cart.items = cart.items.filter(
    (item) => item.product.toString() !== productId
  );

  await cart.save();

  await cart.populate("items.product");

  res.status(200).json(
    new ApiResponse(
      true,
      "Item removed from cart",
      cart
    )
  );
});
```

The controller removes matching items using the JavaScript `filter()` method.

Removing a product does not require that the product is currently available.

This is important because customers must be able to remove products that are no longer offered for sale.

The underlying removal behaviour remains unchanged in this phase.

## 60. Clear Cart

```javascript
const clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({
    user: req.user._id,
  });

  if (!cart) {
    return res.status(404).json(
      new ApiResponse(false, "Cart not found")
    );
  }

  cart.items = [];

  await cart.save();

  await cart.populate("items.product");

  res.status(200).json(
    new ApiResponse(
      true,
      "Cart cleared successfully",
      cart
    )
  );
});
```

The cart items array is replaced with an empty array.

The cart document itself is retained.

The existing clear-cart behaviour remains unchanged.

## 61. Controller Exports

```javascript
module.exports = {
  addToCart,
  getCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
```

The quantity validation function is an internal helper in this controller.

It is not exported in the reviewed implementation.

## 62. API Response Summary

| Status | Meaning |
|---|---|
| 200 | Cart operation successful |
| 400 | Invalid quantity or unavailable product/category |
| 404 | Required cart, product or cart item not found |

The existing authentication and centralized error-handling mechanisms remain responsible for other errors.

No cart route file was changed in this implementation commit.

---

# PART F — GLOBAL CART CONTEXT

## 63. Cart Context Location

File:

`client/src/context/CartContext.js`

The Cart Context provides shared cart state and cart operations to frontend components.

This avoids maintaining independent copies of cart information in every customer-facing page.

## 64. New Global Error State

```javascript
const [error, setError] = useState("");
```

The error state stores the most recent error message from the reviewed cart mutation operations.

It is exposed through the Cart Context provider.

## 65. Previous Operation Pattern

Previously, cart mutation functions directly called the API and updated cart state.

Example:

```javascript
const updatedCart =
  await updateCartApi(productId, quantity);

setCart(updatedCart);
```

The updated implementation introduces explicit error handling and structured operation results.

## 66. Updated Add-to-Cart Context Function

```javascript
async function addToCart(productId, quantity = 1) {
  setError("");

  try {
    const updatedCart =
      await addToCartApi(productId, quantity);

    setCart(updatedCart);

    return {
      success: true,
    };
  } catch (error) {
    setError(error.message);

    return {
      success: false,
      message: error.message,
    };
  }
}
```

## 67. Clearing Previous Errors

```javascript
setError("");
```

Before starting a new operation, the previous error message is cleared.

This prevents an old error from remaining visible after the customer performs another cart operation.

## 68. Updating Cart State

```javascript
setCart(updatedCart);
```

The frontend cart state is updated using the successful backend response.

The backend remains the source of truth for persisted cart quantities.

## 69. Structured Success Response

```javascript
return {
  success: true,
};
```

The calling component can determine whether the operation succeeded.

This allows it to perform additional actions only after successful completion.

## 70. Structured Failure Response

```javascript
return {
  success: false,
  message: error.message,
};
```

The calling component receives information about the failed operation.

The global error state is also updated.

This prevents the reviewed mutation functions from simply propagating API exceptions to their callers.

## 71. Updated Quantity Context Function

```javascript
async function updateCartItem(productId, quantity) {
  setError("");

  try {
    const updatedCart =
      await updateCartApi(productId, quantity);

    setCart(updatedCart);

    return {
      success: true,
    };
  } catch (error) {
    setError(error.message);

    return {
      success: false,
      message: error.message,
    };
  }
}
```

The cart page uses the returned success flag to determine whether temporary quantity input should be cleared.

## 72. Updated Remove Context Function

```javascript
async function removeFromCart(productId) {
  setError("");

  try {
    const updatedCart =
      await removeFromCartApi(productId);

    setCart(updatedCart);

    return {
      success: true,
    };
  } catch (error) {
    setError(error.message);

    return {
      success: false,
      message: error.message,
    };
  }
}
```

The remove operation now follows the same response contract.

## 73. Updated Clear Context Function

```javascript
async function clearCart() {
  setError("");

  try {
    const updatedCart = await clearCartApi();

    setCart(updatedCart);

    return {
      success: true,
    };
  } catch (error) {
    setError(error.message);

    return {
      success: false,
      message: error.message,
    };
  }
}
```

The clear operation also returns a structured result.

## 74. Context Provider

The context provider exposes the new error state alongside existing cart state and operations.

Relevant provider values:

```javascript
{
  cart,
  loading,
  error,
  loadCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart
}
```

Components using the Cart Context can access these values.

## 75. Benefits of Global Cart Context

- Shared cart information.
- Consistent mutation behaviour.
- Centralized API interaction.
- Shared error handling.
- Reduced duplication across customer-facing components.
- Easier synchronization with backend responses.

The context is not a replacement for backend validation.

---

# PART G — CUSTOMER PRODUCT DETAILS

## 76. Product Details Component

File:

`client/src/components/products/ProductDetails.jsx`

This component allows customers to inspect product information, select a quantity and add the product to their cart.

The quantity selection behaviour was updated to use product-specific configuration.

## 77. Configurable Minimum Quantity

Relevant implementation:

```javascript
const minimumQuantity =
  product.minOrderQuantity ?? 1;
```

The initial selected quantity uses the product's minimum order quantity.

This avoids starting the customer at a fixed quantity that may not satisfy the product's ordering rules.

## 78. Configurable Quantity Step

```javascript
const quantityStep =
  product.quantityStep ?? 0.5;
```

The increment and decrement controls use the configured quantity step instead of a fixed whole-number increment.

## 79. Quantity State

```javascript
const [quantity, setQuantity] =
  useState(minimumQuantity);
```

The selected quantity is maintained using React state.

The quantity is not persisted in the cart until the customer performs the add-to-cart operation.

## 80. Quantity Rounding

```javascript
function roundQuantity(value) {
  return Math.round(value * 100) / 100;
}
```

The component rounds calculated quantities to two decimal places.

This helps maintain readable decimal quantities during increment and decrement operations.

## 81. Increment Behaviour

The increment control increases the selected quantity by the product-specific quantity step.

Equivalent calculation:

```javascript
roundQuantity(quantity + quantityStep)
```

Example:

```text
Current quantity: 1 kg
Quantity step: 0.5 kg
New quantity: 1.5 kg
```

## 82. Decrement Behaviour

The decrement operation uses the configured quantity step and prevents the button-based selection from dropping below the minimum.

Equivalent calculation:

```javascript
Math.max(
  minimumQuantity,
  roundQuantity(quantity - quantityStep)
)
```

The decrement control is disabled when the selected quantity reaches or falls below the minimum.

## 83. Direct Quantity Input

The product details component also allows customers to type the desired quantity directly.

The number input uses the product's minimum and step configuration.

This improves the experience for customers placing large orders.

The typed value is converted into a number before updating the quantity state.

The current direct-input handling requires additional edge-case validation, including empty input and off-step values.

## 84. Displaying Ordering Requirements

The component displays the product's minimum order quantity and quantity increment.

This helps customers understand the permitted ordering quantities before adding the product to their cart.

## 85. Approximate Pieces Calculation

The product configuration may contain:

```javascript
product.approximatePiecesPerKg
```

When a positive approximate piece count is available, the selected quantity can be used to estimate the number of pieces.

Relevant calculation:

```javascript
Math.round(
  product.approximatePiecesPerKg * quantity
)
```

Illustrative example:

```text
Approximate pieces per kg: 40
Selected quantity: 2.5 kg

Estimated pieces = 40 × 2.5
                 = 100
```

The estimate is informational.

Handmade products may vary in size and weight.

The estimate does not guarantee an exact number of pieces.

## 86. Updated Add-to-Cart Handling

Relevant implementation:

```javascript
const result = await addToCart(
  product._id,
  quantity
);

if (!result.success) {
  alert(result.message);
  return;
}
```

The component now checks the structured response returned by Cart Context.

If the operation fails, the backend error message can be displayed to the customer.

The failure branch prevents the remaining success-path logic from executing.

## 87. Dependency on Cart Context

The Product Details component depends on the new Cart Context response contract.

Therefore, it was intentionally included in the Cart Improvements commit rather than the previous Product Configuration commit.

This keeps dependent frontend changes together.

---

# PART H — CUSTOMER CART PAGE

## 88. Cart Page Location

File:

`client/src/app/cart/page.js`

The customer cart page displays selected products and allows customers to update or remove cart items.

The updated implementation supports direct quantity input and configurable quantity controls.

## 89. React State Import

```javascript
import { useEffect, useState } from "react";
```

`useState` was added to maintain temporary quantity input values.

## 90. Temporary Quantity Input State

```javascript
const [quantityInputs, setQuantityInputs] =
  useState({});
```

This object stores temporary input values for individual cart items.

Illustrative example:

```javascript
{
  "productObjectId1": "20",
  "productObjectId2": "2.5"
}
```

Each product has an independent temporary input value.

## 91. Why Temporary Input State Is Required

Customers may type quantities containing multiple digits.

For example, entering 20 may temporarily produce the value 2 before the customer finishes typing.

Immediately sending an API request for every keystroke would create unnecessary requests and potentially validate incomplete input.

Temporary state allows the customer to finish typing before explicitly submitting the new quantity.

## 92. Persisted Quantity Versus Temporary Quantity

| Quantity type | Location | Purpose |
|---|---|---|
| Persisted quantity | Backend cart and Cart Context | Saved cart information |
| Temporary quantity | quantityInputs state | Customer's unsubmitted input |

Typing a quantity does not immediately modify the persisted cart.

The Update button submits the temporary value.

## 93. Controlled Quantity Input

Relevant implementation:

```jsx
<input
  type="number"
  min={item.product.minOrderQuantity ?? 1}
  step={item.product.quantityStep ?? 0.5}
  value={
    quantityInputs[item.product._id] ??
    item.quantity
  }
  onChange={(event) =>
    setQuantityInputs((currentInputs) => ({
      ...currentInputs,
      [item.product._id]: event.target.value,
    }))
  }
/>
```

The input displays the temporary quantity when one exists.

Otherwise, it displays the saved cart quantity.

## 94. Dynamic Object Keys

```javascript
[item.product._id]: event.target.value
```

This syntax uses the product's MongoDB ID as the object property name.

It allows one state object to maintain input values for multiple products.

## 95. Preserving Other Input Values

```javascript
...currentInputs
```

The spread operator copies the existing input state.

Updating one product's quantity input does not overwrite temporary values belonging to other products.

## 96. Functional State Updates

```javascript
setQuantityInputs((currentInputs) => ({
  ...currentInputs,
  [item.product._id]: event.target.value,
}));
```

The functional update receives the previous state.

This is useful when the new state depends on existing state values.

## 97. Displaying the Measurement Unit

The cart displays the product unit alongside the quantity input.

```jsx
<span className="text-sm text-gray-500">
  {item.product.unit}
</span>
```

This helps customers understand the measurement associated with the selected quantity.

## 98. Conditional Update Button

Relevant implementation:

```jsx
{quantityInputs[item.product._id] !== undefined && (
  <button
    type="button"
    onClick={() => handleDirectQuantityUpdate(item)}
  >
    Update
  </button>
)}
```

The Update button is displayed when the customer has entered a temporary quantity value.

This condition checks whether a draft exists, not whether the draft differs from the saved quantity.

## 99. Direct Quantity Update Handler

```javascript
async function handleDirectQuantityUpdate(item) {
  const typedValue =
    quantityInputs[item.product._id];

  if (
    typedValue === undefined ||
    typedValue === ""
  ) {
    return;
  }

  const newQuantity = Number(typedValue);

  const result = await updateCartItem(
    item.product._id,
    newQuantity
  );

  if (result.success) {
    setQuantityInputs((currentInputs) => {
      const updatedInputs = {
        ...currentInputs,
      };

      delete updatedInputs[item.product._id];

      return updatedInputs;
    });
  }
}
```

## 100. Empty Input Handling

```javascript
if (
  typedValue === undefined ||
  typedValue === ""
) {
  return;
}
```

This prevents an empty quantity input from immediately triggering an update request.

Without this check:

```javascript
Number("")
```

Would produce:

```javascript
0
```

The current implementation silently returns for empty input.

A more explicit customer-facing message could be considered during final validation.

## 101. Numeric Conversion

```javascript
const newQuantity = Number(typedValue);
```

HTML input values are generally represented as strings.

The backend quantity validation expects a number.

The frontend therefore converts the typed value before calling the cart update operation.

## 102. Calling the Context Operation

```javascript
const result = await updateCartItem(
  item.product._id,
  newQuantity
);
```

The cart page delegates the API operation to Cart Context.

Cart Context updates the shared cart state after receiving a successful backend response.

## 103. Clearing Temporary Input After Success

```javascript
if (result.success) {
  setQuantityInputs((currentInputs) => {
    const updatedInputs = {
      ...currentInputs,
    };

    delete updatedInputs[item.product._id];

    return updatedInputs;
  });
}
```

The temporary value is removed only when the backend update succeeds.

The quantity input then displays the updated saved quantity from Cart Context.

## 104. Why State Is Copied Before Deletion

```javascript
const updatedInputs = {
  ...currentInputs,
};
```

The existing state object is copied before modifying it.

The property is deleted from the copied object rather than directly mutating the existing React state.

This follows React's immutable state update pattern.

## 105. Failed Quantity Update Behaviour

If the backend rejects the requested quantity:

- Cart Context records the error.
- The existing saved quantity remains unchanged.
- The temporary input remains available for correction.
- The success-only cleanup does not execute.

This allows customers to correct their input without losing the previously saved cart quantity.

## 106. Quantity Rounding Helper

```javascript
function roundQuantity(value) {
  return Math.round(value * 100) / 100;
}
```

The helper is used by the cart's increment and decrement controls.

It rounds calculated quantities to two decimal places.

## 107. Decrement Button

Relevant implementation:

```jsx
<button
  disabled={
    item.quantity <=
    (item.product.minOrderQuantity ?? 1)
  }
  onClick={async () => {
    const minimumQuantity =
      item.product.minOrderQuantity ?? 1;

    const quantityStep =
      item.product.quantityStep ?? 0.5;

    const newQuantity = Math.max(
      minimumQuantity,
      roundQuantity(item.quantity - quantityStep)
    );

    const result = await updateCartItem(
      item.product._id,
      newQuantity
    );

    if (result.success) {
      setQuantityInputs((currentInputs) => {
        const updatedInputs = {
          ...currentInputs,
        };

        delete updatedInputs[item.product._id];

        return updatedInputs;
      });
    }
  }}
>
  -
</button>
```

The decrement operation uses the saved quantity and current product configuration.

The resulting quantity is sent to the backend for validation.

## 108. Minimum Quantity Protection

```javascript
Math.max(
  minimumQuantity,
  roundQuantity(item.quantity - quantityStep)
)
```

This prevents the button-based decrement calculation from producing a quantity below the configured minimum.

The backend still independently validates the result.

## 109. Disabled Decrement Control

```javascript
disabled={
  item.quantity <=
  (item.product.minOrderQuantity ?? 1)
}
```

The decrement control is disabled when the saved quantity reaches or falls below the minimum.

This provides a better user experience and prevents unnecessary decrement requests.

## 110. Increment Button

Relevant implementation:

```jsx
<button
  onClick={async () => {
    const quantityStep =
      item.product.quantityStep ?? 0.5;

    const newQuantity = roundQuantity(
      item.quantity + quantityStep
    );

    const result = await updateCartItem(
      item.product._id,
      newQuantity
    );

    if (result.success) {
      setQuantityInputs((currentInputs) => {
        const updatedInputs = {
          ...currentInputs,
        };

        delete updatedInputs[item.product._id];

        return updatedInputs;
      });
    }
  }}
>
  +
</button>
```

The increment operation adds the configured quantity step to the saved quantity.

## 111. Interaction Between Direct Input and Buttons

The increment and decrement buttons use the saved cart quantity, not the temporary typed quantity.

After a successful button-based update, the temporary quantity input is cleared.

This keeps the displayed quantity synchronized with the successful backend response.

The intended behaviour when a customer has an unsaved draft and clicks a quantity button should be included in usability testing.

## 112. Global Error Integration

The cart page retrieves the error state from Cart Context.

```javascript
const {
  cart,
  loading: cartLoading,
  error,
  updateCartItem,
  removeFromCart,
} = useCart();
```

The error can therefore be displayed without duplicating API error handling inside the page.

## 113. Error Message Display

```jsx
{error && (
  <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-red-700">
    <p className="font-medium">
      ⚠️ {error}
    </p>
  </div>
)}
```

The error container is displayed only when an error message exists.

## 114. Example Customer Error Messages

```text
Quantity must be a valid positive number
```

```text
Minimum order quantity for Boondi Laddu is 1 kg
```

```text
Quantity for Boondi Laddu must increase in steps of 0.5 kg
```

```text
Boondi Laddu is currently unavailable
```

These messages explain why the requested operation was rejected.

## 115. Direct Quantity Update Flow

```text
Customer types desired quantity
        |
        v
Store value in temporary input state
        |
        v
Customer clicks Update
        |
        v
Check for empty input
        |
        v
Convert input to Number
        |
        v
Call Cart Context
        |
        v
Call backend cart update API
        |
        v
Validate current product and category
        |
        v
Validate requested quantity
        |
        +------------------------+
        |                        |
      Valid                    Invalid
        |                        |
        v                        v
Save updated cart          Return error
        |                        |
        v                        v
Update Cart Context        Display error
        |                        |
        v                        v
Clear temporary input      Retain temporary input
```

---

# PART I — SYSTEM ARCHITECTURE

## 116. Overall Cart Architecture

```text
Product Details Page
        |
        |
Customer Cart Page
        |
        v
React Cart Context
        |
        v
Frontend Cart API Utilities
        |
        v
Express Cart Routes
        |
        v
Authentication Middleware
        |
        v
Cart Controller
        |
        +------------------------+
        |                        |
        v                        v
Product and Category          Cart Model
Validation                       |
        |                        |
        +------------------------+
                    |
                    v
                 MongoDB
```

The existing API utilities and routes connect the frontend context with the backend controller.

They were not modified in this commit.

## 117. Configuration and Enforcement Architecture

```text
Administrator configures product
                |
                v
Product configuration stored in MongoDB
                |
                v
Customer selects product quantity
                |
                v
Frontend uses product configuration
                |
                v
Backend retrieves current configuration
                |
                v
Backend validates requested quantity
                |
                v
Validated cart quantity is saved
```

The frontend uses product configuration for usability.

The backend uses current product configuration for trusted validation.

## 118. Separation of Responsibilities

### Product Model

Stores product-specific ordering rules.

### Cart Model

Stores customer-specific cart items and quantities.

### Cart Controller

Validates requests and performs cart database operations.

### Cart Context

Manages shared frontend cart state and API operation results.

### Product Details Component

Allows customers to select quantities and add products.

### Cart Page

Allows customers to inspect and modify saved cart quantities.

## 119. Backend as Source of Truth

Frontend controls can be bypassed using direct API requests.

A customer could attempt to submit quantities that are:

- Below the minimum.
- Outside the configured quantity increments.
- Negative.
- Associated with unavailable products.

Therefore, the backend independently validates purchasing rules.

The current implementation improves backend enforcement but still has identified add-to-cart input-validation gaps.

## 120. Frontend Validation Versus Backend Validation

| Frontend | Backend |
|---|---|
| Displays minimum quantity | Enforces minimum quantity |
| Displays quantity step | Validates quantity step |
| Disables decrement at minimum | Rejects invalid quantities |
| Converts typed input | Validates numeric values |
| Displays error messages | Determines operation validity |
| Maintains temporary input | Persists validated cart data |

Both layers have complementary responsibilities.

## 121. Cart Data Versus Order Data

The cart stores references to products and selected quantities.

Product information may change while an item remains in the cart.

An order requires additional validation and snapshots of relevant purchase information.

Checkout-level price calculation, product validation and order creation are covered in the Checkout and Delivery Validation phase.

---

# PART J — DESIGN DECISIONS

## 122. Why Configurable Quantities Were Introduced

Different homemade food products have different ordering requirements.

Database-driven configuration allows the business owner to manage these requirements without modifying application source code.

## 123. Why Fractional Quantities Are Supported

Some customers may require quantities smaller than one kilogram or quantities containing fractional values.

Supporting fractional quantities provides flexibility while preserving product-specific minimum requirements.

## 124. Why Direct Quantity Input Was Introduced

For bulk orders, repeated increment button clicks are inefficient.

For example, increasing from 1 kg to 20 kg using a 0.5 kg step requires 38 increment operations.

Direct quantity input allows the customer to enter 20 kg immediately and submit one update request.

## 125. Why the Backend Retrieves Current Product Data

The product's availability, minimum quantity and quantity step may change after the customer loads a page.

Using current database information prevents the backend from relying entirely on potentially outdated frontend values.

## 126. Why Unavailable Products Are Not Automatically Removed

The reviewed get-cart operation does not automatically remove unavailable products.

This preserves the customer's cart contents until the customer removes the item or another explicit business rule handles it.

The desired customer-facing behaviour for unavailable items must be finalized.

## 127. Why Cart Context Returns Structured Results

Different components need to perform different actions after a successful or failed cart operation.

A structured result allows callers to make those decisions without relying only on exception handling.

## 128. Why Temporary Input Is Cleared Only After Success

Clearing temporary input before backend confirmation could discard a customer's input even when the update fails.

Waiting for success keeps the interface consistent with the backend response and allows correction after validation failures.

## 129. Why Floating-Point Tolerance Is Used

Decimal arithmetic can produce small representation errors.

A tolerance prevents insignificant floating-point differences from incorrectly rejecting otherwise valid quantities.

## 130. Why Product Details and Cart Context Were Committed Together

The updated Product Details component expects a result object from `addToCart()`.

The previous Cart Context implementation did not return this structured result.

Including both changes in the same implementation commit keeps the dependent code together.

---

# PART K — TESTING AND VERIFICATION

## 131. Quantity Validation Test Cases

The following table describes expected results when calling the quantity validation helper directly.

Assumed configuration:

```text
Minimum quantity: 1 kg
Quantity step: 0.5 kg
```

| Quantity | Expected result |
|---|---|
| 1 | Accepted |
| 1.5 | Accepted |
| 2 | Accepted |
| 20 | Accepted |
| 0.5 | Rejected |
| 1.25 | Rejected |
| 0 | Rejected |
| -1 | Rejected |
| "1.5" | Rejected |
| NaN | Rejected |
| Infinity | Rejected |

These expected helper results should not be interpreted as proof that the add-to-cart endpoint rejects every invalid raw input.

## 132. Fractional Minimum Quantity Testing

Illustrative configuration:

```text
Minimum quantity: 0.25 kg
Quantity step: 0.25 kg
```

| Quantity | Expected result |
|---|---|
| 0.25 | Accepted |
| 0.5 | Accepted |
| 0.75 | Accepted |
| 1.25 | Accepted |
| 0.1 | Rejected |
| 0.3 | Rejected |

## 133. Add-to-Cart Testing

Verify:

- Adding an available product with a valid quantity.
- Creating a cart for a new customer.
- Adding a product to an existing cart.
- Accumulating quantities for an existing product.
- Rejecting unavailable products.
- Rejecting products belonging to inactive categories.
- Rejecting final quantities below the minimum.
- Rejecting final quantities outside configured increments.
- Handling nonexistent product IDs.
- Handling malformed product IDs.

## 134. Update Cart Testing

Verify:

- Increasing the quantity.
- Decreasing the quantity.
- Updating to the minimum quantity.
- Updating to a fractional quantity.
- Updating to a large quantity.
- Rejecting zero.
- Rejecting negative quantities.
- Rejecting numeric strings through direct API requests.
- Rejecting invalid quantity increments.
- Rejecting unavailable products.
- Rejecting products belonging to inactive categories.

## 135. Product Details Testing

Verify:

- Initial quantity matches the product minimum.
- Increment follows the configured quantity step.
- Decrement follows the configured quantity step.
- Decrement is disabled at the minimum.
- Direct quantity input is available.
- Fractional quantities are displayed correctly.
- Approximate pieces are calculated correctly.
- Failed add-to-cart operations display an error.
- Successful operations update the cart.

## 136. Cart Page Testing

Verify:

- Existing saved quantities are displayed.
- Each cart item maintains independent temporary input.
- The Update button appears when a temporary input exists.
- Typing a quantity does not immediately update the database.
- Successful updates clear temporary input.
- Failed updates preserve temporary input.
- Saved quantities remain unchanged after rejected updates.
- Increment and decrement controls follow product configuration.
- Backend error messages are displayed.

## 137. Product Availability Testing

Suggested scenario:

1. Add an available product to the cart.
2. Mark the product as unavailable through the admin interface.
3. Attempt to increase its quantity.
4. Verify that the backend rejects the update.
5. Verify that the customer can remove the unavailable product.
6. Reactivate the product.
7. Verify that valid cart operations are permitted again.

## 138. Category Activation Testing

Suggested scenario:

1. Add a product belonging to an active category.
2. Deactivate its category.
3. Attempt to add the product again.
4. Attempt to update its existing cart quantity.
5. Verify that both operations are rejected.
6. Verify that the existing item can be removed.
7. Reactivate the category.
8. Verify that eligible cart operations are permitted again.

## 139. Cart Persistence Testing

Verify:

- Cart information persists after page refresh.
- Successful quantity updates are stored in MongoDB.
- Failed updates do not overwrite saved quantities.
- Cart information is associated with the correct authenticated customer.
- Different customers have independent carts.

## 140. Previously Verified Behaviour

During earlier implementation testing, customer cart quantities were successfully used to place orders containing:

- 20 kg of Boondi Laddu.
- 10 kg of Boondi Laddu.
- A mixed order containing 20 kg of Boondi Laddu and 2 kg of Kaju Katli.

These successful order scenarios provide evidence that large customer quantities could pass through the cart and checkout flow.

The order classification and administrative large-order indicators are documented separately.

The complete test matrix in this document is a regression checklist.

Not every test case has been independently executed during the current Git commit review.

---

# PART L — KNOWN ISSUES AND FINAL VALIDATION

## 141. Raw Add-to-Cart Quantity Validation

The current add-to-cart controller calculates and rounds the accumulated quantity before passing it to the quantity validation helper.

```javascript
const finalQuantity = existingItem
  ? existingItem.quantity + quantity
  : quantity;

const roundedFinalQuantity =
  Math.round(finalQuantity * 100) / 100;
```

This means the original requested quantity is not independently validated before arithmetic.

Recommended improvement:

Validate the raw requested quantity as a finite positive number before calculating the final quantity.

## 142. Negative Quantity Addition

Illustrative scenario:

```text
Existing quantity: 5 kg
Requested addition: -1 kg
Final quantity: 4 kg
```

If 4 kg satisfies the product's minimum and quantity step, the current final quantity validation could accept it.

This would allow the add-to-cart operation to behave like a quantity reduction.

The issue is visible from source-code review and should be reproduced through a direct API test.

Negative additions should be explicitly rejected.

## 143. Numeric String Conversion

The current add-to-cart implementation performs arithmetic before validating the resulting quantity.

For example:

```javascript
Math.round("2" * 100) / 100
```

Produces the numeric value:

```javascript
2
```

An existing numeric quantity combined with a string may also cause string concatenation.

For example:

```javascript
2 + "3"
```

Produces:

```javascript
"23"
```

Subsequent multiplication may convert that string into the number 23.

This demonstrates why raw input type validation must occur before arithmetic.

## 144. Rounding Before Validation

Illustrative scenario:

```text
Requested quantity: 1.001 kg
Rounded quantity: 1 kg
```

The rounded value may satisfy the configured ordering rules even though the original input did not.

The intended quantity precision should be defined and enforced before silently changing customer input.

## 145. Accumulated Quantity Alignment

Consider:

```text
Minimum quantity: 0.75 kg
Quantity step: 0.5 kg
```

The following individual selections are valid:

```text
0.75 kg
0.75 kg
```

However, adding them produces:

```text
1.5 kg
```

This does not follow the configured sequence:

```text
0.75, 1.25, 1.75, 2.25 ...
```

The current controller validates the accumulated quantity and would reject this result.

The business must determine whether:

- Minimum quantities must align with quantity increments.
- Additional quantities should follow a different increment rule.
- Customers should use direct quantity replacement instead.

This decision should be finalized before production use.

## 146. Consistent Quantity Precision

The frontend and add-to-cart controller round calculated quantities to two decimal places.

The update controller validates the supplied quantity without explicitly applying the same rounding.

Product configuration currently allows numeric values above its minimum constraints without enforcing a common decimal precision.

These rules should be aligned across:

- Product configuration.
- Product details quantity selection.
- Cart quantity controls.
- Add-to-cart validation.
- Cart update validation.
- Checkout validation.

## 147. Product Details Empty Input

The product details direct-input handling converts the typed value into a number.

An empty string can become zero through `Number("")`.

The cart page handles empty input differently by maintaining temporary strings.

A consistent input-handling strategy should be considered.

## 148. Product Details Invalid Direct Input

Direct quantity entry may temporarily contain a value below the minimum or outside the configured quantity increments.

The input attributes provide browser-level guidance, but they do not replace backend validation.

The frontend should be tested to ensure invalid input produces a clear and consistent customer experience.

## 149. Unsaved Cart Quantity Before Checkout

A customer may type a new quantity without clicking Update.

In that situation, the temporary quantity may differ from the persisted cart quantity.

The checkout flow should use persisted cart data.

The interface should also make it clear when an entered quantity has not been saved.

Possible improvements:

- Disable checkout while unsaved quantity inputs exist.
- Display an unsaved changes message.
- Require customers to apply or discard temporary changes.

The final behaviour requires a business and usability decision.

## 150. Concurrent Cart Updates

The increment and decrement controls do not introduce a new per-item pending state in this commit.

Rapid repeated clicks may initiate overlapping requests based on the same saved quantity.

Concurrent requests may also produce stale frontend responses or lost updates.

Potential improvements include:

- Disable controls during pending operations.
- Serialize updates.
- Use atomic database updates where appropriate.
- Implement request ordering or conflict handling.

Actual concurrency behaviour must be tested.

## 151. Deleted Product References

The cart retrieval operation populates referenced product information.

If a referenced Product document no longer exists, the populated value may be null.

The reviewed cart page accesses fields such as:

```javascript
item.product._id
item.product.minOrderQuantity
item.product.quantityStep
```

Safe handling of missing product references should be verified.

Customers must have a way to remove invalid cart items without causing a rendering error.

## 152. Changed Product Configuration

A product's minimum quantity or quantity step may change after the customer adds it to the cart.

The existing quantity may no longer satisfy the updated configuration.

The application should provide a clear recovery path.

Possible approaches:

- Display a quantity configuration warning.
- Allow direct correction to a valid quantity.
- Prevent checkout until the issue is resolved.

## 153. Cart Expiration Enforcement

The existing `expiresAt` field stores an expiration date.

The reviewed schema does not explicitly declare a TTL index.

Final validation should verify:

- Whether a TTL index already exists in MongoDB.
- Whether expired carts are rejected or removed.
- Whether expiration is based on creation or last activity.
- Whether cart modifications renew the expiration date.
- Whether expired cart data can still be used before automatic cleanup.

The seven-day expiration requirement is not considered fully verified by this implementation commit.

## 154. Minor Tailwind CSS Issue

Current class:

```text
font-semiboldoutline-none
```

Recommended correction:

```text
font-semibold outline-none
```

The missing space combines two intended Tailwind utility classes.

This is recorded for final frontend cleanup.

## 155. Minor JSX Formatting Issue

Current formatting:

```javascript
!== undefined &&(
```

Recommended formatting:

```javascript
!== undefined && (
```

This is a readability improvement rather than a functional change.

## 156. Repeated Temporary Input Cleanup

The following cleanup logic appears in multiple cart quantity handlers:

```javascript
setQuantityInputs((currentInputs) => {
  const updatedInputs = {
    ...currentInputs,
  };

  delete updatedInputs[item.product._id];

  return updatedInputs;
});
```

A future refactoring could introduce a reusable helper that accepts the product ID.

This would reduce duplication without changing behaviour.

## 157. Cart Context Caller Compatibility

The cart mutation functions now return success or failure objects instead of relying only on exceptions.

Existing callers should be reviewed to ensure that they correctly handle unsuccessful results.

This is especially important for any operation that performs navigation or additional actions after a cart mutation.

## 158. Shared Validation Across Controllers

The quantity validation helper is currently internal to the cart controller.

Checkout also requires current product quantity validation.

A future improvement could move the common quantity rules into a shared utility module.

This would reduce the risk of cart and checkout validation becoming inconsistent.

## 159. Cart Creation Before Quantity Validation

The add-to-cart controller creates a new cart before validating the final quantity.

An invalid first request may therefore create an empty cart.

This is not necessarily harmful, but validation before resource creation could avoid unnecessary database writes.

## 160. Final Validation Status

The issues documented in this section are a combination of source-code observations, potential edge cases and proposed improvements.

They have not all been reproduced through runtime testing.

They are intentionally deferred to the final validation and cleanup phase.

The current commit preserves the existing reviewed implementation.

---

# PART M — INTERVIEW PREPARATION

## 161. Project Explanation

In Homemade by Amma, customers primarily place bulk orders for homemade food products.

Different products have different minimum quantities and ordering increments, so I implemented configurable cart quantity validation.

I updated the Cart schema to support fractional quantities and introduced a reusable backend validation function that checks numeric validity, minimum order quantity and product-specific quantity increments.

I also added product availability and category activation checks to prevent customers from purchasing products that are no longer offered for sale.

On the frontend, I improved the React Cart Context to provide centralized error handling and structured operation results.

Customers can now increase or decrease quantities according to product configuration or directly enter large quantities.

The backend validates the requested quantity before saving it, and the frontend synchronizes its cart state using the successful API response.

## 162. What Problem Does This Feature Solve?

The previous cart behaviour was less flexible because quantities were based on fixed whole-number increments.

This was unsuitable for products requiring fractional quantities and customers placing large bulk orders.

The improved implementation supports product-specific ordering requirements and direct quantity entry.

## 163. How Did You Implement Fractional Quantities?

I changed the Cart schema minimum quantity from 1 to 0.25.

I also introduced product-specific minimum quantity and quantity step validation in the backend.

The frontend quantity controls use the same product configuration.

## 164. Why Did You Validate Quantities on the Backend?

Frontend validation can be bypassed using direct API requests.

The backend must independently verify the requested quantity against current product configuration before saving it.

## 165. How Did You Validate Quantity Increments?

I calculate the difference between the requested quantity and the minimum quantity.

Then I divide that difference by the configured quantity step.

The resulting number should be an integer, allowing for a small floating-point tolerance.

## 166. Why Did You Use Floating-Point Tolerance?

JavaScript decimal calculations can contain small representation errors.

Instead of requiring exact equality with an integer, I compare the difference against a small tolerance.

This avoids rejecting otherwise valid quantities due to insignificant floating-point errors.

## 167. Why Did You Use populate()?

Cart items store Product document references.

I use Mongoose `populate()` to retrieve the associated product information.

When validating product availability, I also populate the product's category to inspect its activation status.

## 168. How Do You Handle an Existing Product in the Cart?

The controller searches the customer's cart items using the product ID.

If the product already exists, it calculates the accumulated quantity and validates it before updating the item.

Otherwise, it creates a new cart item.

## 169. What Is the Difference Between Add and Update?

Add-to-cart accumulates the requested quantity with the existing quantity.

Update-cart-item replaces the existing quantity with the requested quantity.

Both operations validate the resulting quantity against current product configuration.

## 170. Why Did You Introduce Cart Context?

Multiple frontend components need access to the same cart information.

Cart Context centralizes cart state, API operations and error handling.

This reduces duplicated state management across product details and cart pages.

## 171. Why Did You Return a Success Object?

The calling component needs to know whether a backend operation succeeded.

For example, the cart page should clear a temporary quantity input only after a successful update.

Returning a structured result makes this decision explicit.

## 172. How Do You Handle Failed Cart Updates?

Cart Context catches API errors and stores the error message.

The cart page displays that message.

The previously saved cart quantity remains unchanged, and the temporary input is retained for correction.

## 173. Why Did You Use Temporary Input State?

Customers should be able to finish typing a quantity before sending an API request.

Temporary state avoids unnecessary requests for every keystroke.

It also separates unsubmitted input from persisted cart information.

## 174. How Do You Handle Product Unavailability?

Before adding or updating a cart item, the backend retrieves the current product and category information.

It rejects the operation when the product is unavailable or the category is inactive.

Customers can still remove unavailable items through the existing removal operation.

## 175. What Challenges Did You Face?

Important implementation challenges included:

- Supporting decimal quantities.
- Enforcing product-specific increments.
- Handling floating-point arithmetic.
- Synchronizing frontend cart state with backend responses.
- Displaying backend validation errors.
- Supporting large quantity input without repeated button clicks.
- Keeping customer purchasing rules consistent with admin product configuration.

## 176. What Would You Improve?

I would strengthen raw add-to-cart input validation, align quantity precision across the application and improve concurrent request handling.

I would also verify the cart expiration mechanism, handle missing product references and ensure that unsaved quantity inputs cannot create checkout confusion.

A shared validation utility could improve consistency between cart and checkout controllers.

## 177. Time Complexity Considerations

Let n represent the number of items in the customer's cart.

| Operation | Application-side complexity |
|---|---|
| Quantity validation | O(1) |
| Finding an existing cart item | O(n) |
| Finding an item for update | O(n) |
| Filtering items during removal | O(n) |
| Calculating one approximate piece count | O(1) |

These complexities describe the relevant in-memory operations.

They do not include MongoDB query execution, network latency, document serialization or population costs.

## 178. Space Complexity Considerations

The quantity validation helper uses a fixed number of local variables.

Its auxiliary space complexity is O(1).

Searching for an existing cart item using `find()` does not create another cart items array.

Removing items using `filter()` creates a new array, which may require O(n) auxiliary space.

Frontend temporary quantity input state can grow with the number of cart items being edited.

## 179. Quick Interview Revision Summary

Remember the following concepts:

- Configurable product minimum quantity.
- Configurable quantity step.
- Fractional quantity support.
- Validation relative to the minimum.
- Floating-point tolerance.
- Product and category availability checks.
- Add versus update semantics.
- React Cart Context.
- Structured success and failure responses.
- Temporary versus persisted quantity.
- Backend as source of truth.
- Cart expiration verification.
- Raw input validation improvements.

---

# PART N — IMPLEMENTATION SUMMARY

## 180. Files Changed

### Backend

```text
server/src/models/Cart.js
server/src/controllers/cartController.js
```

### Frontend

```text
client/src/context/CartContext.js
client/src/app/cart/page.js
client/src/components/products/ProductDetails.jsx
```

Total implementation files: 5.

## 181. Implementation Commit

Commit ID:

```text
2420349
```

Commit message:

```text
feat: implement configurable cart quantities and validation
```

Commit statistics:

```text
5 files changed
471 insertions
232 deletions
```

The diff contains functional improvements and formatting changes.

## 182. Completed Implementation Scope

- Fractional cart quantities.
- Product-specific minimum quantity validation.
- Product-specific quantity step validation.
- Floating-point tolerance.
- Product availability checks.
- Category activation checks.
- Final accumulated quantity validation.
- Improved Cart Context mutation handling.
- Global cart error state.
- Configurable product quantity selection.
- Approximate piece calculations.
- Direct cart quantity input.
- Configurable increment and decrement controls.
- Success-based temporary input cleanup.

## 183. Remaining Work

- Strengthen raw add-to-cart input validation.
- Align quantity precision.
- Verify accumulated quantity rules.
- Verify cart expiration enforcement.
- Test concurrent cart updates.
- Handle missing product references.
- Verify unsaved quantity behaviour before checkout.
- Review all Cart Context callers.
- Complete regression testing.
- Perform final frontend cleanup.

## 184. Relationship With Subsequent Phases

The Cart Improvements phase provides validated customer cart information for the subsequent checkout process.

The Checkout and Delivery Validation phase is responsible for independently validating order eligibility, calculating order totals and validating delivery information.

The Large Order Handling phase uses configured product thresholds to classify order items that require additional business coordination.

Payment integration and verification are handled separately.

## 185. Phase Completion Status

Core Cart Improvements implementation completed and committed.

The implementation provides configurable customer quantities, improved backend validation and a more flexible bulk-ordering experience.

Known validation gaps and edge cases remain documented for final validation.

The feature is not yet considered fully production-ready until those improvements and regression tests are completed.