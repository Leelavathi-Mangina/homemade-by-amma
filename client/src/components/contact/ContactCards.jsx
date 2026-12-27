"use client";

import { Phone, Mail, MapPin, MessageCircle } from "lucide-react";
import useBusinessSettings from "../../hooks/useBusinessSettings";

export default function ContactCards() {
  const settings = useBusinessSettings();

  const contacts = [
    {
      title: "Call Us",
      value: settings?.phone,
      href: `tel:${settings?.phone || ""}`,
      icon: Phone,
    },
    {
      title: "Email",
      value: settings?.email,
      href: `mailto:${encodeURIComponent(settings?.email || "")}`,
      icon: Mail,
    },
    {
      title: "WhatsApp",
      value: settings?.whatsapp,
      href: `https://wa.me/${(settings?.whatsapp || "").replace(/\D/g, "")}`,
      icon: MessageCircle,
    },
    {
      title: "Location",
      value: settings?.location,
      icon: MapPin,
    },
  ].filter((item) => item.value);

  if (!contacts.length) return null;

  return (
    <section className="py-10 sm:py-16">
      <div className="mx-auto grid max-w-7xl gap-5 px-4 sm:grid-cols-2 lg:grid-cols-4">
        {contacts.map(({ title, value, href, icon: Icon }) => (
          <div key={title} className="min-w-0 rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm">
            <Icon className="mx-auto mb-4 text-amber-800" size={30} />

            <h3 className="mb-3 text-lg font-bold">{title}</h3>

            {href ? (
              <a
                href={href}
                className="break-words font-semibold text-amber-800 hover:underline"
              >
                {value}
              </a>
            ) : (
              <p className="break-words text-gray-700">{value}</p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
