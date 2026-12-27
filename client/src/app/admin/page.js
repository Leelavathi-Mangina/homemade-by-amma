"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "../../context/AuthContext";
import DashboardGrid from "../../components/admin/DashboardGrid";
import { getDashboardStats } from "../../lib/api/dashboard";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

function formatMoney(paise) {
  return currencyFormatter.format(paise / 100);
}

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "-"
    : date.toLocaleDateString("en-IN");
}

function StatCard({ title, value, highlight = false }) {
  return (
    <div
      className={`rounded-2xl border p-5 shadow-sm ${
        highlight
          ? "border-amber-200 bg-amber-50"
          : "border-gray-100 bg-white"
      }`}
    >
      <p className="text-sm font-medium text-gray-600">{title}</p>

      <p className="mt-2 break-words text-2xl font-bold text-gray-900">
        {value}
      </p>
    </div>
  );
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [statsLoading, setStatsLoading] = useState(true);
  const [refreshVersion, setRefreshVersion] = useState(0);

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

    const controller = new AbortController();

    setStatsLoading(true);
    setError("");

    getDashboardStats(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setData(result);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setData(null);
          setError(err.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setStatsLoading(false);
        }
      });

    return () => controller.abort();
  }, [loading, user, router, refreshVersion]);

  if (loading) {
    return (
      <p className="py-20 text-center text-gray-600">
        Loading dashboard...
      </p>
    );
  }

  if (!user || user.role !== "admin") {
    return null;
  }

  const stats = data?.stats;

  return (
    <section className="min-h-screen bg-orange-50 py-10">
      <div className="mx-auto max-w-7xl space-y-9 px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
              Admin Dashboard
            </h1>

            <p className="mt-2 text-gray-600">
              Welcome back, {user.name}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setRefreshVersion((value) => value + 1)}
            disabled={statsLoading}
            className="rounded-xl border border-amber-700 bg-white px-4 py-2 font-semibold text-amber-800 hover:bg-amber-50 disabled:opacity-50"
          >
            {statsLoading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {error && (
          <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {statsLoading && (
          <p role="status" className="text-gray-600">
            Loading business statistics...
          </p>
        )}

        {!statsLoading && stats && (
          <>
            <section>
              <h2 className="mb-4 text-xl font-bold text-gray-900">
                Payment overview
              </h2>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <StatCard
                  title="Verified payments received"
                  value={formatMoney(stats.receivedAmountInPaise)}
                />

                <StatCard
                  title="Completed refunds"
                  value={formatMoney(stats.refundedAmountInPaise)}
                />

                <StatCard
                  title="Net verified payments"
                  value={formatMoney(stats.netAmountInPaise)}
                  highlight
                />
              </div>

              <p className="mt-3 text-xs leading-relaxed text-gray-600">
                All-time recorded verified payments minus confirmed refunds.
                Pending refunds remain in the net amount until processed.
                Test transactions are included in the current test database.
                This is not a profit or bank settlement figure.
              </p>

              {(stats.pendingRefunds > 0 ||
                stats.ordersRequiringReview > 0) && (
                <div className="mt-4 flex flex-wrap gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  <span>Refunds in progress: {stats.pendingRefunds}</span>
                  <span>Orders requiring review: {stats.ordersRequiringReview}</span>

                  <Link
                    href="/admin/orders"
                    className="font-semibold underline"
                  >
                    Review orders
                  </Link>
                </div>
              )}
            </section>

            <section>
              <h2 className="mb-4 text-xl font-bold text-gray-900">
                Order overview
              </h2>

              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard title="Total orders" value={stats.totalOrders} />
                <StatCard title="Pending" value={stats.pendingOrders} />
                <StatCard title="Confirmed" value={stats.confirmedOrders} />
                <StatCard title="Preparing" value={stats.preparingOrders} />
                <StatCard title="Ready for delivery" value={stats.readyOrders} />
                <StatCard title="Out for delivery" value={stats.outForDeliveryOrders} />
                <StatCard title="Delivered" value={stats.deliveredOrders} />
                <StatCard title="Cancelled" value={stats.cancelledOrders} />

                <StatCard title="Large orders" value={stats.largeOrders} />

                <StatCard
                  title="Large orders awaiting confirmation"
                  value={stats.largeOrdersAwaitingConfirmation}
                  highlight
                />

                <StatCard title="Products" value={stats.totalProducts} />

                <StatCard
                  title="Active categories"
                  value={stats.activeCategories}
                />
              </div>
            </section>
          </>
        )}

        <section>
          <h2 className="mb-4 text-xl font-bold text-gray-900">
            Manage your business
          </h2>

          <DashboardGrid />
        </section>

        {!statsLoading && data && (
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-gray-900">
                Recent orders
              </h2>

              <Link
                href="/admin/orders"
                className="font-semibold text-amber-800 hover:underline"
              >
                View all orders
              </Link>
            </div>

            {data.recentOrders.length === 0 ? (
              <p className="text-gray-600">No orders yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full whitespace-nowrap text-left text-sm">
                  <thead className="border-b text-gray-600">
                    <tr>
                      <th className="p-3">Order ID</th>
                      <th className="p-3">Delivery date</th>
                      <th className="p-3">Order status</th>
                      <th className="p-3">Payment</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {data.recentOrders.map((order) => (
                      <tr key={order.orderId} className="border-b last:border-0">
                        <td className="p-3 font-semibold">
                          {order.orderId}

                          {order.isLargeOrder && (
                            <span className="mt-1 block text-xs text-amber-700">
                              Large order
                            </span>
                          )}
                        </td>

                        <td className="p-3">
                          {formatDate(order.preferredDeliveryDate)}
                        </td>

                        <td className="p-3">{order.status}</td>
                        <td className="p-3">{order.paymentStatus}</td>

                        <td className="p-3 font-medium">
                          {currencyFormatter.format(order.totalAmount)}
                        </td>

                        <td className="p-3">
                          <Link
                            href={`/admin/orders/${order.orderId}`}
                            className="font-semibold text-amber-800 hover:underline"
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </section>
  );
}
