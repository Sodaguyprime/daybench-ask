import { customers } from "@/openui/domains/customers";
import { documents } from "@/openui/domains/documents";
import { money } from "@/openui/domains/money";
import { schedule } from "@/openui/domains/schedule";

/** The four areas with a pastel panel (BRAND.md, Signature element). */
export type Area = "sched" | "money" | "cust" | "docs";

type Domain = { extension: { components: { add: readonly { component: { name: string } }[] } } };

const DOMAINS: [Area, Domain][] = [
  ["sched", schedule],
  ["money", money],
  ["cust", customers],
  ["docs", documents],
];

// Component name → area, read from each domain's own list, so a new component joins its area by itself.
const AREA_OF = new Map(DOMAINS.flatMap(([area, d]) => d.extension.components.add.map(({ component }) => [component.name, area] as const)));

/** Which area an answer belongs to: the first domain component it uses. Null for core-only answers. */
export function answerArea(text: string): Area | null {
  for (const [, name] of text.matchAll(/\b([A-Z]\w*)\(/g)) {
    const area = AREA_OF.get(name);
    if (area) return area;
  }
  return null;
}
