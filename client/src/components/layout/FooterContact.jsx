"use client";

import Link from "next/link";
import { Phone, Mail, MapPin, MessageCircle } from "lucide-react";
import useBusinessSettings from "../../hooks/useBusinessSettings";

export default function FooterContact() {
  const settings = useBusinessSettings();

  return (
    <div>
      <h3 className="mb-5 text-lg font-semibold text-white">
        Contact
      </h3>

      <div className="space-y-3 text-gray-300">
        {settings?.phone && (
          <a
            href={`tel:${settings.phone}`}
            className="flex items-start gap-2 hover:text-white"
          >
            <Phone size={18} className="shrink-0" />
            <span>{settings.phone}</span>
          </a>
        )}

        {settings?.email && (
          <a
            href={`mailto:${encodeURIComponent(settings.email)}`}
            className="flex items-start gap-2 hover:text-white"
          >
            <Mail size={18} className="shrink-0" />
            <span className="min-w-0 break-words">{settings.email}</span>
          </a>
        )}

        {settings?.whatsapp && (
          <a
            href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`}
            className="flex items-start gap-2 hover:text-white"
          >
            <MessageCircle size={18} className="shrink-0" />
            <span>WhatsApp</span>
          </a>
        )}

        {settings?.location && (
          <p className="flex items-start gap-2">
            <MapPin size={18} className="shrink-0" />
            <span>{settings.location}</span>
          </p>
        )}

        <Link href="/contact" className="inline-block hover:underline">
          Contact Us
        </Link>
      </div>
    </div>
  );
}
