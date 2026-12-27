"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { useAuth } from "../../../context/AuthContext";

import {
  getEnquiries,
  updateEnquiryStatus,
} from "../../../lib/api/enquiries";

const STATUSES = ["New", "Contacted", "Resolved"];

const badgeClasses = {
  New: "bg-blue-100 text-blue-800",
  Contacted: "bg-amber-100 text-amber-800",
  Resolved: "bg-green-100 text-green-800",
};

export default function AdminEnquiriesPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [loadingItems, setLoadingItems] = useState(true);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");

  const isAdmin = user?.role === "admin";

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

    async function load() {
      setLoadingItems(true);
      setError("");

      try {
        const data = await getEnquiries(page, controller.signal);

        if (controller.signal.aborted) return;

        setItems(data.items);
        setPages(data.pages);
        setTotal(data.total);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingItems(false);
        }
      }
    }

    load();

    return () => controller.abort();
  }, [loading, isAdmin, page, refresh]);

  async function handleStatusChange(id, status) {
    setSaving(id);
    setError("");

    try {
      const updated = await updateEnquiryStatus(id, status);

      setItems((previous) =>
        previous.map((item) =>
          item._id === id
            ? { ...item, status: updated.status }
            : item
        )
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving("");
    }
  }

  if (loading) {
    return <p className="py-20 text-center">Loading...</p>;
  }

  if (!isAdmin) return null;

  return (
    <section className="min-h-screen bg-orange-50 py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">

        <Link href="/admin" className="font-semibold text-amber-800">
          Back to Dashboard
        </Link>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold sm:text-4xl">
              Customer Enquiries
            </h1>
            <p className="mt-2 text-gray-600">
              {total} enquiries
            </p>
          </div>

          <button
            onClick={() => setRefresh((n) => n + 1)}
            disabled={loadingItems || !!saving}
            className="rounded-xl border border-amber-800 px-5 py-2 text-amber-800 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-red-800">
            {error}
          </p>
        )}

        {loadingItems ? (
          <p className="py-10 text-center">Loading enquiries...</p>
        ) : (
          <div className="mt-8 space-y-5">
            {!items.length && !error && (
              <div className="rounded-2xl bg-white p-10 text-center shadow">
                No enquiries yet.
              </div>
            )}

            {items.map((item) => (
              <article key={item._id} className="rounded-2xl bg-white p-6 shadow">

                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="break-words text-xl font-bold">{item.fullName}</h2>

                    <p className="mt-1 text-sm text-gray-500">
                      {new Date(item.createdAt).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      })}
                    </p>
                  </div>

                  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${badgeClasses[item.status]}`}>
                    {item.status}
                  </span>
                </div>

                <div className="mt-5 space-y-2 text-gray-700">
                  <p><strong>Phone:</strong> {item.phone}</p>

                  {item.email && (
                    <p className="break-all">
                      <strong>Email:</strong> {item.email}
                    </p>
                  )}

                  {item.occasion && (
                    <p className="break-words">
                      <strong>Product / Occasion:</strong> {item.occasion}
                    </p>
                  )}

                  <p className="whitespace-pre-wrap break-words rounded-xl bg-orange-50 p-4">
                    {item.message}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <a
                    href={`tel:${item.phone}`}
                    className="rounded-lg bg-amber-800 px-4 py-2 text-white"
                  >
                    Call
                  </a>

                  <a
                    href={`https://wa.me/${item.phone.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-green-700 px-4 py-2 text-white"
                  >
                    WhatsApp
                  </a>

                  {item.email && (
                    <a
                      href={`mailto:${encodeURIComponent(item.email).replace("%40", "@")}`}
                      className="rounded-lg border px-4 py-2"
                    >
                      Email
                    </a>
                  )}
                </div>

                <label className="mt-6 block">
                  <span className="mb-2 block font-semibold">
                    Enquiry Status
                  </span>

                  <select
                    className="w-full rounded-xl border p-3 sm:w-auto"
                    value={item.status}
                    disabled={!!saving}
                    onChange={(event) =>
                      handleStatusChange(item._id, event.target.value)
                    }
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>

                {saving === item._id && (
                  <p className="mt-2 text-sm text-gray-500">
                    Updating...
                  </p>
                )}
              </article>
            ))}
          </div>
        )}

        <div className="mt-8 flex items-center justify-center gap-4">
          <button
            disabled={page <= 1 || loadingItems || !!saving}
            onClick={() => setPage((n) => n - 1)}
            className="rounded-xl border px-4 py-2 disabled:opacity-40"
          >
            Previous
          </button>

          <span>Page {page} of {pages}</span>

          <button
            disabled={page >= pages || loadingItems || !!saving}
            onClick={() => setPage((n) => n + 1)}
            className="rounded-xl border px-4 py-2 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
