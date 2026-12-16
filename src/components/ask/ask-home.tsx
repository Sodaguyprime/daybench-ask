"use client";

import { useEffect, useRef, useState } from "react";
import { today } from "@/lib/format";
import { useStore } from "@/lib/store";
import { useFmt } from "@/lib/use-fmt";
import { dispatch } from "@/openui/actions";
import { BookingDetail } from "../booking-forms";
import { ScheduleGlance } from "../schedule-glance";
import { AnswerView } from "./answer-view";
import { AskBar } from "./ask-bar";
import { SuggestionChips } from "./chips";
import { Toast, useToast } from "./toast";
import { useAsk } from "./use-ask";

type OnAction = Parameters<typeof AnswerView>[0]["onAction"];

/** Home: ask first. With no answer on screen it shows the big ask bar, chips and today's glance. */
export function AskHome() {
  const store = useStore();
  const { t } = useFmt();
  const ask = useAsk();
  const { toast, show, hide } = useToast();
  const [openId, setOpenId] = useState<string | null>(null);
  // Undo runs later, against the store as it is then, not as it was when the action ran.
  const storeRef = useRef(store);
  useEffect(() => {
    storeRef.current = store;
  }, [store]);

  const onAsk = (q: string) => {
    hide();
    void ask.ask(q);
  };
  // A suggestion chip starts fresh, so it's answered from its recording even past the limits (S6.2).
  const onChip = (q: string) => {
    hide();
    void ask.ask(q, { fresh: true });
  };

  const onAction: OnAction = (event) => {
    if (event.type === "ask") {
      if (typeof event.params.question === "string") onAsk(event.params.question);
      return;
    }
    const msg = event.humanFriendlyMessage;
    const result = dispatch(event.type, event.params, { store, today: today() });
    if (!result.ok) return show({ ok: false, text: t("ask.failed", { msg: result.error }) });
    const { undo } = result;
    show({
      ok: true,
      text: t("ask.done", { msg }),
      onUndo: undo
        ? () => {
            undo({ store: storeRef.current, today: today() });
            show({ ok: true, text: t("ask.undone", { msg }) });
          }
        : undefined,
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {ask.answer ? (
        <>
          <AskBar onAsk={onAsk} />
          {/* AnswerView's onAsk only feeds the chips on its error card. */}
          <AnswerView ask={ask} onAction={onAction} onAsk={onChip} />
        </>
      ) : (
        <>
          <div className="flex animate-enter flex-col gap-6 pt-[4vh] text-center md:pt-[10vh]">
            <h1 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] md:text-4xl">{t("ask.title")}</h1>
            <AskBar onAsk={onAsk} big />
            <SuggestionChips onAsk={onChip} />
          </div>
          {/* Today's glance: one white card floating on the page (no pastel panel, no border), so it stands out on its own. */}
          <section aria-labelledby="today-glance" className="mt-6 animate-rise rounded-panel bg-white shadow-lift [animation-delay:80ms]">
            <h2 id="today-glance" className="px-5 pt-5 font-display text-2xl leading-tight tracking-[-0.02em] sm:px-6 sm:pt-6 md:text-[1.75rem]">
              {t("ask.today")}
            </h2>
            <ScheduleGlance onOpen={setOpenId} flat />
          </section>
        </>
      )}
      <Toast toast={toast} onClose={hide} />
      <BookingDetail bookingId={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}
