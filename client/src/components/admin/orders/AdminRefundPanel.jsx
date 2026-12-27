"use client";

import { useRef, useState } from "react";

import {
  cancelAndRefund,
  refreshRefundStatus,
} from "../../../lib/api/refund";

export function hasVerifiedPayment(order) {
  return (
    order.paymentStatus === "Paid" &&
    order.paymentCreationStatus === "created" &&
    Boolean(order.paymentVerifiedAt) &&
    Number.isFinite(Date.parse(order.paymentVerifiedAt)) &&
    /^order_[a-zA-Z0-9]+$/.test(order.razorpayOrderId || "") &&
    /^pay_[a-zA-Z0-9]+$/.test(order.razorpayPaymentId || "")
  );
}

const REFUND_LABELS = {
  idle: "Not requested",
  creating: "Request in progress",
  pending: "Awaiting refund confirmation",
  processed: "Refund completed",
  failed: "Refund failed",
  reconciliation_required: "Review required",
};

function formatMoney(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);
}

export default function AdminRefundPanel({
  order,
  onRefresh,
  disabled,
  onBusyChange,
}) {
  const [reason, setReason] = useState("");
  const [exceptionApproved, setExceptionApproved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [needsRefresh, setNeedsRefresh] = useState(false);

  const busyRef = useRef(false);

  const refundStatus = order.refundStatus ?? "idle";

  const isPreparing = order.status === "Preparing";

  const canRefund =
    hasVerifiedPayment(order) &&
    ["Pending", "Confirmed", "Preparing"].includes(order.status) &&
    refundStatus === "idle" &&
    !order.refundOperationId &&
    !order.razorpayRefundId;

  const refundExists =
    refundStatus !== "idle" ||
    order.paymentStatus === "Refunded";

  function start() {
    busyRef.current = true;
    setBusy(true);
    onBusyChange(true);
    setMessage("");
  }

  function finish() {
    busyRef.current = false;
    setBusy(false);
    onBusyChange(false);
  }

  async function handleRefund(event) {
    event.preventDefault();

    if (
      busyRef.current ||
      disabled ||
      !canRefund ||
      needsRefresh ||
      reason.trim().length < 5 ||
      (isPreparing && !exceptionApproved)
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Cancel order ${order.orderId} and request a full refund of ${formatMoney(order.totalAmount)}?`
    );

    if (!confirmed) return;

    start();

    try {
      const result = await cancelAndRefund(
        order.orderId,
        reason.trim(),
        exceptionApproved
      );

      setMessage(
        REFUND_LABELS[result.refundStatus] ||
        "Refund request submitted"
      );

      setNeedsRefresh(true);

      await onRefresh();

      setNeedsRefresh(false);
      setReason("");
      setExceptionApproved(false);
    } catch (error) {
      setMessage(error.message);
      setNeedsRefresh(true);

      try {
        await onRefresh();
        setNeedsRefresh(false);
      } catch {
        // Do not allow another request with stale order information.
      }
    } finally {
      finish();
    }
  }

  async function handleRefresh() {
    if (busyRef.current || disabled) return;

    start();

    try {
      if (
        order.refundOperationId &&
        refundStatus !== "processed"
      ) {
        await refreshRefundStatus(order.orderId);
      }

      const latest = await onRefresh();

      setNeedsRefresh(false);

      setMessage(
        REFUND_LABELS[latest.refundStatus] ||
        "Payment status refreshed"
      );
    } catch (error) {
      setMessage(error.message);

      try {
        await onRefresh();
        setNeedsRefresh(false);
      } catch {
        setNeedsRefresh(true);
      }
    } finally {
      finish();
    }
  }

  return (
    <div className="space-y-4 border-t pt-5">
      <div>
        <p className="font-semibold">Payment Status</p>

        <p className="mt-2 font-semibold text-gray-800">
          {order.paymentStatus}
        </p>

        {order.paymentVerifiedAt && (
          <p className="mt-1 text-xs text-gray-500">
            Verified:{" "}
            {new Date(order.paymentVerifiedAt).toLocaleString("en-IN")}
          </p>
        )}

        <p className="mt-2 text-xs text-gray-500">
          Payment status is managed by the backend.
        </p>
      </div>

      {canRefund && (
        <form
          onSubmit={handleRefund}
          className="space-y-4 rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <h3 className="font-bold text-red-900">
            Cancel and Refund
          </h3>

          <p className="text-sm text-gray-700">
            Full refund:{" "}
            <strong>{formatMoney(order.totalAmount)}</strong>
          </p>

          <label className="block text-sm font-medium">
            Cancellation reason

            <textarea
              required
              minLength={5}
              maxLength={500}
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              disabled={busy || disabled}
              placeholder="Enter cancellation reason"
              className="mt-2 w-full rounded-lg border bg-white p-3"
            />
          </label>

          {isPreparing && (
            <label className="flex items-start gap-2 text-sm text-red-900">
              <input
                type="checkbox"
                checked={exceptionApproved}
                onChange={(event) =>
                  setExceptionApproved(event.target.checked)
                }
                disabled={busy || disabled}
                className="mt-1"
              />

              <span>
                I approve this exceptional cancellation even
                though food preparation has started.
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={
              busy ||
              disabled ||
              needsRefresh ||
              reason.trim().length < 5 ||
              (isPreparing && !exceptionApproved)
            }
            className="w-full rounded-xl bg-red-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Processing..." : "Cancel and Refund"}
          </button>
        </form>
      )}

      {refundExists && (
        <div className="space-y-2 rounded-xl bg-gray-50 p-4">
          <h3 className="font-bold">Refund Details</h3>

          <p className="text-sm font-semibold">
            {REFUND_LABELS[refundStatus] || refundStatus}
          </p>

          {order.refundAmountInPaise > 0 && (
            <p className="text-sm">
              Amount: {formatMoney(order.refundAmountInPaise / 100)}
            </p>
          )}

          {order.refundReason && (
            <p className="text-sm">Reason: {order.refundReason}</p>
          )}

          {order.razorpayRefundId && (
            <p className="break-all text-xs text-gray-500">
              Refund ID: {order.razorpayRefundId}
            </p>
          )}

          {order.refundProcessedAt && (
            <p className="text-xs text-gray-500">
              Processed:{" "}
              {new Date(order.refundProcessedAt).toLocaleString("en-IN")}
            </p>
          )}

          {refundStatus === "reconciliation_required" && (
            <p className="text-sm text-red-700">
              Manual review may be required. Do not submit another refund.
            </p>
          )}
        </div>
      )}

      {(needsRefresh || (refundExists && refundStatus !== "processed")) && (
        <button
          type="button"
          disabled={busy || disabled}
          onClick={handleRefresh}
          className="w-full rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold disabled:opacity-50"
        >
          Refresh Refund Status
        </button>
      )}

      {message && (
        <p role="status" className="text-sm text-gray-700">
          {message}
        </p>
      )}
    </div>
  );
}