"use client";

import { ArrowLeft, ArrowRight, Home, RotateCcw } from "lucide-react";
import { Renderer } from "@openuidev/react-lang";
import { library } from "@/openui/library";
import { useFmt } from "@/lib/use-fmt";
import { Button } from "../ui";
import type { AskState } from "./use-ask";

type OnAction = Parameters<typeof Renderer>[0]["onAction"];

const NAV_BTN =
  "grid size-11 place-items-center rounded-xl border border-line bg-white text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40";

/** Back / Forward / Home, then the question as a pill, then the answer streaming in. */
export function AnswerView({ ask, onAction }: { ask: AskState; onAction: OnAction }) {
  const { t } = useFmt();
  const { answer, streaming, failed } = ask;
  if (!answer) return null;
  const waiting = streaming && !answer.text;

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
            <span className="size-2 animate-pulse rounded-full bg-navy motion-reduce:animate-none" aria-hidden />
            {t("ask.writing")}
          </p>
        )}
      </div>

      <p className="self-end rounded-2xl rounded-ee-md bg-navy-50 px-4 py-2.5 text-base font-medium text-ink">{answer.question}</p>

      {waiting && <AnswerSkeleton />}

      {failed ? (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-line bg-white p-5">
          <p>{t("ask.error")}</p>
          <Button variant="secondary" onClick={ask.retry}>
            <RotateCcw className="size-4" aria-hidden />
            {t("ask.retry")}
          </Button>
        </div>
      ) : (
        answer.text && (
          // A new key per answer so a replayed screen starts fresh.
          <div key={`${ask.index}:${answer.question}`} aria-busy={streaming}>
            <Renderer response={answer.text} library={library} isStreaming={streaming} onAction={onAction} />
          </div>
        )
      )}
    </section>
  );
}

/** Grey shapes while the first words are on their way. */
function AnswerSkeleton() {
  const bar = "animate-pulse rounded-xl bg-surface motion-reduce:animate-none";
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
