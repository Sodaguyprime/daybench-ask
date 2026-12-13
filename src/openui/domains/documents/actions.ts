import { z } from "zod/v4";
import type { EmployeeDocument } from "@/lib/types";
import { defineHandler } from "../../define";
import { isIsoDate } from "../core/queries";

/** The fields saveDocument takes, with the file left as it is. */
const fields = (d: EmployeeDocument, expiry: string) => ({ id: d.id, employeeId: d.employeeId, type: d.type, number: d.number, expiry });

export const documentActions = {
  /** Records a renewal: a new expiry after today and after the current one. The document's file stays. */
  markDocumentRenewed: defineHandler({
    schema: z.object({ documentId: z.string(), expiry: z.string().refine(isIsoDate) }),
    run: ({ documentId, expiry }, { store, today }) => {
      const doc = store.documents.find((d) => d.id === documentId);
      if (!doc) return { ok: false, error: "No such document" };
      if (expiry <= today) return { ok: false, error: "The new expiry has to be after today" };
      if (expiry <= doc.expiry) return { ok: false, error: "The new expiry has to be later than the current one" };
      store.saveDocument(fields(doc, expiry));
      return { ok: true, undo: (ctx) => ctx.store.saveDocument(fields(doc, doc.expiry)) };
    },
  }),

  /**
   * Checks a renewal reminder can go out. It's simulated: the button opens WhatsApp to the staff
   * member with the text filled in, and this only confirms it for the toast. No data changes, so no undo.
   */
  sendDocumentReminder: defineHandler({
    schema: z.object({ documentId: z.string() }),
    run: ({ documentId }, { store }) => {
      const doc = store.documents.find((d) => d.id === documentId);
      if (!doc) return { ok: false, error: "No such document" };
      if (!store.employees.find((e) => e.id === doc.employeeId)?.phone.trim()) return { ok: false, error: "No phone number for this staff member" };
      return { ok: true };
    },
  }),
};
