"use client";

import { useState } from "react";
import { Camera, FileText, Pencil, Phone, Plus, Trash2, TriangleAlert } from "lucide-react";
import { staffTone } from "@/lib/color";
import { useStore } from "@/lib/store";
import { useFmt } from "@/lib/use-fmt";
import { initials, today } from "@/lib/format";
import { DOC_TYPES, docStatus, flaggedDocuments, worstStatus } from "@/lib/documents";
import type { DocType, Employee, EmployeeDocument } from "@/lib/types";
import { Button, Card, CardHeader, ConfirmDialog, DocBadge, Empty, Field, Input, Modal, PageHeader, Select, cx } from "@/components/ui";

function Avatar({ e, size = "md" }: { e: Employee; size?: "md" | "lg" }) {
  const store = useStore();
  const photoUrl = store.fileUrl(e.photoPath);
  const employees = store.employees;
  const cls = size === "lg" ? "size-20 text-2xl" : "size-12 text-base";
  if (photoUrl)
    // eslint-disable-next-line @next/next/no-img-element -- signed Storage URLs expire; next/image would cache them
    return <img src={photoUrl} alt="" className={cx("shrink-0 rounded-full object-cover", cls)} />;
  return (
    <span aria-hidden className={cx("grid shrink-0 place-items-center rounded-full font-semibold text-ink", staffTone(e.id, employees).fill, cls)}>
      {initials(e.name)}
    </span>
  );
}

