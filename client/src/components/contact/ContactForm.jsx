"use client";

import { useState } from "react";
import { submitEnquiry } from "../../lib/api/enquiries";

const inputClass =
  "w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-amber-700 focus:ring-2 focus:ring-amber-200";

export default function ContactForm() {
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));

    setSubmitting(true);
    setSuccess("");
    setError("");

    try {
      const result = await submitEnquiry(data);

      setSuccess(result.message);
      form.reset();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="px-4 py-16">
      <div className="mx-auto max-w-3xl rounded-3xl border border-gray-200 bg-white p-6 shadow-lg sm:p-10">
        <h2 className="text-center text-3xl font-bold text-gray-900">
          Send an Enquiry
        </h2>

        <p className="mt-4 text-center text-gray-600">
          Tell us about your order or enquiry.
          We will get back to you as soon as possible.
        </p>

        <form className="mt-8" onSubmit={handleSubmit}>
          <fieldset disabled={submitting} className="space-y-5">

            <label className="block">
              <span className="mb-2 block font-medium">Full Name</span>
              <input
                name="fullName"
                autoComplete="name"
                minLength={2}
                maxLength={100}
                required
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="mb-2 block font-medium">Phone Number</span>
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="+91 XXXXX XXXXX"
                maxLength={30}
                required
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="mb-2 block font-medium">Email (Optional)</span>
              <input
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="mb-2 block font-medium">
                Product / Occasion (Optional)
              </span>
              <input
                name="occasion"
                placeholder="Wedding, festival, birthday..."
                maxLength={200}
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="mb-2 block font-medium">Message</span>
              <textarea
                name="message"
                rows={5}
                minLength={5}
                maxLength={2000}
                required
                placeholder="Tell us what you would like to order..."
                className={inputClass}
              />
            </label>

            <p className="text-sm text-gray-500">
              By submitting, you agree that we may contact you about
              this enquiry. Please do not include payment details or
              other sensitive information.
            </p>

            <button
              type="submit"
              className="w-full rounded-xl bg-amber-800 px-6 py-3 font-semibold text-white hover:bg-amber-900 disabled:opacity-60"
            >
              {submitting ? "Sending..." : "Send Enquiry"}
            </button>
          </fieldset>
        </form>

        {success && (
          <div role="status" className="mt-5 rounded-xl bg-green-50 p-4 text-green-800">
            {success}
          </div>
        )}

        {error && (
          <div role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-red-800">
            {error}
          </div>
        )}
      </div>
    </section>
  );
}
