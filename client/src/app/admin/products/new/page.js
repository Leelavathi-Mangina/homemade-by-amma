"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../../../context/AuthContext";
import { getAdminCategories } from "../../../../lib/api/categories";
import { createProduct } from "../../../../lib/api/products";

const inputClass =
  "mt-2 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 focus:border-amber-700 focus:outline-none";

function Field({ label, ...props }) {
  return (
    <label className="block font-medium text-gray-800">
      {label}
      <input className={inputClass} {...props} />
    </label>
  );
}

export default function AddProductPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [categories, setCategories] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (user.role !== "admin") {
      router.replace("/");
      return;
    }

    let cancelled = false;

    getAdminCategories()
      .then((data) => {
        if (!cancelled) {
          setCategories(data.filter((category) => category.isActive));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Unable to load categories");
          setCategories([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [loading, user, router]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    const fields = new FormData(event.currentTarget);

    const text = (key) => String(fields.get(key) || "").trim();
    const number = (key) => Number(fields.get(key));

    const payload = {
      productId: text("productId"),
      name: text("name"),
      slug: text("slug").toLowerCase(),
      category: text("category"),
      shortDescription: text("shortDescription"),
      description: text("description"),
      ingredients: text("ingredients")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      shelfLife: text("shelfLife"),
      price: number("price"),
      unit: "kg",
      minOrderQuantity: number("minOrderQuantity"),
      quantityStep: number("quantityStep"),
      estimatedDeliveryDays: number("estimatedDeliveryDays"),
      largeOrderThreshold: number("largeOrderThreshold"),
      madeToOrder: fields.has("madeToOrder"),
      customizable: fields.has("customizable"),
      featured: fields.has("featured"),
      isAvailable: false,
    };

    if (text("approximatePiecesPerKg")) {
      payload.approximatePiecesPerKg =
        number("approximatePiecesPerKg");
    }

    try {
      setSaving(true);
      setError("");

      const product = await createProduct(payload);

      router.replace(
        `/admin/products/${encodeURIComponent(product.productId)}`
      );
    } catch (err) {
      setError(err.message || "Unable to create product");
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="p-8">Loading...</p>;
  }

  if (!user || user.role !== "admin") return null;

  return (
    <section className="min-h-screen bg-gray-50 px-6 py-12">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-4xl font-bold text-gray-900">
          Add Product
        </h1>

        <p className="mt-3 text-gray-600">
          Create a product, then upload its photographs.
          It remains unavailable until you enable it.
        </p>

        {error && (
          <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-red-700">
            {error}
          </p>
        )}

        {categories === null ? (
          <p className="mt-8">Loading categories...</p>
        ) : categories.length === 0 ? (
          <div className="mt-8 rounded-xl bg-white p-6 shadow">
            <p>No active categories available.</p>
            <button
              type="button"
              onClick={() => router.push("/admin/categories")}
              className="mt-4 rounded-xl bg-amber-800 px-5 py-3 text-white"
            >
              Manage Categories
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            <fieldset
              disabled={saving}
              className="space-y-6 rounded-2xl bg-white p-6 shadow"
            >
              <h2 className="text-2xl font-bold">
                Basic Information
              </h2>

              <div className="grid gap-5 md:grid-cols-2">
                <Field
                  label="Product ID"
                  name="productId"
                  placeholder="001"
                  pattern="[0-9]+"
                  required
                />

                <Field
                  label="Product Name"
                  name="name"
                  required
                />

                <Field
                  label="Slug"
                  name="slug"
                  placeholder="sunnundalu"
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  required
                />

                <label className="block font-medium">
                  Category
                  <select
                    name="category"
                    className={inputClass}
                    defaultValue=""
                    required
                  >
                    <option value="" disabled>
                      Select a category
                    </option>

                    {categories.map((category) => (
                      <option
                        key={category._id}
                        value={category._id}
                      >
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <Field
                label="Short Description"
                name="shortDescription"
                required
              />

              <label className="block font-medium">
                Description
                <textarea
                  name="description"
                  rows={5}
                  className={inputClass}
                  required
                />
              </label>

              <Field
                label="Ingredients (comma-separated)"
                name="ingredients"
              />

              <Field
                label="Shelf Life"
                name="shelfLife"
                placeholder="Enter confirmed shelf life"
                required
              />
            </fieldset>

            <fieldset
              disabled={saving}
              className="space-y-6 rounded-2xl bg-white p-6 shadow"
            >
              <h2 className="text-2xl font-bold">
                Pricing and Order Configuration
              </h2>

              <div className="grid gap-5 md:grid-cols-2">
                <Field
                  label="Price (INR per kg)"
                  name="price"
                  type="number"
                  min="1"
                  step="0.01"
                  required
                />

                <Field
                  label="Unit"
                  name="unit"
                  defaultValue="kg"
                  readOnly
                />

                <Field
                  label="Minimum Order Quantity"
                  name="minOrderQuantity"
                  type="number"
                  min="0.25"
                  step="0.25"
                  defaultValue="1"
                  required
                />

                <Field
                  label="Quantity Step"
                  name="quantityStep"
                  type="number"
                  min="0.25"
                  step="0.25"
                  defaultValue="0.5"
                  required
                />

                <Field
                  label="Estimated Delivery Days"
                  name="estimatedDeliveryDays"
                  type="number"
                  min="1"
                  step="1"
                  defaultValue="3"
                  required
                />

                <Field
                  label="Large Order Threshold (kg)"
                  name="largeOrderThreshold"
                  type="number"
                  min="0.25"
                  step="0.25"
                  defaultValue="20"
                  required
                />

                <Field
                  label="Approximate Pieces per Kg (optional)"
                  name="approximatePiecesPerKg"
                  type="number"
                  min="1"
                  step="1"
                />
              </div>
            </fieldset>

            <fieldset
              disabled={saving}
              className="space-y-4 rounded-2xl bg-white p-6 shadow"
            >
              <h2 className="text-2xl font-bold">
                Product Options
              </h2>

              <label className="flex items-center gap-3">
                <input type="checkbox" name="madeToOrder" defaultChecked />
                Made to Order
              </label>

              <label className="flex items-center gap-3">
                <input type="checkbox" name="customizable" />
                Customizable
              </label>

              <label className="flex items-center gap-3">
                <input type="checkbox" name="featured" />
                Featured Product
              </label>
            </fieldset>

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() => router.push("/admin/products")}
                className="rounded-xl border border-gray-300 bg-white px-6 py-3 font-semibold"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-amber-800 px-6 py-3 font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Creating Product..." : "Create Product & Add Images"}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}