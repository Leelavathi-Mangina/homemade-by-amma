"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "../../../context/AuthContext";
import {
  getAdminCategories,
  createCategory,
  updateCategory,
  updateCategoryStatus,
} from "../../../lib/api/categories";

export default function AdminCategoriesPage() {
  const router = useRouter();

  const { user, loading } = useAuth();

  const [categories, setCategories] = useState([]);
  const [pageLoading, setPageLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  const [saving, setSaving] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(null);

  const [formData, setFormData] = useState({
    categoryId: "",
    name: "",
    slug: "",
    description: "",
    image: "",
  });

  useEffect(() => {
    if (loading) {
      return;
    }

    if (!user) {
      router.push("/login");
      return;
    }

    if (user.role !== "admin") {
      router.push("/");
      return;
    }

    async function fetchCategories() {
      try {
        const data = await getAdminCategories();
        setCategories(data);
      } catch (error) {
        alert(error.message);
      } finally {
        setPageLoading(false);
      }
    }

    fetchCategories();
  }, [loading, user, router]);

  function resetForm() {
    setFormData({
      categoryId: "",
      name: "",
      slug: "",
      description: "",
      image: "",
    });

    setEditingCategory(null);
    setShowForm(false);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((currentData) => ({
      ...currentData,
      [name]: value,
    }));
  }

  function handleAddCategory() {
    setEditingCategory(null);

    setFormData({
      categoryId: "",
      name: "",
      slug: "",
      description: "",
      image: "",
    });

    setShowForm(true);
  }

  function handleEditCategory(category) {
    setEditingCategory(category);

    setFormData({
      categoryId: category.categoryId,
      name: category.name,
      slug: category.slug,
      description: category.description,
      image: category.image || "",
    });

    setShowForm(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setSaving(true);

      if (editingCategory) {
        const updatedCategory = await updateCategory(
          editingCategory.categoryId,
          {
            name: formData.name,
            slug: formData.slug,
            description: formData.description,
            image: formData.image,
          }
        );

        setCategories((currentCategories) =>
          currentCategories.map((category) =>
            category.categoryId === updatedCategory.categoryId
              ? updatedCategory
              : category
          )
        );

        alert("Category updated successfully.");
      } else {
        const newCategory = await createCategory({
          categoryId: formData.categoryId,
          name: formData.name,
          slug: formData.slug,
          description: formData.description,
          image: formData.image,
        });

        setCategories((currentCategories) => [
          ...currentCategories,
          newCategory,
        ]);

        alert("Category created successfully.");
      }

      resetForm();
    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(category) {
    try {
      setUpdatingStatus(category.categoryId);

      const updatedCategory = await updateCategoryStatus(
        category.categoryId,
        !category.isActive
      );

      setCategories((currentCategories) =>
        currentCategories.map((currentCategory) =>
          currentCategory.categoryId === category.categoryId
            ? {
                ...currentCategory,
                isActive: updatedCategory.isActive,
              }
            : currentCategory
        )
      );
    } catch (error) {
      alert(error.message);
    } finally {
      setUpdatingStatus(null);
    }
  }

  if (loading || pageLoading) {
    return (
      <main className="min-h-screen bg-gray-50 px-6 py-12">
        <div className="mx-auto max-w-6xl">
          <p className="text-gray-600">
            Loading categories...
          </p>
        </div>
      </main>
    );
  }

  if (!user || user.role !== "admin") {
    return null;
  }

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-12">
      <div className="mx-auto max-w-6xl">

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-900">
              Category Management
            </h1>

            <p className="mt-3 text-gray-600">
              Add, edit and manage product categories.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddCategory}
            className="rounded-xl bg-amber-800 px-5 py-3 font-semibold text-white transition hover:bg-amber-900"
          >
            Add Category
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="mt-10 rounded-2xl bg-white p-6 shadow"
          >
            <h2 className="text-2xl font-bold text-gray-900">
              {editingCategory
                ? "Edit Category"
                : "Add Category"}
            </h2>

            <div className="mt-6 grid gap-6 md:grid-cols-2">

              <div>
                <label className="mb-2 block font-semibold">
                  Category ID
                </label>

                <input
                  type="text"
                  name="categoryId"
                  value={formData.categoryId}
                  onChange={handleChange}
                  disabled={Boolean(editingCategory)}
                  required
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 disabled:bg-gray-100"
                />
              </div>

              <div>
                <label className="mb-2 block font-semibold">
                  Category Name
                </label>

                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-gray-300 px-4 py-3"
                />
              </div>

              <div>
                <label className="mb-2 block font-semibold">
                  Slug
                </label>

                <input
                  type="text"
                  name="slug"
                  value={formData.slug}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-gray-300 px-4 py-3"
                />
              </div>

              <div>
                <label className="mb-2 block font-semibold">
                  Image URL
                </label>

                <input
                  type="text"
                  name="image"
                  value={formData.image}
                  onChange={handleChange}
                  placeholder="Optional"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3"
                />
              </div>

            </div>

            <div className="mt-6">
              <label className="mb-2 block font-semibold">
                Description
              </label>

              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                required
                rows={4}
                className="w-full rounded-xl border border-gray-300 px-4 py-3"
              />
            </div>

            <div className="mt-6 flex gap-4">

              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="rounded-xl border border-gray-300 px-5 py-3 font-semibold text-gray-700"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-amber-800 px-5 py-3 font-semibold text-white disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingCategory
                    ? "Save Changes"
                    : "Create Category"}
              </button>

            </div>
          </form>
        )}

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">

          {categories.map((category) => (
            <div
              key={category._id}
              className="rounded-2xl bg-white p-6 shadow"
            >
              <div className="flex items-start justify-between gap-4">

                <div>
                  <p className="text-sm text-gray-500">
                    Category ID: {category.categoryId}
                  </p>

                  <h2 className="mt-1 text-2xl font-bold text-gray-900">
                    {category.name}
                  </h2>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-sm font-semibold ${
                    category.isActive
                      ? "bg-green-100 text-green-800"
                      : "bg-red-100 text-red-800"
                  }`}
                >
                  {category.isActive
                    ? "Active"
                    : "Inactive"}
                </span>

              </div>

              <p className="mt-4 text-gray-600">
                {category.description}
              </p>

              <p className="mt-3 text-sm text-gray-500">
                Slug: {category.slug}
              </p>

              <div className="mt-6 border-t pt-5">

                <div className="flex items-center justify-between">

                  <div>
                    <p className="font-semibold text-gray-900">
                      Category Status
                    </p>

                    <p className="text-sm text-gray-500">
                      Control whether this category is active.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handleStatusChange(category)
                    }
                    disabled={
                      updatingStatus === category.categoryId
                    }
                    className={`relative inline-flex h-7 w-12 items-center rounded-full transition ${
                      category.isActive
                        ? "bg-green-600"
                        : "bg-gray-300"
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${
                        category.isActive
                          ? "translate-x-6"
                          : "translate-x-1"
                      }`}
                    />
                  </button>

                </div>

                {updatingStatus === category.categoryId && (
                  <p className="mt-2 text-sm text-gray-500">
                    Updating status...
                  </p>
                )}

              </div>

              <button
                type="button"
                onClick={() =>
                  handleEditCategory(category)
                }
                className="mt-5 w-full rounded-xl border border-amber-800 px-4 py-3 font-semibold text-amber-800 transition hover:bg-amber-50"
              >
                Edit Category
              </button>

            </div>
          ))}

        </div>

      </div>
    </main>
  );
}