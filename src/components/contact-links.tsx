"use client";

import { MapPin, MessageCircle, Phone } from "lucide-react";
import { mapsLink, whatsappLink } from "@/lib/contact";
import { useFmt } from "@/lib/use-fmt";
import type { Customer } from "@/lib/types";
import { cx } from "./ui";

const pill = "inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-white px-3.5 text-sm font-medium hover:bg-surface";

/** Call, WhatsApp and directions for a customer, plus their standing notes. */
export function ContactLinks({ customer: c, message, className }: { customer: Customer; message?: string; className?: string }) {
  const { t, currency } = useFmt();
  const wa = whatsappLink(c.phone, currency, message);
  const place = [c.address, c.area].filter(Boolean).join(t("common.listComma"));
  return (
    <div className={cx("flex flex-col gap-3 text-sm", className)}>
      <div className="flex flex-wrap gap-2">
        {c.phone && (
          <a href={`tel:${c.phone.replace(/\s/g, "")}`} className={pill}>
            <Phone className="size-4" aria-hidden /> <span dir="ltr">{c.phone}</span>
          </a>
        )}
        {wa && (
          <a href={wa} target="_blank" rel="noreferrer" className={pill}>
            <MessageCircle className="size-4" aria-hidden /> {t("common.whatsapp")}
          </a>
        )}
      </div>
      {place && (
        <a href={mapsLink(c.address, c.area)} target="_blank" rel="noreferrer" className="inline-flex items-start gap-2 text-navy underline-offset-2 hover:underline">
          <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden /> <span dir="auto">{place}</span>
        </a>
      )}
      {/* dir="auto": an English note in the Arabic layout (or the other way round) still reads correctly. */}
      {c.notes && (
        <p dir="auto" className="rounded-lg bg-navy-50 px-3 py-2 text-navy">
          {c.notes}
        </p>
      )}
    </div>
  );
}
