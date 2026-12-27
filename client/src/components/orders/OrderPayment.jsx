"use client";

import { useRef, useState } from "react";
import Script from "next/script";

import {
  createRazorpayOrder,
  verifyPayment,
} from "../../lib/api/payment";

export default function OrderPayment({ order, onRefresh }) {
  const [scriptReady, setScriptReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [verificationPending, setVerificationPending] = useState(false);

  const busyRef = useRef(false);

  const refundStatus = order.refundStatus ?? "idle";

  const hasRefund =
    refundStatus !== "idle" ||
    order.paymentStatus === "Refunded";

  const canPay =
    order.paymentEligibility?.canPay === true &&
    !hasRefund &&
    order.status !== "Cancelled";

  const refundMessages = {
    creating: "Your refund request is being processed.",
    pending: "Your refund is awaiting confirmation.",
    processed: "Your full refund has been confirmed by Razorpay.",
    failed: "Your refund requires support assistance.",
    reconciliation_required: "Your refund status is being reviewed.",
  };

  const verified =
    order.paymentStatus === "Paid" &&
    Boolean(order.paymentVerifiedAt);

  function finish() {
    busyRef.current = false;
    setBusy(false);
  }

  async function refreshPayment() {
    if (busyRef.current) return;

    busyRef.current = true;
    setBusy(true);

    try {
      const latestOrder = await onRefresh();

      if (
        (latestOrder.refundStatus ?? "idle") === "idle" &&
        latestOrder.paymentStatus === "Paid" &&
        latestOrder.paymentVerifiedAt
      ) {
        setVerificationPending(false);
        setMessage("Payment verified successfully.");
      } else {
        setMessage("Latest payment status retrieved.");
      }
    } catch {
      setMessage("Unable to refresh payment status.");
    } finally {
      finish();
    }
  }

  async function handlePayment() {
    if (busyRef.current || !canPay || verificationPending) {
      return;
    }

    if (!scriptReady || !window.Razorpay) {
      setMessage("Payment service is not ready.");
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setMessage("");

    let verificationStarted = false;
    let paymentFailed = false;

    try {
      const payment = await createRazorpayOrder(order.orderId);

      if (!payment.keyId?.startsWith("rzp_test_")) {
        throw new Error("Only test payments are enabled.");
      }

      if (
        !payment.razorpayOrderId ||
        !Number.isSafeInteger(payment.amount) ||
        payment.amount <= 0 ||
        payment.currency !== "INR"
      ) {
        throw new Error("Invalid payment session.");
      }

      const checkout = new window.Razorpay({
        key: payment.keyId,
        amount: payment.amount,
        currency: payment.currency,
        order_id: payment.razorpayOrderId,

        name: "Homemade by Amma",
        description: `Payment for ${order.orderId}`,

        prefill: {
          name: order.deliveryAddress?.fullName || "",
          contact: order.phone || "",
        },

        theme: {
          color: "#92400e",
        },

        retry: {
          enabled: false,
        },

        handler: async function (response) {
          if (verificationStarted) return;

          verificationStarted = true;
          busyRef.current = true;
          setBusy(true);
          setVerificationPending(true);
          setMessage("Verifying your payment...");

          try {
            await verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });

            const latestOrder = await onRefresh();

            if (
              latestOrder.paymentStatus !== "Paid" ||
              !latestOrder.paymentVerifiedAt
            ) {
              throw new Error("Payment confirmation pending");
            }

            setVerificationPending(false);
            setMessage("Payment verified successfully.");
          } catch {
            setMessage(
              "Payment verification is pending. Refresh the status. Do not pay again until the payment is resolved."
            );
          } finally {
            finish();
          }
        },

        modal: {
          ondismiss: function () {
            if (!verificationStarted) {
              setMessage(
                paymentFailed
                  ? "Payment attempt failed. You may retry if eligible."
                  : "Checkout closed. You can retry if payment is still due."
              );

              finish();
            }
          },
        },
      });

      checkout.on("payment.failed", function () {
        paymentFailed = true;
        setMessage("Payment attempt failed.");
      });

      checkout.open();
    } catch (error) {
      setMessage(error.message);
      finish();
    }
  }

  return (
    <div className="rounded-2xl bg-white p-6 shadow">
      {canPay && (
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="afterInteractive"
          onReady={() => setScriptReady(true)}
          onError={() =>
            setMessage("Unable to load Razorpay Checkout.")
          }
        />
      )}

      <h2 className="text-2xl font-bold text-gray-900">
        Payment
      </h2>

      <p className="mt-3 text-gray-600">
        {order.paymentStatus}
      </p>

      {hasRefund ? (
        <div className="mt-4 space-y-2 rounded-xl bg-amber-50 p-4 text-amber-900">
          <p className="font-semibold">
            {refundMessages[refundStatus] ||
              "Refund recorded. Detailed confirmation unavailable."}
          </p>

          {order.refundAmountInPaise > 0 && (
            <p className="text-sm">
              Refund amount:{" "}
              {new Intl.NumberFormat("en-IN", {
                style: "currency",
                currency: "INR",
              }).format(order.refundAmountInPaise / 100)}
            </p>
          )}
        </div>
      ) : order.status === "Cancelled" ? (
        <p className="mt-4 text-sm text-gray-600">
          This order has been cancelled. No payment is due.
        </p>
      ) : verified ? (
        <div className="mt-4 rounded-xl bg-green-50 p-4 text-green-800">
          Full payment verified successfully.
        </div>
      ) : order.paymentStatus === "Paid" ? (
        <p className="mt-4 text-amber-800">
          Payment verification requires review.
        </p>
      ) : canPay ? (
        <>
          <p className="mt-3 text-2xl font-bold text-amber-800">
            {new Intl.NumberFormat("en-IN", {
              style: "currency",
              currency: "INR",
            }).format(order.totalAmount)}
          </p>

          <button
            type="button"
            onClick={handlePayment}
            disabled={busy || !scriptReady || verificationPending}
            className="mt-5 w-full rounded-xl bg-amber-800 px-5 py-3 font-semibold text-white transition hover:bg-amber-900 disabled:opacity-50"
          >
            {busy
              ? "Processing..."
              : !scriptReady
                ? "Loading Payment..."
                : "Pay Now"}
          </button>

          <p className="mt-3 text-center text-xs text-gray-500">
            Razorpay test mode
          </p>
        </>
      ) : (
        <p className="mt-4 text-sm text-gray-600">
          {order.paymentEligibility?.paymentUnavailableReason ||
            "Payment is currently unavailable."}
        </p>
      )}

      {message && (
        <p role="status" className="mt-4 text-sm text-gray-700">
          {message}
        </p>
      )}

      {(!verified || hasRefund) && refundStatus !== "processed" && (
        <button
          type="button"
          disabled={busy}
          onClick={refreshPayment}
          className="mt-4 w-full rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold disabled:opacity-50"
        >
          Refresh Payment Status
        </button>
      )}
    </div>
  );
}