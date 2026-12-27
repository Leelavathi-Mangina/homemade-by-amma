"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

import { placeOrder } from "../../lib/api/order";

export default function CheckoutPage() {
  const router = useRouter();

  const { user, loading: authLoading } = useAuth();

  const { cart, loading: cartLoading, loadCart } = useCart();

  const [placingOrder, setPlacingOrder] = useState(false);
  const submittedRef = useRef(false);
  const placedOrderRef = useRef(false);

  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    houseNo: "",
    street: "",
    villageOrCity: "",
    district: "",
    state: "",
    pincode: "",
    landmark: "",
    deliveryDate: "",
    specialInstructions: "",
  });

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!placedOrderRef.current && !cartLoading && (!cart || cart.items.length === 0)) {
      router.push("/cart");
    }
  }, [cartLoading, cart, router]);

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        fullName: user.name || "",
        phone: user.phone || "",
      }));
    }
  }, [user]);

  function handleChange(e) {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  }

  function getMinimumDeliveryDate() {
    if (!cart || cart.items.length === 0) {
      return "";
    }

    const maximumDeliveryDays = Math.max(
      ...cart.items.map((item) => item.product.estimatedDeliveryDays ?? 3),
    );

    const minimumDate = new Date();

    minimumDate.setHours(0, 0, 0, 0);

    minimumDate.setDate(minimumDate.getDate() + maximumDeliveryDays);

    const year = minimumDate.getFullYear();
    const month = String(minimumDate.getMonth() + 1).padStart(2, "0");
    const day = String(minimumDate.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  function getMaximumDeliveryDays() {
    if (!cart || cart.items.length === 0) {
      return 0;
    }

    return Math.max(
      ...cart.items.map((item) => item.product.estimatedDeliveryDays ?? 3),
    );
  }

  async function handlePlaceOrder(event) {
    event.preventDefault();

    if (submittedRef.current) return;
    submittedRef.current = true;

    try {
      setPlacingOrder(true);

      const orderData = {
        deliveryAddress: {
          fullName: formData.fullName,
          houseNo: formData.houseNo,
          street: formData.street,
          villageOrCity: formData.villageOrCity,
          district: formData.district,
          state: formData.state,
          pincode: formData.pincode,
          landmark: formData.landmark,
        },
        phone: formData.phone,
        orderNotes: formData.specialInstructions,
        preferredDeliveryDate: formData.deliveryDate,
      };

      const order = await placeOrder(orderData);

      placedOrderRef.current = true;

      try {
        await loadCart();
      } catch {
        console.warn("Cart refresh failed after order placement");
      }

      router.replace(`/orders/${encodeURIComponent(order.orderId)}`);
    } catch (error) {
      alert(error.message);
    } finally {
      if (!placedOrderRef.current) {
        submittedRef.current = false;
        setPlacingOrder(false);
      }
    }
  }

  if (authLoading || cartLoading) {
    return (
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-6 text-center">
          <h1 className="text-2xl font-semibold">Loading Checkout...</h1>
        </div>
      </section>
    );
  }

  if (!user || !cart) {
    return null;
  }

  const total = cart.items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );

  return (
    <section className="bg-orange-50 py-20">
      <div className="mx-auto max-w-7xl px-6">
        <h1 className="mb-10 text-4xl font-bold">Checkout</h1>

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-8 lg:col-span-2">
            <div className="rounded-2xl bg-white p-6 shadow">
              <h2 className="mb-6 text-2xl font-bold">Delivery Details</h2>

              <form
                id="checkout-form"
                onSubmit={handlePlaceOrder}
                className="grid gap-5"
              >
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Full Name"
                  required
                  className="rounded-xl border p-3"
                />

                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="10-digit Mobile Number"
                  required
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  inputMode="numeric"
                  title="Please enter a valid 10-digit mobile number"
                  className="rounded-xl border p-3"
                />

                <div className="grid gap-4 md:grid-cols-2">
                  <input
                    type="text"
                    name="houseNo"
                    value={formData.houseNo}
                    onChange={handleChange}
                    placeholder="House No."
                    required
                    className="rounded-xl border p-3"
                  />

                  <input
                    type="text"
                    name="street"
                    value={formData.street}
                    onChange={handleChange}
                    placeholder="Street"
                    required
                    className="rounded-xl border p-3"
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <input
                    type="text"
                    name="villageOrCity"
                    value={formData.villageOrCity}
                    onChange={handleChange}
                    placeholder="Village / City"
                    required
                    className="rounded-xl border p-3"
                  />

                  <input
                    type="text"
                    name="district"
                    value={formData.district}
                    onChange={handleChange}
                    placeholder="District"
                    required
                    className="rounded-xl border p-3"
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                    placeholder="State"
                    required
                    className="rounded-xl border p-3"
                  />

                  <input
                    type="text"
                    name="pincode"
                    value={formData.pincode}
                    onChange={handleChange}
                    placeholder="6-digit Pincode"
                    required
                    pattern="[1-9][0-9]{5}"
                    maxLength={6}
                    inputMode="numeric"
                    title="Please enter a valid 6-digit pincode"
                    className="rounded-xl border p-3"
                  />
                </div>

                <input
                  type="text"
                  name="landmark"
                  value={formData.landmark}
                  onChange={handleChange}
                  placeholder="Landmark (Optional)"
                  className="rounded-xl border p-3"
                />

                <div>
                  <label className="mb-2 block font-semibold text-gray-700">
                    Preferred Delivery Date
                  </label>

                  <input
                    type="date"
                    name="deliveryDate"
                    value={formData.deliveryDate}
                    onChange={handleChange}
                    min={getMinimumDeliveryDate()}
                    required
                    className="w-full rounded-xl border p-3"
                  />

                  <p className="mt-2 text-sm text-gray-500">
                    This order requires at least {getMaximumDeliveryDays()}{" "}
                    day(s) for preparation. Earliest available date:{" "}
                    {getMinimumDeliveryDate()}.
                  </p>
                </div>

                <textarea
                  name="specialInstructions"
                  value={formData.specialInstructions}
                  onChange={handleChange}
                  placeholder="Special Instructions (Optional)"
                  rows={4}
                  className="rounded-xl border p-3"
                />
              </form>
            </div>
          </div>

          <div className="h-fit rounded-2xl bg-white p-6 shadow">
            <h2 className="text-2xl font-bold">Order Summary</h2>

            <div className="mt-6 space-y-4">
              {cart.items.map((item) => (
                <div key={item.product._id} className="flex justify-between">
                  <span>
                    {item.product.name} × {item.quantity}
                  </span>

                  <span>₹{item.product.price * item.quantity}</span>
                </div>
              ))}
            </div>

            <hr className="my-6" />

            <div className="flex justify-between text-lg font-bold">
              <span>Total</span>
              <span>₹{total}</span>
            </div>

            <button
              type="submit"
              form="checkout-form"
              disabled={placingOrder}
              className="mt-8 w-full rounded-xl bg-amber-800 py-3 font-semibold text-white transition hover:bg-amber-900 disabled:opacity-60"
            >
              {placingOrder ? "Placing Order..." : "Place Order"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
