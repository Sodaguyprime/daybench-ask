"use client";

import { RotateCcw } from "lucide-react";
import type { TKey } from "@/lib/i18n";
import { useFmt } from "@/lib/use-fmt";
import { Button } from "../ui";
import { SuggestionChips } from "./chips";
import type { ErrorKind } from "./states-error";

const COPY: Record<ErrorKind, { title: TKey; text: TKey }> = {
  error: { title: "states.errorTitle", text: "states.errorText" },
  limited: { title: "states.limitedTitle", text: "states.limitedText" },
  cap: { title: "states.capTitle", text: "states.capText" },
  paused: { title: "states.pausedTitle", text: "states.pausedText" },
};

/**
 * A failed ask: what happened, Retry when it might help, and the suggested questions
 * (served from recorded answers once S6.2 lands, so they work even when live answers don't).
 */
export function ErrorState({
  kind,
  retry,
  onRetry,
  onAsk,
}: {
  kind: ErrorKind;
  retry: boolean;
  onRetry: () => void;
  onAsk: (q: string) => void;
}) {
  const { t } = useFmt();
  const copy = COPY[kind];
  return (
    <div role="alert" className="flex animate-enter flex-col items-start gap-4 rounded-card bg-white p-5 shadow-soft sm:p-6">
      <div>
        <p className="font-medium">{t(copy.title)}</p>
        <p className="mt-1 text-sm text-muted">{t(copy.text)}</p>
      </div>
      {retry && (
        <Button variant="secondary" onClick={onRetry}>
          <RotateCcw className="size-4" aria-hidden />
          {t("ask.retry")}
        </Button>
      )}
      <div className="flex w-full flex-col gap-2">
        <p className="text-sm text-muted">{t("states.tryChips")}</p>
        <SuggestionChips onAsk={onAsk} align="start" />
      </div>
    </div>
  );
}
