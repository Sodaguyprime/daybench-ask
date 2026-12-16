import { daysUntil, docStatus, worstStatus } from "@/lib/documents";
import { addDays, startOfWeek } from "@/lib/format";
import { translate, type Lang } from "@/lib/i18n";
import type { Booking, BusinessData, DocStatus, Employee, EmployeeDocument } from "@/lib/types";
import { staffFor } from "../schedule/queries";

type Data = Pick<BusinessData, "settings" | "employees" | "services" | "customers" | "documents" | "bookings">;

export type DocRow = { doc: EmployeeDocument; employee: Employee; days: number; status: DocStatus };
export type DocGroups = Record<DocStatus, DocRow[]>;

/** Documents as rows with their status (using the business's warning days), soonest expiry first. */
function rows(data: Data, people: Employee[], today: string): DocRow[] {
  return people
    .flatMap((employee) =>
      data.documents
        .filter((d) => d.employeeId === employee.id)
        .map((doc) => ({ doc, employee, days: daysUntil(doc.expiry, today), status: docStatus(doc.expiry, today, data.settings.docWarnDays) })),
    )
    .sort((a, b) => a.days - b.days);
}

/** Every document of the staff named (everyone when none), grouped by expired, expiring and valid. Null for an unknown alias. */
export function documentGroups(data: Data, today: string, staff?: string[] | null): DocGroups | null {
  const people = staffFor(data, staff);
  if (!people) return null;
  const all = rows(data, people, today);
  return { expired: all.filter((r) => r.status === "expired"), expiring: all.filter((r) => r.status === "expiring"), valid: all.filter((r) => r.status === "valid") };
}

export type StaffSummary = { employee: Employee; documents: DocRow[]; worst: DocStatus | null; weekJobs: Booking[] };

/** One staff member: their documents (soonest expiry first), worst status, and this week's live jobs. Null for an unknown alias. */
export function staffSummary(data: Data, alias: string, today: string): StaffSummary | null {
  if (!alias) return null;
  const people = staffFor(data, [alias]);
  if (!people) return null;
  const [employee] = people;
  const documents = rows(data, people, today);
  const from = startOfWeek(today);
  const to = addDays(from, 6);
  const weekJobs = data.bookings
    .filter((b) => b.status !== "cancelled" && b.date >= from && b.date <= to && (b.employeeIds.length === 0 || b.employeeIds.includes(employee.id)))
    .sort((a, b) => a.date.localeCompare(b.date) || a.startHour - b.startHour);
  return { employee, documents, worst: worstStatus(documents.map((r) => r.status)), weekJobs };
}

/** The WhatsApp message asking a staff member to renew a document. Takes text already formatted for the owner's language. */
export function docReminderText(lang: Lang, { expired, ...r }: { name: string; document: string; when: string; business: string; expired?: boolean }): string {
  return translate(lang, expired ? "gen.docReminderExpired" : "gen.docReminder", r);
}
