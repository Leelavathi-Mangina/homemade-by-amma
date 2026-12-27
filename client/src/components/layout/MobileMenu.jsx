"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { NAV_LINKS } from "../../constants/navigation";
import { useAuth } from "../../context/AuthContext";
import Button from "../ui/Button";

export default function MobileMenu({ onClose }) {
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  const accountLinks = user?.role === "admin"
    ? [
        { href: "/admin", label: "Dashboard" },
        { href: "/admin/orders", label: "Manage Orders" },
        { href: "/admin/products", label: "Manage Products" },
        { href: "/admin/categories", label: "Manage Categories" },
        { href: "/admin/enquiries", label: "Customer Enquiries" },
        { href: "/admin/settings", label: "Business Settings" },
        { href: "/profile", label: "My Profile" },
      ]
    : user
      ? [
          { href: "/profile", label: "My Profile" },
          { href: "/orders", label: "My Orders" },
          { href: "/cart", label: "My Cart" },
        ]
      : [
          { href: "/cart", label: "Cart" },
          { href: "/login", label: "Login" },
        ];

  async function handleLogout() {
    try {
      setLoggingOut(true);
      setError("");

      await logout();

      onClose?.();
      router.push("/");
    } catch (err) {
      setError(err.message || "Unable to log out");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="max-h-[75vh] overflow-y-auto border-t border-gray-200 bg-white shadow-md md:hidden">
      <nav
        aria-label="Mobile navigation"
        className="flex flex-col gap-4 px-6 py-5"
      >
        {NAV_LINKS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            onClick={onClose}
            className="font-medium text-gray-700 hover:text-amber-800"
          >
            {label}
          </Link>
        ))}

        <div className="space-y-4 border-t border-gray-200 pt-4">
          {loading ? (
            <p className="text-sm text-gray-500">Loading account...</p>
          ) : (
            <>
              {user && (
                <p className="font-semibold text-amber-800">
                  Hi, {user.name.split(" ")[0]}
                </p>
              )}

              {accountLinks.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={onClose}
                  className="block font-semibold text-gray-700 hover:text-amber-800"
                >
                  {label}
                </Link>
              ))}

              {user && (
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={handleLogout}
                  disabled={loggingOut}
                >
                  {loggingOut ? "Logging out..." : "Logout"}
                </Button>
              )}

              {error && (
                <p role="alert" className="text-sm text-red-700">
                  {error}
                </p>
              )}
            </>
          )}
        </div>
      </nav>
    </div>
  );
}
