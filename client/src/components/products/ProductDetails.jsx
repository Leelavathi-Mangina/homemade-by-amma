"use client";

import Link from "next/link";
import { useState } from "react";

import Button from "../ui/Button";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

export default function ProductDetails({ product }) {
  const { user } = useAuth();

  const { addToCart } = useCart();

  const [adding, setAdding] = useState(false);

  async function handleAddToCart() {
    if (!user) {
      alert("Please login to add products to cart.");
      return;
    }

    try {
      setAdding(true);

      const result = await addToCart(product._id, quantity);

      if (!result.success) {
        alert(result.message);
        return;
      }

      alert(`${quantity} ${product.unit} of ${product.name} added to cart.`);
    } catch (error) {
      alert(error.message);
    } finally {
      setAdding(false);
    }
  }

  const minimumQuantity = product.minOrderQuantity ?? 1;
  const quantityStep = product.quantityStep ?? 0.5;

  function roundQuantity(value) {
    return Math.round(value * 100) / 100;
  }

  const [quantity, setQuantity] = useState(minimumQuantity);
  return (
    <section className="py-20">
      <div className="mx-auto max-w-7xl px-6">
        {/* Back Navigation */}
        <Link
          href="/products"
          className="mb-8 inline-block font-medium text-amber-700 hover:text-amber-900"
        >
          ← Back to Products
        </Link>

        <div className="grid gap-12 md:grid-cols-2">
          {/* Product Image */}
          <div className="flex h-96 items-center justify-center rounded-3xl bg-gradient-to-br from-orange-50 to-amber-100 text-9xl">
            {product.images?.[0]?.url ? (
              <img
                src={product.images[0].url}
                alt={product.name}
                className="h-full w-full rounded-3xl object-cover"
              />
            ) : (
              <span>🍬</span>
            )}
          </div>

          {/* Product Information */}
          <div>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold uppercase tracking-wide text-amber-700">
              {product.category?.name}
            </span>

            <h1 className="mt-6 text-4xl font-bold text-gray-900">
              {product.name}
            </h1>

            <p className="mt-5 text-3xl font-bold text-amber-700">
              ₹{product.price} / {product.unit}
            </p>

            <p className="mt-5 text-lg text-gray-600">
              {product.shortDescription}
            </p>

            <p className="mt-6 leading-8 text-gray-600">
              {product.description}
            </p>

            {/* Made To Order */}
            {product.madeToOrder && (
              <div className="mt-6 inline-flex rounded-full bg-green-100 px-4 py-2 font-medium text-green-700">
                ✓ Prepared Fresh After Order
              </div>
            )}

            {/* Ingredients */}
            <div className="mt-10">
              <h2 className="text-xl font-bold text-gray-900">Ingredients</h2>

              <ul className="mt-4 list-disc space-y-2 pl-5 text-gray-600">
                {product.ingredients.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            {/* Shelf Life */}
            <div className="mt-8">
              <h2 className="text-xl font-bold text-gray-900">Shelf Life</h2>

              <p className="mt-2 text-gray-600">{product.shelfLife}</p>
            </div>

            {/* Quantity */}
            <div className="mt-10">
              <h2 className="mb-4 text-xl font-bold text-gray-900">Quantity</h2>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((currentQuantity) =>
                      Math.max(
                        minimumQuantity,
                        roundQuantity(currentQuantity - quantityStep),
                      ),
                    )
                  }
                  disabled={quantity <= minimumQuantity}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-300 text-xl font-bold hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  −
                </button>

                <div className="flex items-center rounded-xl border border-gray-300 bg-white px-3">
                  <input
                    type="number"
                    min={minimumQuantity}
                    step={quantityStep}
                    value={quantity}
                    onChange={(event) => {
                      const value = Number(event.target.value);

                      if (!Number.isNaN(value)) {
                        setQuantity(value);
                      }
                    }}
                    className="w-20 py-2 text-center text-lg font-bold outline-none"
                  />

                  <span className="text-sm font-semibold text-gray-500">
                    {product.unit}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setQuantity((currentQuantity) =>
                      roundQuantity(currentQuantity + quantityStep),
                    )
                  }
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-300 text-xl font-bold hover:bg-gray-100"
                >
                  +
                </button>
              </div>

              <div className="mt-3 space-y-1 text-sm text-gray-500">
                <p>
                  Minimum order: {minimumQuantity} {product.unit}
                </p>

                <p>
                  Quantity increments: {quantityStep} {product.unit}
                </p>

                {product.approximatePiecesPerKg && (
                  <p>Approx. {product.approximatePiecesPerKg} pieces per kg</p>
                )}
              </div>

              {product.approximatePiecesPerKg && quantity > 0 && (
                <p className="mt-3 font-medium text-amber-700">
                  Approx.{" "}
                  {Math.round(product.approximatePiecesPerKg * quantity)} pieces
                  for {quantity} {product.unit}
                </p>
              )}
            </div>

            {/* Add To Cart */}
            <div className="mt-10">
              <Button
                className="bg-amber-800 hover:bg-amber-900"
                disabled={adding}
                onClick={handleAddToCart}
              >
                {adding ? "Adding..." : "Add to Cart"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
