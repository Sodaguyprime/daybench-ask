"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ImageUp, RotateCcw, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useFmt } from "@/lib/use-fmt";
import { BRAND_PRESETS, DEFAULT_BRAND_COLOR, readableOnWhite } from "@/lib/color";
import { WARN_DAY_OPTIONS } from "@/lib/documents";
import { BrandMark } from "@/components/app-shell";
import { Button, Card, CardHeader, Field, Input, PageHeader, Select, cx } from "@/components/ui";

export default function BusinessProfilePage() {
  const store = useStore();
  const { t } = useFmt();
  const s = store.settings;
  const [name, setName] = useState(s.businessName);
  const [custom, setCustom] = useState(s.brandColor);
  const nameDirty = name.trim() !== s.businessName;
  const customOk = readableOnWhite(custom);

  return (
    <>
      <Link href="/settings" className="mb-2 inline-flex min-h-9 items-center gap-1 text-sm font-medium text-muted hover:text-ink">
        <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden /> {t("nav.settings")}
      </Link>
      <PageHeader title={t("st.business")} subtitle={t("bp.subtitle")} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title={t("bp.identity")} />
          <div className="flex flex-col gap-5 p-5">
            <div className="flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3">
              <BrandMark name={name || s.businessName} logoUrl={store.fileUrl(s.logoPath)} />
              <span className="truncate font-display font-semibold">{name || s.businessName}</span>
            </div>

            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) store.updateSettings({ businessName: name.trim() });
              }}
            >
              <Field label={t("bp.name")} hint={t("bp.nameHint")}>
                {(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required />}
              </Field>
              <Button type="submit" className="self-start" disabled={!nameDirty || !name.trim()}>
                {nameDirty ? (
                  t("bp.save")
                ) : (
                  <>
                    <Check className="size-4" aria-hidden /> {t("bp.saved")}
                  </>
                )}
              </Button>
            </form>

            <div className="flex flex-col gap-2 border-t border-line pt-5">
              <p className="text-sm font-medium">{t("bp.logo")}</p>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface focus-within:ring-2 focus-within:ring-navy-100">
                  <ImageUp className="size-4" aria-hidden /> {t(s.logoPath ? "bp.changeLogo" : "bp.uploadLogo")}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) store.setLogo(file);
                    }}
                  />
                </label>
                {s.logoPath && (
                  <Button
                    variant="ghost"
                    className="text-muted"
                    onClick={() => store.setLogo(null)}
                  >
                    <Trash2 className="size-4" aria-hidden /> {t("bp.removeLogo")}
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted">{t("bp.logoHint")}</p>
            </div>
          </div>
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title={t("bp.colour")} />
            <div className="flex flex-col gap-4 p-5">
              <p className="text-sm text-muted">{t("bp.colourHint")}</p>
              <div className="flex flex-wrap gap-2">
                {BRAND_PRESETS.map((c) => {
                  const on = s.brandColor.toLowerCase() === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-label={c}
                      aria-pressed={on}
                      onClick={() => {
                        setCustom(c);
                        store.updateSettings({ brandColor: c });
                      }}
                      className={cx("grid size-11 place-items-center rounded-full ring-offset-2", on && "ring-2 ring-ink")}
                      style={{ backgroundColor: c }}
                    >
                      {on && <Check className="size-5 text-white" aria-hidden />}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <Field label={t("bp.custom")}>
                  {(id) => (
                    <input
                      id={id}
                      type="color"
                      value={custom}
                      onChange={(e) => {
                        setCustom(e.target.value);
                        if (readableOnWhite(e.target.value)) store.updateSettings({ brandColor: e.target.value });
                      }}
                      className="h-11 w-20 cursor-pointer rounded-lg border border-line bg-white p-1"
                    />
                  )}
                </Field>
                <span className="num pb-3 text-sm text-muted" dir="ltr">
                  {custom.toUpperCase()}
                </span>
                {s.brandColor !== DEFAULT_BRAND_COLOR && (
                  <Button
                    variant="ghost"
                    className="ms-auto"
                    onClick={() => {
                      setCustom(DEFAULT_BRAND_COLOR);
                      store.updateSettings({ brandColor: DEFAULT_BRAND_COLOR });
                    }}
                  >
                    <RotateCcw className="size-4" aria-hidden /> {t("bp.reset")}
                  </Button>
                )}
              </div>
              {!customOk && (
                <p role="alert" className="rounded-lg border border-ink px-3 py-2 text-sm">
                  {t("bp.lowContrast")}
                </p>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title={t("bp.docs")} />
            <div className="p-5">
              <Field label={t("bp.warnDays")} hint={t("bp.warnHint")}>
                {(id) => (
                  <Select id={id} value={s.docWarnDays} onChange={(e) => store.updateSettings({ docWarnDays: Number(e.target.value) })} className="sm:w-48">
                    {WARN_DAY_OPTIONS.map((n) => (
                      <option key={n} value={n}>
                        {t("bp.days", { n })}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
