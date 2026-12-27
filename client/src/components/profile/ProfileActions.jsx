"use client";

import { useRouter } from "next/navigation";
import Button from "../ui/Button";
import { useAuth } from "../../context/AuthContext";

export default function ProfileActions() {
  const router = useRouter();
  const { user, logout } = useAuth();

  async function handleLogout() {
    await logout();
    router.push("/");
  }

  const actions = user?.role === "admin"
    ? [
        ["Admin Dashboard", "/admin"],
        ["Manage Orders", "/admin/orders"],
        ["Manage Products", "/admin/products"],
        ["Manage Categories", "/admin/categories"],
        ["Customer Enquiries", "/admin/enquiries"],
        ["Business Settings", "/admin/settings"],
      ]
    : [
        ["My Orders", "/orders"],
        ["My Cart", "/cart"],
      ];

  return (
    <div className="rounded-3xl bg-white p-8 shadow-md">
      <h2 className="mb-8 text-2xl font-bold text-gray-900">
        Quick Actions
      </h2>

      <div className="space-y-4">
        {actions.map(([label, href], index) => (
          <Button
            key={href}
            variant={index === 0 ? "primary" : "secondary"}
            className="w-full"
            onClick={() => router.push(href)}
          >
            {label}
          </Button>
        ))}

        <Button
          variant="secondary"
          className="w-full"
          onClick={handleLogout}
        >
          Logout
        </Button>
      </div>
    </div>
  );
}
