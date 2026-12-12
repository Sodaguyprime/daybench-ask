"use client";

import { useState } from "react";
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

  const onAsk = (q: string) => {
    hide();
    void ask.ask(q);
  };

  const onAction: OnAction = (event) => {
    if (event.type === "ask") {
      if (typeof event.params.question === "string") onAsk(event.params.question);
      return;
    }
    const result = dispatch(event.type, event.params, { store, today: today() });
    show(
      result.ok
        ? { ok: true, text: t("ask.done", { msg: event.humanFriendlyMessage }) }
        : { ok: false, text: t("ask.failed", { msg: result.error }) },
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {ask.answer ? (
        <>
          <AskBar onAsk={onAsk} />
          <AnswerView ask={ask} onAction={onAction} />
        </>
      ) : (
        <>
          <div className="flex flex-col gap-5 pt-[6vh] text-center md:pt-[12vh]">
            <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl">{t("ask.title")}</h1>
            <AskBar onAsk={onAsk} big />
            <SuggestionChips onAsk={onAsk} />
          </div>
          <section aria-labelledby="today-glance" className="mt-4">
            <h2 id="today-glance" className="mb-2 text-sm font-medium text-muted">
              {t("ask.today")}
            </h2>
            <ScheduleGlance onOpen={setOpenId} />
          </section>
        </>
      )}
      <Toast toast={toast} onClose={hide} />
      <BookingDetail bookingId={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}
