"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, Download, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { BrandMark } from "@/components/app-shell";
import { downloadCsv } from "@/lib/export";
import { CURRENCIES, fromAmountInput, toAmountInput, today } from "@/lib/format";
import { useFmt } from "@/lib/use-fmt";
import type { ThemePref } from "@/lib/theme";
import { useTheme } from "@/lib/use-theme";
import type { CurrencyCode, Numerals, Service } from "@/lib/types";
import { Money } from "@/components/money";
import { BookingLinkSettings } from "@/components/booking-link-settings";
import { Button, Card, CardHeader, ConfirmDialog, Empty, Field, Input, Modal, PageHeader, Select, Tabs, cx } from "@/components/ui";

const HOURS = Array.from({ length: 19 }, (_, i) => 5 + i); // 5:00 – 23:00
const CODES = Object.keys(CURRENCIES) as CurrencyCode[];
// 8 Nov 2026 is a Sunday: used only to get translated weekday names.
const SUNDAY = new Date(2026, 10, 8);

export default function SettingsPage() {
  const store = useStore();
  const theme = useTheme();
  const f = useFmt();
  const { t } = f;
  const s = store.settings;
  const [target, setTarget] = useState(toAmountInput(s.monthlyTarget, s.currency));
  // undefined = closed, null = adding, otherwise the service being edited
  const [svc, setSvc] = useState<Service | null | undefined>(undefined);
  const [removing, setRemoving] = useState<Service | null>(null);
  const dayName = (i: number) => new Date(SUNDAY.getFullYear(), SUNDAY.getMonth(), SUNDAY.getDate() + i).toLocaleDateString(f.locale, { weekday: "short" });
  const targetSaved = fromAmountInput(target) === s.monthlyTarget;
  const removingUsed = !!removing && store.bookings.some((b) => b.serviceId === removing.id);

  return (
    <>
      <PageHeader title={t("nav.settings")} subtitle={t("st.subtitle")} />
      <Link href="/app/settings/business" className="mb-6 flex items-center gap-4 rounded-xl border border-line bg-white p-5 hover:border-navy-300">
        <BrandMark name={s.businessName} logoUrl={store.fileUrl(s.logoPath)} />
        <div className="min-w-0 flex-1">
          <p className="font-medium">{t("st.business")}</p>
          <p className="truncate text-sm text-muted">{t("st.businessHint")}</p>
        </div>
        <ChevronRight className="size-5 shrink-0 text-muted rtl:rotate-180" aria-hidden />
      </Link>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <Card>
            <div id="services" className="scroll-mt-20" />
            <CardHeader
              title={t("st.services")}
              action={
                <Button variant="secondary" className="min-h-11" onClick={() => setSvc(null)}>
                  <Plus className="size-4" aria-hidden /> {t("st.addBtn")}
                </Button>
              }
            />
            {store.services.length === 0 ? (
              <Empty title={t("st.noServices")} text={t("st.noServicesText")} />
            ) : (
              <ul className="divide-y divide-line">
                {store.services.map((x) => (
                  <li key={x.id} className="flex items-center gap-2 py-2 ps-5 pe-2 text-sm">
                    <div className={cx("min-w-0 flex-1", !x.active && "text-muted")}>
                      <p className="truncate font-medium">
                        {x.name}
                        {!x.active && <span className="ms-2 rounded-full border border-line px-2 py-0.5 text-xs font-normal">{t("st.hidden")}</span>}
                      </p>
                      <p className="flex flex-wrap items-baseline gap-x-1.5 text-muted">
                        <Money value={x.price} /> {x.pricing === "hourly" ? t("bf.perHour") : t("bf.fixed")} · {t(x.pricing === "hourly" ? "st.min" : "st.usual", { n: x.minHours })}
                      </p>
                    </div>
                    {x.active ? (
                      <>
                        <IconButton label={t("common.edit")} onClick={() => setSvc(x)}>
                          <Pencil className="size-4" aria-hidden />
                        </IconButton>
                        <IconButton label={t("common.remove")} onClick={() => setRemoving(x)}>
                          <Trash2 className="size-4" aria-hidden />
                        </IconButton>
                      </>
                    ) : (
                      <Button variant="ghost" className="min-h-11 px-2 text-navy" onClick={() => store.updateService(x.id, { active: true })}>
                        <RotateCcw className="size-4" aria-hidden /> {t("st.restore")}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title={t("st.working")} />
            <div className="flex flex-col gap-5 p-5">
              <fieldset>
                <legend className="mb-2 text-sm font-medium">{t("st.weekDays")}</legend>
                <div className="flex flex-wrap gap-2">
                  {s.workingDays.map((on, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={on}
                      onClick={() => store.updateSettings({ workingDays: s.workingDays.map((v, j) => (j === i ? !v : v)) })}
                      className={cx(
                        "min-h-11 min-w-14 rounded-lg border px-2 text-sm font-medium",
                        on ? "border-navy bg-navy text-white" : "border-line bg-white text-muted hover:bg-fill",
                      )}
                    >
                      {dayName(i)}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="grid grid-cols-2 gap-4">
                <Field label={t("st.start")}>
                  {(id) => (
                    <Select id={id} value={s.dayStart} onChange={(e) => store.updateSettings({ dayStart: Number(e.target.value) })}>
                      {HOURS.filter((h) => h < s.dayEnd).map((h) => (
                        <option key={h} value={h}>
                          {f.time(h)}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
                <Field label={t("st.finish")}>
                  {(id) => (
                    <Select id={id} value={s.dayEnd} onChange={(e) => store.updateSettings({ dayEnd: Number(e.target.value) })}>
                      {HOURS.filter((h) => h > s.dayStart).map((h) => (
                        <option key={h} value={h}>
                          {f.time(h)}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
              </div>
              <p className="text-sm text-muted">{t("st.daysOffHint")}</p>
            </div>
          </Card>
          <BookingLinkSettings />
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title={t("st.prefs")} />
            <div className="flex flex-col divide-y divide-line">
              <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                <div>
                  <p id="lang-label" className="text-sm font-medium">
                    {t("st.language")}
                  </p>
                  <p className="text-sm text-muted">{t("st.languageHint")}</p>
                </div>
                <Tabs
                  labelledBy="lang-label"
                  value={s.lang}
                  onChange={(lang) => store.updateSettings({ lang })}
                  options={[
                    { value: "en", label: "English" },
                    { value: "ar", label: "العربية" },
                  ]}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                <div>
                  <p id="theme-label" className="text-sm font-medium">
                    {t("st.theme")}
                  </p>
                  <p className="text-sm text-muted">{t("st.themeHint")}</p>
                </div>
                <Tabs<ThemePref>
                  labelledBy="theme-label"
                  value={theme.pref}
                  onChange={theme.setPref}
                  options={[
                    { value: "system", label: t("theme.system") },
                    { value: "light", label: t("theme.light") },
                    { value: "dark", label: t("theme.dark") },
                  ]}
                />
              </div>
              {s.lang === "ar" && (
                <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                  <div>
                    <p id="numerals-label" className="text-sm font-medium">
                      {t("st.numerals")}
                    </p>
                    <p className="text-sm text-muted">{t("st.numeralsHint")}</p>
                  </div>
                  <Tabs<Numerals>
                    labelledBy="numerals-label"
                    value={s.numerals}
                    onChange={(numerals) => store.updateSettings({ numerals })}
                    options={[
                      { value: "latn", label: "123" },
                      { value: "arab", label: "١٢٣" },
                    ]}
                  />
                </div>
              )}
              <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex-1">
                  <Field label={t("st.currency")} hint={t("st.currencyHint")}>
                    {(id) => (
                      <Select
                        id={id}
                        value={s.currency}
                        onChange={(e) => {
                          const currency = e.target.value as CurrencyCode;
                          store.updateSettings({ currency });
                          setTarget(toAmountInput(s.monthlyTarget, currency));
                        }}
                      >
                        {CODES.map((c) => (
                          <option key={c} value={c}>
                            {t(`cur.${c}`)} ({c})
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                </div>
                <p className="rounded-lg bg-surface px-4 py-2.5 text-lg font-semibold" aria-live="polite">
                  <Money value={1250500} />
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title={t("st.goal")} />
            <form
              className="flex flex-col gap-3 p-5"
              onSubmit={(e) => {
                e.preventDefault();
                store.updateSettings({ monthlyTarget: fromAmountInput(target) });
              }}
            >
              <Field label={t("st.goalLabel", { cur: f.currency })} hint={t("st.goalHint")}>
                {(id) => <Input id={id} dir="ltr" className="num" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} />}
              </Field>
              <Button type="submit" className="self-start" disabled={targetSaved}>
                {targetSaved ? (
                  <>
                    <Check className="size-4" aria-hidden /> {t("bp.saved")}
                  </>
                ) : (
                  t("st.saveGoal")
                )}
              </Button>
            </form>
          </Card>

          <ExportCard />
        </div>
      </div>

      <Modal open={svc !== undefined} onClose={() => setSvc(undefined)} title={t(svc ? "st.editService" : "st.addService")}>
        {svc !== undefined && <ServiceForm key={svc?.id ?? "new"} service={svc} onDone={() => setSvc(undefined)} />}
      </Modal>
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && store.removeService(removing.id)}
        title={t("st.removeService", { name: removing?.name ?? "" })}
        text={t(removingUsed ? "st.removeServiceUsed" : "st.removeServiceText")}
        confirmLabel={t("common.remove")}
      />
    </>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="press grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-fill hover:text-ink">
      {children}
    </button>
  );
}

/** Add a service, or with `service` set, change one. */
function ServiceForm({ service, onDone }: { service: Service | null; onDone: () => void }) {
  const store = useStore();
  const f = useFmt();
  const { t } = f;
  const [v, setV] = useState({
    name: service?.name ?? "",
    pricing: service?.pricing ?? ("hourly" as Service["pricing"]),
    price: service ? toAmountInput(service.price, f.currency) : "",
    minHours: String(service?.minHours ?? 2),
  });
  const price = fromAmountInput(v.price);
  const minHours = Number(v.minHours);
  const valid = !!v.name.trim() && price > 0 && minHours > 0;

  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        const saved = { name: v.name.trim(), pricing: v.pricing, price, minHours };
        if (service) store.updateService(service.id, saved);
        else store.addService(saved);
        onDone();
      }}
    >
      <div className="sm:col-span-2">
        <Field label={t("st.serviceName")}>{(id) => <Input id={id} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder={t("st.namePh")} maxLength={60} required />}</Field>
      </div>
      <Field label={t("st.charged")}>
        {(id) => (
          <Select id={id} value={v.pricing} onChange={(e) => setV({ ...v, pricing: e.target.value as Service["pricing"] })}>
            <option value="hourly">{t("st.perHour")}</option>
            <option value="fixed">{t("st.fixedPrice")}</option>
          </Select>
        )}
      </Field>
      <Field label={t(v.pricing === "hourly" ? "st.pricePerHour" : "st.price", { cur: f.currency })}>
        {(id) => <Input id={id} dir="ltr" className="num" inputMode="decimal" value={v.price} onChange={(e) => setV({ ...v, price: e.target.value })} placeholder="0" required />}
      </Field>
      <div className="sm:col-span-2">
        <Field label={t(v.pricing === "hourly" ? "st.minHours" : "st.usualHours")} hint={t("st.hoursHint")}>
          {(id) => <Input id={id} type="number" inputMode="decimal" min={0.5} max={16} step={0.5} value={v.minHours} onChange={(e) => setV({ ...v, minHours: e.target.value })} className="sm:w-40" required />}
        </Field>
      </div>
      {service && <p className="text-sm text-muted sm:col-span-2">{t("st.priceNote")}</p>}
      <div className="flex justify-end gap-2 border-t border-line pt-4 sm:col-span-2">
        <Button type="button" variant="secondary" onClick={onDone}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={!valid}>
          {t(service ? "common.saveChanges" : "st.addBtn")}
        </Button>
      </div>
    </form>
  );
}

/** Spreadsheet downloads of everything the business has recorded. */
function ExportCard() {
  const store = useStore();
  const f = useFmt();
  const { t } = f;
  const money = (v: number) => toAmountInput(v, f.currency);
  const stamp = today();

  const files = {
    bookings: () => [
      [t("bk.colDate"), t("bf.start"), t("bf.hours"), t("bk.colCustomer"), t("bf.phone"), t("cu.area"), t("bk.colService"), t("bd.team"), t("bk.colStatus"), t("bd.price"), t("bd.paid"), t("bd.left"), t("cu.notes")],
      ...[...store.bookings]
        .sort((a, b) => a.date.localeCompare(b.date) || a.startHour - b.startHour)
        .map((b) => {
          const c = store.customer(b.customerId);
          const hh = `${String(Math.floor(b.startHour)).padStart(2, "0")}:${String(Math.round((b.startHour % 1) * 60)).padStart(2, "0")}`;
          const crew = b.employeeIds.map((id) => store.employee(id)?.name).filter(Boolean).join(" / ");
          return [b.date, hh, b.hours, c?.name ?? "", c?.phone ?? "", c?.area ?? "", store.service(b.serviceId)?.name ?? "", crew, t(`status.${b.status}`), money(b.price), money(store.paidFor(b.id)), money(store.owedFor(b)), b.notes];
        }),
    ],
    customers: () => [
      [t("bf.name"), t("bf.phone"), t("cu.area"), t("cu.address"), t("cu.notes")],
      ...store.customers.map((c) => [c.name, c.phone, c.area, c.address, c.notes]),
    ],
    payments: () => [
      [t("mo.date"), t("bk.colCustomer"), t("bd.amount", { cur: f.currency }), t("bd.method")],
      ...[...store.payments]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((p) => {
          const b = store.bookings.find((x) => x.id === p.bookingId);
          return [p.date, (b && store.customer(b.customerId)?.name) ?? "", money(p.amount), t(`method.${p.method}`)];
        }),
    ],
    expenses: () => [
      [t("mo.date"), t("mo.category"), t("mo.amount", { cur: f.currency }), t("ex.note")],
      ...[...store.expenses].sort((a, b) => a.date.localeCompare(b.date)).map((e) => [e.date, e.category, money(e.amount), e.note]),
    ],
  };

  return (
    <Card>
      <CardHeader title={t("ex.title")} />
      <div className="flex flex-col gap-4 p-5 text-sm">
        <p className="text-muted">{t("ex.text")}</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(files) as (keyof typeof files)[]).map((k) => (
            <Button key={k} variant="secondary" onClick={() => downloadCsv(`${k}-${stamp}.csv`, files[k]())}>
              <Download className="size-4" aria-hidden /> {t(`ex.${k}`)}
            </Button>
          ))}
        </div>
      </div>
    </Card>
  );
}
