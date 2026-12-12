// Links that hand off to WhatsApp and to a maps app. Pure functions.
import type { CurrencyCode } from "./types";

/** The business's home country code, taken from its currency. Used for numbers saved without one. */
const DIAL_CODE: Record<CurrencyCode, string> = { OMR: "968", AED: "971", SAR: "966", QAR: "974", KWD: "965", BHD: "973", USD: "1" };

/**
 * A phone number the way wa.me wants it: digits only, country code first.
 * "+968 9100 0001" and "0096891000001" already have one; "9100 0001" and
 * "091000001" get the business's own.
 */
export function internationalNumber(phone: string, currency: CurrencyCode): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";
  if (trimmed.startsWith("+")) return digits;
  if (digits.startsWith("00")) return digits.slice(2);
  const code = DIAL_CODE[currency];
  // Long enough to already include the country code (Gulf local numbers are 8 or 9 digits).
  if (digits.startsWith(code) && digits.length > 9) return digits;
  return code + digits.replace(/^0+/, "");
}

/** Opens a WhatsApp chat with this number, with `text` ready to send. Null when there is no usable number. */
export function whatsappLink(phone: string, currency: CurrencyCode, text = ""): string | null {
  const number = internationalNumber(phone, currency);
  if (!number) return null;
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** Opens the address in Google Maps (the maps app on a phone). */
export function mapsLink(address: string, area: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([address, area].filter(Boolean).join(", "))}`;
}
