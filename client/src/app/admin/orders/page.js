"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import API_BASE_URL from "../../../lib/api/config";
import { useAuth } from "../../../context/AuthContext";
import AdminOrderCard from "../../../components/admin/orders/AdminOrderCard";

const initialFilters = {
  search: "",
  status: "",
  paymentStatus: "",
  largeOrder: "",
  sort: "newest",
  limit: "20",
};

const orderStatuses = [
  "Pending",
  "Confirmed",
  "Preparing",
  "Ready for Delivery",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

const paymentStatuses = [
  "Pending",
  "Paid",
  "Failed",
  "Refunded",
];

const inputClass =
  "w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-amber-700 focus:ring-2 focus:ring-amber-200";

function FilterSelect({ label, name, value, onChange, options }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-gray-700">
        {label}
      </span>

      <select
        name={name}
        value={value}
        onChange={onChange}
        className={inputClass}
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function AdminOrdersPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const isAdmin = user?.role === "admin";

  const [draft, setDraft] = useState(initialFilters);

  const [query, setQuery] = useState({
    ...initialFilters,
    page: 1,
  });

  const [data, setData] = useState({
    items: [],
    total: 0,
    page: 1,
    limit: 20,
    pages: 1,
  });

  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/login");
    } else if (!isAdmin) {
      router.replace("/");
    }
  }, [loading, user, isAdmin, router]);

  useEffect(() => {
    if (loading || !isAdmin) return;

    const controller = new AbortController();

    async function fetchOrders() {
      setPageLoading(true);
      setError("");

      try {
        const params = new URLSearchParams(query);

        const response = await fetch(
          `${API_BASE_URL}/admin/orders?${params}`,
          {
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          const message = response.status >= 500
            ? "Unable to load orders. Please try again."
            : result.message || "Unable to load orders.";

          throw new Error(message);
        }

        if (!controller.signal.aborted) {
          setData(result.data);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof SyntaxError || err instanceof TypeError
              ? "Connection temporarily unavailable. Please try again."
              : err.message
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setPageLoading(false);
        }
      }
    }

    fetchOrders();

    return () => controller.abort();
  }, [loading, isAdmin, query, refresh]);

  function handleChange(event) {
    const { name, value } = event.target;

    setDraft((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function applyFilters(event) {
    event.preventDefault();

    setQuery({
      ...draft,
      search: draft.search.trim(),
      page: 1,
    });
  }

  function resetFilters() {
    setDraft({ ...initialFilters });

    setQuery({
      ...initialFilters,
      page: 1,
    });
  }

  function changePage(nextPage) {
    if (
      pageLoading ||
      nextPage < 1 ||
      nextPage > data.pages
    ) {
      return;
    }

    setQuery((previous) => ({
      ...previous,
      page: nextPage,
    }));
  }

  if (loading) {
    return <p className="py-20 text-center">Loading...</p>;
  }

  if (!isAdmin) return null;

  const firstOrder =
    data.total === 0
      ? 0
      : (data.page - 1) * data.limit + 1;

  const lastOrder =
    data.total === 0
      ? 0
      : Math.min(data.page * data.limit, data.total);

  return (
    <section className="min-h-screen bg-orange-50 py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">

        <Link href="/admin" className="font-semibold text-amber-800">
          Back to Dashboard
        </Link>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
              Manage Orders
            </h1>

            <p className="mt-3 text-gray-600">
              Search, filter and manage customer orders.
            </p>
          </div>

          <button
            onClick={() => setRefresh((n) => n + 1)}
            disabled={pageLoading}
            className="rounded-xl border border-amber-800 px-5 py-3 font-semibold text-amber-800 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        <form
          onSubmit={applyFilters}
          className="mt-8 rounded-2xl bg-white p-5 shadow sm:p-6"
        >
          <label className="block">
            <span className="mb-2 block font-semibold text-gray-700">
              Search orders
            </span>

            <input
              name="search"
              value={draft.search}
              onChange={handleChange}
              minLength={2}
              maxLength={80}
              placeholder="Order ID, customer name or phone number"
              className={inputClass}
            />
          </label>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

            <FilterSelect
              label="Order Status"
              name="status"
              value={draft.status}
              onChange={handleChange}
              options={[
                ["", "All order statuses"],
                ...orderStatuses.map((status) => [status, status]),
              ]}
            />

            <FilterSelect
              label="Payment Status"
              name="paymentStatus"
              value={draft.paymentStatus}
              onChange={handleChange}
              options={[
                ["", "All payment statuses"],
                ...paymentStatuses.map((status) => [status, status]),
              ]}
            />

            <FilterSelect
              label="Order Type"
              name="largeOrder"
              value={draft.largeOrder}
              onChange={handleChange}
              options={[
                ["", "All orders"],
                ["yes", "Large orders"],
                ["no", "Regular orders"],
              ]}
            />

            <FilterSelect
              label="Sort"
              name="sort"
              value={draft.sort}
              onChange={handleChange}
              options={[
                ["newest", "Newest first"],
                ["oldest", "Oldest first"],
              ]}
            />

            <FilterSelect
              label="Orders per page"
              name="limit"
              value={draft.limit}
              onChange={handleChange}
              options={[
                ["5", "5 orders"],
                ["10", "10 orders"],
                ["20", "20 orders"],
                ["50", "50 orders"],
              ]}
            />

          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={pageLoading}
              className="rounded-xl bg-amber-800 px-6 py-3 font-semibold text-white hover:bg-amber-900 disabled:opacity-50"
            >
              Apply Filters
            </button>

            <button
              type="button"
              onClick={resetFilters}
              disabled={pageLoading}
              className="rounded-xl border border-gray-300 px-6 py-3 font-semibold text-gray-700 disabled:opacity-50"
            >
              Clear Filters
            </button>
          </div>
        </form>

        {pageLoading ? (
          <p className="py-12 text-center font-semibold text-gray-600">
            Loading Orders...
          </p>
        ) : error ? (
          <div role="alert" className="mt-6 rounded-xl bg-red-50 p-5 text-red-800">
            {error}
          </div>
        ) : (
          <>

            <p className="mt-8 font-medium text-gray-600">
              Showing {firstOrder} - {lastOrder} of {data.total} orders
            </p>

            <div className="mt-5 space-y-6">
              {data.items.length === 0 ? (
                <div className="rounded-2xl bg-white p-10 text-center shadow">
                  <h2 className="text-xl font-semibold">
                    No matching orders
                  </h2>

                  <p className="mt-3 text-gray-600">
                    Try changing the search or filters.
                  </p>
                </div>
              ) : (
                data.items.map((order) => (
                  <AdminOrderCard
                    key={order.orderId}
                    order={order}
                  />
                ))
              )}
            </div>

            <nav
              aria-label="Orders pagination"
              className="mt-8 flex flex-wrap items-center justify-center gap-4"
            >
              <button
                disabled={data.page <= 1}
                onClick={() => changePage(data.page - 1)}
                className="rounded-xl border bg-white px-5 py-3 disabled:opacity-40"
              >
                Previous
              </button>

              <span className="font-semibold text-gray-700">
                Page {data.page} of {data.pages}
              </span>

              <button
                disabled={data.page >= data.pages}
                onClick={() => changePage(data.page + 1)}
                className="rounded-xl border bg-white px-5 py-3 disabled:opacity-40"
              >
                Next
              </button>
            </nav>

          </>
        )}
      </div>
    </section>
  );
}