export default function TeamPage() {
  const store = useStore();
  const f = useFmt();
  const { t } = f;
  const now = today();
  const warn = store.settings.docWarnDays;
  const [addOpen, setAddOpen] = useState(false);
  const [viewId, setViewId] = useState<string | null>(null);

  const docsOf = (id: string) => store.documents.filter((d) => d.employeeId === id);
  const flagged = flaggedDocuments(store.documents, now, warn);
  const viewing = store.employees.find((e) => e.id === viewId);

  return (
    <>
      <PageHeader
        title={t("nav.team")}
        subtitle={t("tm.subtitle", { n: warn })}
        action={
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="size-4" aria-hidden /> {t("tm.add")}
          </Button>
        }
      />

      {flagged.length > 0 && (
        <Card className="mb-6 border-ink">
          <div className="flex items-center gap-2 border-b border-line px-5 py-3">
            <TriangleAlert className="size-5" aria-hidden />
            <h2 className="text-base font-medium">{t("tm.alertTitle")}</h2>
          </div>
          <ul className="divide-y divide-line">
            {flagged.map((d) => {
              const e = store.employees.find((x) => x.id === d.employeeId);
              if (!e) return null;
              return (
                <li key={d.id}>
                  <button type="button" onClick={() => setViewId(e.id)} className="flex min-h-12 w-full items-center justify-between gap-3 px-5 py-2 text-start text-sm hover:bg-fill">
                    <span>{t("tm.alertLine", { name: e.name, doc: t(`doc.${d.type}`), when: f.expiryWhen(d.expiry, now) })}</span>
                    <DocBadge status={docStatus(d.expiry, now, warn)} />
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {store.employees.length === 0 ? (
        <Card>
          <Empty
            title={t("tm.emptyTitle")}
            text={t("tm.emptyText")}
            action={
              <Button onClick={() => setAddOpen(true)}>
                <Plus className="size-4" aria-hidden /> {t("tm.add")}
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {store.employees.map((e) => {
            const docs = docsOf(e.id);
            const worst = worstStatus(docs.map((d) => docStatus(d.expiry, now, warn)));
            return (
              <button type="button" key={e.id} onClick={() => setViewId(e.id)} className="flex items-center gap-4 rounded-xl border border-line bg-white p-4 text-start hover:border-navy-300">
                <Avatar e={e} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{e.name}</p>
                  <p className="truncate text-sm text-muted">{e.role || "—"}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                    <span className="num">{t("tm.docCount", { n: docs.length })}</span>
                    {worst && <DocBadge status={worst} />}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <Modal open={!!viewing} onClose={() => setViewId(null)} title={t("tm.detail")} wide>
        {viewing && <EmployeeDetail key={viewing.id} e={viewing} docs={docsOf(viewing.id)} now={now} onRemoved={() => setViewId(null)} />}
      </Modal>
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title={t("tm.add")}>
        {addOpen && <EmployeeForm onDone={() => setAddOpen(false)} />}
      </Modal>
    </>
  );
}

function EmployeeDetail({ e, docs, now, onRemoved }: { e: Employee; docs: EmployeeDocument[]; now: string; onRemoved: () => void }) {
  const store = useStore();
  const f = useFmt();
  const { t } = f;
  const warn = store.settings.docWarnDays;
  // null = list, "new" = add form, otherwise the id of the document being edited
  const [editing, setEditing] = useState<string | null>(null);
  const [editingPerson, setEditingPerson] = useState(false);
  const [removing, setRemoving] = useState<"person" | EmployeeDocument | null>(null);
  const sorted = [...docs].sort((a, b) => a.expiry.localeCompare(b.expiry));
  const upcoming = store.bookings.filter((b) => b.status === "scheduled" && b.date >= now && b.employeeIds.includes(e.id)).length;

  if (editingPerson) return <EmployeeForm employee={e} onDone={() => setEditingPerson(false)} />;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <Avatar e={e} size="lg" />
        <div className="min-w-0">
          <p className="font-display text-xl font-semibold">{e.name}</p>
          {e.role && <p className="text-sm text-muted">{e.role}</p>}
          {e.phone && (
            <a href={`tel:${e.phone.replace(/\s/g, "")}`} className="mt-1 inline-flex items-center gap-2 text-sm text-navy hover:underline">
              <Phone className="size-4" aria-hidden /> <span dir="ltr">{e.phone}</span>
            </a>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setEditingPerson(true)}>
          <Pencil className="size-4" aria-hidden /> {t("common.edit")}
        </Button>
        <label className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium focus-within:ring-2 focus-within:ring-navy-100 hover:bg-fill">
          <Camera className="size-4" aria-hidden /> {t(e.photoPath ? "tm.changePhoto" : "tm.addPhoto")}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(ev) => {
              const file = ev.target.files?.[0];
              if (file) store.setEmployeePhoto(e.id, file);
            }}
          />
        </label>
        {e.photoPath && (
          <Button variant="ghost" className="text-muted" onClick={() => store.setEmployeePhoto(e.id, null)}>
            <Trash2 className="size-4" aria-hidden /> {t("tm.removePhoto")}
          </Button>
        )}
      </div>

      <Card>
        <CardHeader
          title={t("tm.docs")}
          action={
            editing === null && (
              <Button variant="secondary" className="min-h-11" onClick={() => setEditing("new")}>
                <Plus className="size-4" aria-hidden /> {t("tm.addDoc")}
              </Button>
            )
          }
        />
        {editing !== null ? (
          <div className="p-5">
            <DocumentForm employeeId={e.id} doc={docs.find((d) => d.id === editing)} onDone={() => setEditing(null)} />
          </div>
        ) : sorted.length === 0 ? (
          <Empty title={t("tm.noDocs")} text={t("tm.noDocsText")} />
        ) : (
          <ul className="divide-y divide-line">
            {sorted.map((d) => (
              <li key={d.id} className="flex flex-col gap-2 px-5 py-3 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{t(`doc.${d.type}`)}</p>
                    {d.number && (
                      <p className="num text-muted" dir="ltr">
                        {d.number}
                      </p>
                    )}
                  </div>
                  <DocBadge status={docStatus(d.expiry, now, warn)} />
                </div>
                <p className="text-muted">
                  {t("tm.expires", { date: f.date(d.expiry, { day: "numeric", month: "short", year: "numeric" }) })} · {f.expiryWhen(d.expiry, now)}
                </p>
                <div className="-ms-2 flex flex-wrap gap-1">
                  {d.filePath && (
                    <Button variant="ghost" className="min-h-11 px-2 text-navy" onClick={() => store.openFile(d.filePath!)}>
                      <FileText className="size-4" aria-hidden /> {t("tm.viewFile")}
                    </Button>
                  )}
                  <Button variant="ghost" className="min-h-11 px-2" onClick={() => setEditing(d.id)}>
                    <Pencil className="size-4" aria-hidden /> {t("common.edit")}
                  </Button>
                  <Button variant="ghost" className="min-h-11 px-2 text-muted" onClick={() => setRemoving(d)}>
                    <Trash2 className="size-4" aria-hidden /> {t("common.remove")}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Button variant="ghost" className="self-start text-muted" onClick={() => setRemoving("person")}>
        <Trash2 className="size-4" aria-hidden /> {t("tm.removePerson")}
      </Button>

      <ConfirmDialog
        open={removing === "person"}
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          onRemoved();
          store.removeEmployee(e.id);
        }}
        title={t("tm.removeTitle", { name: e.name })}
        text={upcoming > 0 ? `${t("tm.removeText")} ${t("tm.removeUpcoming", { n: upcoming })}` : t("tm.removeText")}
        confirmLabel={t("tm.removePerson")}
      />
      <ConfirmDialog
        open={!!removing && removing !== "person"}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && removing !== "person" && store.removeDocument(removing.id)}
        title={t("tm.removeDocTitle")}
        text={t("tm.removeDocText")}
        confirmLabel={t("common.remove")}
      />
    </div>
  );
}

function DocumentForm({ employeeId, doc, onDone }: { employeeId: string; doc?: EmployeeDocument; onDone: () => void }) {
  const store = useStore();
  const { t } = useFmt();
  const [type, setType] = useState<DocType>(doc?.type ?? "passport");
  const [number, setNumber] = useState(doc?.number ?? "");
  const [expiry, setExpiry] = useState(doc?.expiry ?? "");
  const [file, setFile] = useState<File | undefined>();
  const tooBig = !!file && file.size > MAX_FILE;

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!expiry || tooBig) return;
        store.saveDocument({ id: doc?.id, employeeId, type, number: number.trim(), expiry }, file);
        onDone();
      }}
    >
      <Field label={t("tm.docType")}>
        {(id) => (
          <Select id={id} value={type} onChange={(e) => setType(e.target.value as DocType)}>
            {DOC_TYPES.map((d) => (
              <option key={d} value={d}>
                {t(`doc.${d}`)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("tm.docNumber")}>{(id) => <Input id={id} dir="ltr" value={number} onChange={(e) => setNumber(e.target.value)} autoComplete="off" />}</Field>
        <Field label={t("tm.expiry")}>{(id) => <Input id={id} type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} required />}</Field>
      </div>
      <Field label={t("tm.file")} hint={doc?.fileName && !file ? t("tm.fileKeep", { name: doc.fileName }) : t("tm.fileHint")}>
        {(id) => <Input id={id} type="file" accept="image/*,application/pdf" className="py-2" onChange={(e) => setFile(e.target.files?.[0])} />}
      </Field>
      {tooBig && (
        <p role="alert" className="rounded-lg border border-ink px-3 py-2 text-sm">
          {t("tm.fileTooBig")}
        </p>
      )}
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button type="button" variant="secondary" onClick={onDone}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={tooBig}>
          {t("tm.saveDoc")}
        </Button>
      </div>
    </form>
  );
}

const MAX_FILE = 10 * 1024 * 1024; // the bucket's limit

/** Add an employee, or with `employee` set, change their details. */
function EmployeeForm({ employee, onDone }: { employee?: Employee; onDone: () => void }) {
  const store = useStore();
  const { t } = useFmt();
  const [v, setV] = useState({ name: employee?.name ?? "", phone: employee?.phone ?? "", role: employee?.role ?? "" });
  const [photo, setPhoto] = useState<File | undefined>();
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!v.name.trim()) return;
        const clean = { name: v.name.trim(), phone: v.phone.trim(), role: v.role.trim() };
        if (employee) store.updateEmployee(employee.id, clean);
        else store.addEmployee(clean, photo);
        onDone();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("bf.name")}>{(id) => <Input id={id} value={v.name} onChange={set("name")} autoComplete="off" required />}</Field>
        <Field label={t("tm.phone")}>{(id) => <Input id={id} type="tel" dir="ltr" value={v.phone} onChange={set("phone")} autoComplete="off" />}</Field>
        <Field label={t("tm.role")}>{(id) => <Input id={id} value={v.role} onChange={set("role")} placeholder={t("tm.rolePh")} />}</Field>
        {!employee && (
          <Field label={t("tm.photo")}>
            {(id) => <Input id={id} type="file" accept="image/*" className="py-2" onChange={(e) => setPhoto(e.target.files?.[0])} />}
          </Field>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button type="button" variant="secondary" onClick={onDone}>
          {t("common.cancel")}
        </Button>
        <Button type="submit">{t(employee ? "common.saveChanges" : "tm.save")}</Button>
      </div>
    </form>
  );
}
