"use client";

// S10: the Settings card for the online booking page and its per-day limit (D35).
import { useState } from "react";
import { Check, Copy, ExternalLink, Minus, Plus, RefreshCw } from "lucide-react";
import { useStore } from "@/lib/store";
import { useFmt } from "@/lib/use-fmt";
import { Button, Card, CardHeader, Input } from "./ui";
import { newBookingLink, revokeBookingLink } from "./booking-link-sync";

const MAX_PER_DAY = 100;

export function BookingLinkSettings() {
  const store = useStore();
  const { t, n } = useFmt();
  const link = store.settings.bookingLink;
  const perDay = store.settings.maxBookingsPerDay ?? 0;
  const [copied, setCopied] = useState(false);
  const url = link ? `${window.location.origin}/book/${link.token}` : "";
  const setPerDay = (v: number) => store.updateSettings({ maxBookingsPerDay: Math.min(MAX_PER_DAY, Math.max(0, v)) });

  return (
    <Card>
      <CardHeader title={t("bl.title")} />
      <div className="flex flex-col gap-5 p-4 sm:p-6">
        <p className="text-sm text-muted">{t("bl.hint")}</p>

        {!link ? (
          <Button className="self-start" onClick={() => store.updateSettings({ bookingLink: newBookingLink() })}>
            {t("bl.turnOn")}
          </Button>
        ) : (
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">{t("bl.link")}</span>
              <Input readOnly value={url} dir="ltr" onFocus={(e) => e.currentTarget.select()} className="num text-sm" />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => {
                  navigator.clipboard?.writeText(url).then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  });
                }}
              >
                {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                {t(copied ? "bl.copied" : "bl.copy")}
              </Button>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-medium text-ink shadow-soft hover:bg-fill"
              >
                <ExternalLink className="size-4" aria-hidden /> {t("bl.open")}
              </a>
              <Button
                variant="ghost"
                onClick={() => {
                  revokeBookingLink(link);
                  store.updateSettings({ bookingLink: newBookingLink() });
                }}
              >
                <RefreshCw className="size-4" aria-hidden /> {t("bl.newLink")}
              </Button>
              <Button
                variant="ghost"
                className="text-muted"
                onClick={() => {
                  revokeBookingLink(link);
                  store.updateSettings({ bookingLink: null });
                }}
              >
                {t("bl.turnOff")}
              </Button>
            </div>
            <p className="text-xs text-muted">{t("bl.newLinkHint")}</p>
          </div>
        )}

        <div className="flex flex-col gap-2 border-t border-line pt-5">
          <p className="text-sm font-medium" id="bl-per-day">
            {t("bl.perDay")}
          </p>
          <div className="flex items-center gap-3" role="group" aria-labelledby="bl-per-day">
            <Button variant="secondary" className="size-11 px-0" aria-label={t("bl.fewer")} disabled={perDay <= 0} onClick={() => setPerDay(perDay - 1)}>
              <Minus className="size-4 shrink-0" aria-hidden />
            </Button>
            <output aria-live="polite" className="num min-w-20 text-center text-lg font-medium">
              {perDay === 0 ? t("bl.noLimit") : n(perDay)}
            </output>
            <Button variant="secondary" className="size-11 px-0" aria-label={t("bl.more")} disabled={perDay >= MAX_PER_DAY} onClick={() => setPerDay(perDay + 1)}>
              <Plus className="size-4 shrink-0" aria-hidden />
            </Button>
          </div>
          <p className="text-xs text-muted">{t("bl.perDayHint")}</p>
        </div>
      </div>
    </Card>
  );
}
