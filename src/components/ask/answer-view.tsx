"use client";

import { ArrowLeft, ArrowRight, Home } from "lucide-react";
import { Renderer } from "@openuidev/react-lang";
import { library } from "@/openui/library";
import { useFmt } from "@/lib/use-fmt";
import { cx } from "../ui";
import { answerArea, type Area } from "./area";
import { ErrorState } from "./states-error-view";
import type { AskState } from "./use-ask";

type OnAction = Parameters<typeof Renderer>[0]["onAction"];

const NAV_BTN =
  "grid size-11 place-items-center rounded-full bg-white text-ink shadow-soft press hover:bg-page disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none";

// The signature answer panel: the answer lands on its area's pastel (BRAND.md).
const PANEL: Record<Area, string> = { sched: "bg-sched", money: "bg-money", cust: "bg-cust", docs: "bg-docs" };

/** Back / Forward / Home, then the question as a pill, then the answer streaming in. */
export function AnswerView({ ask, onAction, onAsk }: { ask: AskState; onAction: OnAction; onAsk: (q: string) => void }) {
  const { t } = useFmt();
  const { answer, streaming, failed, error } = ask;
  if (!answer) return null;
  const waiting = streaming && !answer.text;
  const area = answerArea(answer.text);

  return (
    <section aria-label={answer.question} className="flex flex-col gap-5">
      <div className="flex items-center gap-2">
        <button type="button" onClick={ask.back} disabled={!ask.canBack} aria-label={t("ask.back")} className={NAV_BTN}>
          <ArrowLeft className="size-5 rtl:-scale-x-100" aria-hidden />
        </button>
        <button type="button" onClick={ask.forward} disabled={!ask.canForward} aria-label={t("ask.forward")} className={NAV_BTN}>
          <ArrowRight className="size-5 rtl:-scale-x-100" aria-hidden />
        </button>
        <button type="button" onClick={ask.home} aria-label={t("ask.home")} className={NAV_BTN}>
          <Home className="size-5" aria-hidden />
        </button>
        {streaming && (
          <p role="status" className="ms-auto flex items-center gap-2 text-sm text-muted">
            <span className="size-2 animate-pulse rounded-full bg-ink motion-reduce:animate-none" aria-hidden />
            {t("ask.writing")}
          </p>
        )}
      </div>

      {/* The question as a centred pill at the top of the screen, not a chat bubble. */}
      <p className="max-w-full self-center rounded-3xl bg-white px-5 py-2.5 text-center text-base font-medium text-ink shadow-soft animate-enter">{answer.question}</p>

      {waiting && <AnswerSkeleton />}

      {failed && error ? (
        <ErrorState kind={error.kind} retry={error.retry} onRetry={ask.retry} onAsk={onAsk} />
      ) : (
        answer.text && (
          // A new key per answer so a replayed screen starts fresh.
          <div
            key={`${ask.index}:${answer.question}`}
            aria-busy={streaming}
            data-area={area ?? undefined}
            className={cx("on-panel animate-rise rounded-panel p-4 transition-colors duration-350 ease-out sm:p-8 md:p-10", area ? PANEL[area] : undefined)}
          >
            <Renderer response={answer.text} library={library} isStreaming={streaming} onAction={onAction} />
          </div>
        )
      )}
    </section>
  );
}

/** Grey shapes while the first words are on their way. */
function AnswerSkeleton() {
  const bar = "animate-pulse rounded-card bg-fill motion-reduce:animate-none";
  return (
    <div aria-hidden className="flex flex-col gap-3">
      <div className={`${bar} h-7 w-2/3`} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className={`${bar} h-24`} />
        <div className={`${bar} h-24`} />
      </div>
      <div className={`${bar} h-40`} />
    </div>
  );
}
