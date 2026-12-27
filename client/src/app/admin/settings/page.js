"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "../../../context/AuthContext";
import {
  getBusinessSettings,
  saveBusinessContact,
  uploadHeroImage,
  removeHeroImage,
} from "../../../lib/api/businessSettings";

const fields = [
  { name: "phone", label: "Business phone", type: "tel" },
  { name: "email", label: "Business email", type: "email" },
  { name: "whatsapp", label: "WhatsApp number (optional)", type: "tel" },
  { name: "location", label: "Public business location", type: "text" },
];

const inputClass =
  "w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-amber-700 outline-none";

const buttonClass =
  "rounded-xl bg-amber-800 px-5 py-3 font-semibold text-white hover:bg-amber-900 disabled:opacity-50";

export default function BusinessSettingsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [settings, setSettings] = useState(null);
  const [form, setForm] = useState({
    phone: "",
    email: "",
    whatsapp: "",
    location: "",
  });

  const [file, setFile] = useState(null);
  const [fileVersion, setFileVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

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

    getBusinessSettings(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;

        setSettings(data);
        setForm({
          phone: data.phone,
          email: data.email,
          whatsapp: data.whatsapp,
          location: data.location,
        });
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      });

    return () => controller.abort();
  }, [loading, user, router]);

  async function runAction(action, success) {
    setBusy(true);
    setMessage("");
    setError("");

    try {
      const data = await action();
      setSettings(data);
      setMessage(success);
      return data;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function handleSave(event) {
    event.preventDefault();

    const data = await runAction(
      () => saveBusinessContact(form),
      "Business contact details saved"
    );

    if (data) {
      setForm({
        phone: data.phone,
        email: data.email,
        whatsapp: data.whatsapp,
        location: data.location,
      });
    }
  }

  async function handleUpload(event) {
    event.preventDefault();

    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError("Choose an image no larger than 5 MB");
      return;
    }

    const data = await runAction(
      () => uploadHeroImage(file),
      "Home page photograph updated"
    );

    if (data) {
      setFile(null);
      setFileVersion((value) => value + 1);
    }
  }

  if (loading) return <p className="py-20 text-center">Loading...</p>;
  if (!user || user.role !== "admin") return null;

  return (
    <section className="min-h-screen bg-orange-50 py-10">
      <div className="mx-auto max-w-4xl space-y-7 px-4 sm:px-6">
        <Link href="/admin" className="font-semibold text-amber-800">
          Back to Dashboard
        </Link>

        <h1 className="text-3xl font-bold">Business Settings</h1>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
            {error}
          </p>
        )}

        {message && (
          <p role="status" className="rounded-xl bg-green-50 p-4 text-green-800">
            {message}
          </p>
        )}

        {!settings ? (
          <p>
            {error
              ? "Reload this page to retry."
              : "Loading business settings..."}
          </p>
        ) : (
          <>
            <form
              onSubmit={handleSave}
              className="space-y-5 rounded-2xl bg-white p-6 shadow"
            >
              <h2 className="text-xl font-bold">Public contact information</h2>

              <p className="text-sm text-gray-500">
                These details are visible to customers.
                Leave a field empty to hide it.
              </p>

              {fields.map(({ name, label, type }) => (
                <label key={name} className="block">
                  <span className="mb-2 block font-semibold">
                    {label}
                  </span>

                  <input
                    type={type}
                    value={form[name]}
                    disabled={busy}
                    maxLength={name === "location" ? 160 : name === "email" ? 254 : 25}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        [name]: event.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </label>
              ))}

              <button type="submit" disabled={busy} className={buttonClass}>
                {busy ? "Please wait..." : "Save Contact Details"}
              </button>
            </form>

            <form
              onSubmit={handleUpload}
              className="space-y-5 rounded-2xl bg-white p-6 shadow"
            >
              <h2 className="text-xl font-bold">Home page photograph</h2>

              {settings.heroImageUrl && (
                <img
                  src={settings.heroImageUrl}
                  alt="Current home page photograph"
                  className="max-h-80 w-full rounded-xl bg-orange-50 object-contain"
                />
              )}

              <label className="block">
                <span className="mb-2 block font-medium">
                  Upload a real photograph of your homemade products
                </span>

                <input
                  key={fileVersion}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={busy}
                  onChange={(event) =>
                    setFile(event.target.files?.[0] ?? null)
                  }
                  className="block w-full rounded-xl border p-3"
                />
              </label>

              <p className="text-sm text-gray-500">
                JPEG, PNG or WebP. Maximum size: 5 MB.
              </p>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={busy || !file}
                  className={buttonClass}
                >
                  Upload Photograph
                </button>

                {settings.heroImageUrl && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm("Remove the photo from the home page?")) {
                        runAction(removeHeroImage, "Photograph removed");
                      }
                    }}
                    className="rounded-xl border border-red-200 px-4 py-3 text-red-700"
                  >
                    Remove Photograph
                  </button>
                )}
              </div>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
