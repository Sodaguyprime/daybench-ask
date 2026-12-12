import { parseDate } from "@/lib/format";
import type { BusinessData } from "@/lib/types";

/** Most characters the index may use for a business the size of the demo (about 40 customers). */
export const CONTEXT_BUDGET = 2500;

type Data = Pick<BusinessData, "settings" | "employees" | "services" | "customers">;

// Short aliases keep the prompt small and are hard to miscopy. They are the 1-based
// position in the store's arrays, which only ever grow at the end, so they stay stable.
const LISTS = { s: "employees", v: "services", c: "customers" } as const;

/** The compact index sent with every question so the model can turn names into ids. */
export function buildContext(data: Data, today: string, lang: "en" | "ar"): string {
  const weekday = parseDate(today).toLocaleDateString("en-US", { weekday: "long" });
  const staff = data.employees.map((e, i) => `s${i + 1} ${e.name}${e.role ? ` (${e.role})` : ""}`);
  const services = data.services.flatMap((v, i) => (v.active ? [`v${i + 1} ${v.name}`] : []));
  const customers = data.customers.map((c, i) => `c${i + 1} ${c.name}`);
  return [
    `business: ${data.settings.businessName}`,
    `today: ${today} (${weekday})`,
    `currency: ${data.settings.currency}`,
    `lang: ${lang}`,
    `staff: ${staff.join(", ")}`,
    `services: ${services.join(", ")}`,
    `customers: ${customers.join(", ")}`,
  ].join("\n");
}

/** Turns an alias the model wrote ("s4", "v3", "c12") into the record's real id, or null. */
export function resolveAlias(data: Data, alias: string): string | null {
  const m = /^([svc])([1-9]\d*)$/.exec(alias);
  if (!m) return null;
  return data[LISTS[m[1] as keyof typeof LISTS]][Number(m[2]) - 1]?.id ?? null;
}
