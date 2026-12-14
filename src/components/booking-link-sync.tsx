"use client";

// S10: while the booking page is on, keeps its public snapshot up to date and pulls in
// bookings made on it. Mounted once, in the app layout. Renders only the "new booking" toast.
import { useCallback, useEffect, useRef } from "react";
import { buildSnapshot, importRequests, type BookingRequest } from "@/lib/booking-link";
import { today } from "@/lib/format";
import { useStore } from "@/lib/store";
import { useFmt } from "@/lib/use-fmt";
import type { BookingLink } from "@/lib/types";
import { Toast, useToast } from "./ask/toast";

/** How often the dashboard checks for new online bookings. */
const POLL_MS = 15_000;

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/** A fresh link: a 128-bit public token and a 256-bit owner key (D34). */
export function newBookingLink(): BookingLink {
  return { token: b64url(crypto.getRandomValues(new Uint8Array(16))), ownerKey: b64url(crypto.getRandomValues(new Uint8Array(32))) };
}

/** Turns a link off on the server. Best effort: an unreachable link expires on its own (D34). */
export function revokeBookingLink(link: BookingLink) {
  return fetch(`/api/book/${link.token}`, { method: "DELETE", headers: { Authorization: `Bearer ${link.ownerKey}` } }).catch(() => null);
}

export function BookingLinkSync() {
  const store = useStore();
  const f = useFmt();
  const { toast, show, hide } = useToast(8000);
  const link = store.settings.bookingLink;
  const snapshot = JSON.stringify(buildSnapshot(store, today()));

  // The latest values, for the sync callback, which shouldn't restart on every change.
  const latest = useRef({ store, f, snapshot });
  useEffect(() => {
    latest.current = { store, f, snapshot };
  });
  const ack = useRef<string[]>([]);
  const busy = useRef(false);

  const sync = useCallback(async () => {
    if (!link || busy.current) return;
    busy.current = true;
    try {
      const sent = ack.current;
      const res = await fetch(`/api/book/${link.token}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${link.ownerKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ snapshot: JSON.parse(latest.current.snapshot), ack: sent }),
      }).catch(() => null);
      if (!res?.ok) return;
      ack.current = ack.current.filter((id) => !sent.includes(id));
      const { requests } = (await res.json()) as { requests: BookingRequest[] };
      if (!requests.length) return;
      const { store: s, f: fmt } = latest.current;
      const added = importRequests(s, requests);
      s.importOnline(added);
      ack.current.push(...requests.map((r) => r.id));
      const first = added.bookings[0];
      if (first) {
        const name = requests.find((r) => r.id === first.id)?.name ?? "";
        show({ text: fmt.t("bl.newBooking", { name, when: `${fmt.date(first.date)}, ${fmt.time(first.startHour)}` }), ok: true });
      }
    } finally {
      busy.current = false;
    }
  }, [link, show]);

  // Publish soon after anything on the page changes (and right after importing, to acknowledge).
  useEffect(() => {
    if (!link) return;
    const timer = setTimeout(sync, 600);
    return () => clearTimeout(timer);
  }, [link, snapshot, sync]);

  // Check for new bookings regularly, and whenever the owner comes back to the tab.
  useEffect(() => {
    if (!link) return;
    const timer = setInterval(sync, POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && sync();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [link, sync]);

  return <Toast toast={toast} onClose={hide} />;
}
