"use client";

import Link from "next/link";
import { Leaf, ChefHat, PartyPopper } from "lucide-react";
import useBusinessSettings from "../../hooks/useBusinessSettings";

export default function Hero() {
  const settings = useBusinessSettings();
  const photo = settings?.heroImageUrl;

  return (
    <section className="bg-gradient-to-b from-[#FFF8F1] to-white py-12 lg:py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className={`grid items-center gap-10 ${photo ? "lg:grid-cols-2" : ""}`}>
          <div className={photo ? "" : "mx-auto max-w-3xl"}>
            <p className="font-semibold uppercase tracking-widest text-amber-700">
              Homemade with Love
            </p>

            <h1 className="mt-4 text-3xl font-bold leading-tight text-gray-900 sm:text-4xl lg:text-5xl">
              Authentic Homemade Food Prepared Fresh for Every Celebration
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-8 text-gray-600">
              Traditional sweets, crunchy snacks, homemade pickles and festive
              specials prepared with the love of Amma.
            </p>

            <div className="mt-8 space-y-3">
              <div className="flex items-center gap-3">
                <Leaf className="h-5 w-5 shrink-0 text-amber-700" />
                <span>Quality Ingredients</span>
              </div>

              <div className="flex items-center gap-3">
                <ChefHat className="h-5 w-5 shrink-0 text-amber-700" />
                <span>Freshly Prepared Homemade Food</span>
              </div>

              <div className="flex items-center gap-3">
                <PartyPopper className="h-5 w-5 shrink-0 text-amber-700" />
                <span>For Weddings, Festivals and Celebrations</span>
              </div>
            </div>

            <Link
              href="/products"
              className="mt-8 inline-flex rounded-xl bg-amber-800 px-6 py-4 font-semibold text-white hover:bg-amber-900"
            >
              Explore Homemade Products
            </Link>
          </div>

          {photo && (
            <div className="mx-auto w-full max-w-xl overflow-hidden rounded-3xl bg-orange-50 shadow-lg">
              <img
                src={photo}
                alt="Homemade by Amma products"
                className="aspect-[4/3] w-full object-contain"
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
