// Employee document expiry rules. Pure functions: no store, no React.
import { parseDate } from "./format";
import type { DocStatus, DocType, EmployeeDocument } from "./types";

export const DOC_TYPES: DocType[] = ["passport", "visa", "residentCard", "labourCard", "healthCard", "drivingLicence", "other"];

/** Default for Settings.docWarnDays: documents expiring within this many days are flagged. */
export const EXPIRY_WARN_DAYS = 30;
export const WARN_DAY_OPTIONS = [7, 14, 30, 60, 90];

/** Whole days from `now` to `expiry` (negative once expired). */
export function daysUntil(expiry: string, now: string): number {
  return Math.round((parseDate(expiry).getTime() - parseDate(now).getTime()) / 86_400_000);
}

export function docStatus(expiry: string, now: string, warnDays = EXPIRY_WARN_DAYS): DocStatus {
  const d = daysUntil(expiry, now);
  if (d < 0) return "expired";
  return d <= warnDays ? "expiring" : "valid";
}

/** Expired or soon-expiring documents, soonest first. */
export function flaggedDocuments(docs: EmployeeDocument[], now: string, warnDays = EXPIRY_WARN_DAYS): EmployeeDocument[] {
  return docs.filter((d) => docStatus(d.expiry, now, warnDays) !== "valid").sort((a, b) => a.expiry.localeCompare(b.expiry));
}

const RANK: Record<DocStatus, number> = { expired: 2, expiring: 1, valid: 0 };

/** The most urgent status in a list, or null when there are no documents. */
export function worstStatus(statuses: DocStatus[]): DocStatus | null {
  return statuses.reduce<DocStatus | null>((w, s) => (w === null || RANK[s] > RANK[w] ? s : w), null);
}
