"use client";

// S12 (D44): the customer ask box on the booking page. The customer says when they're free,
// the model answers with a booking screen, and tapping a time fills the page's own form.
// When live answers are paused or fail, it says so and the normal picker below still works.
import { useRef, useState } from "react";
import { Renderer } from "@openuidev/react-lang";
import { ArrowUp, Loader2 } from "lucide-react";
import type { OpenTime, PublicPage } from "@/lib/booking-ask";
import type { TKey } from "@/lib/i18n";
import { bookingLibrary } from "@/openui/booking/library";
import { BookingAskContext, type BookingAskCtx } from "@/openui/booking/components";
import { AskError, streamAsk } from "./ask/stream";

type OnAction = Parameters<typeof Renderer>[0]["onAction"];
type Turn = { question: string; answer: string };
export type Pick = OpenTime & { serviceId: string };

const EXAMPLES: TKey[] = ["bpg.ask.ex1", "bpg.ask.ex2", "bpg.ask.ex3"];

export function BookingAsk({ token, page, labels, onPick }: { token: string; page: PublicPage; labels: Omit<BookingAskCtx, "services">; onPick: (p: Pick) => void }) {
  const { t } = labels;
  const [draft, setDraft] = useState("");
  const [question, setQuestion] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<TKey | null>(null);
  const turns = useRef<Turn[]>([]);
  const run = useRef<AbortController | null>(null);

  const ask = async (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    run.current?.abort();
    const ctrl = new AbortController();
    run.current = ctrl;
    // The screen on show becomes an earlier turn, so a follow-up ("and Friday?") makes sense.
    if (question && text) turns.current = [...turns.current, { question, answer: text.slice(0, 1500) }].slice(-3);
    setQuestion(clean);
    setText("");
    setError(null);
    setDraft("");
    setStreaming(true);
    try {
      await streamAsk({ url: `/api/book/${encodeURIComponent(token)}/ask`, question: clean, context: "", turns: turns.current, signal: ctrl.signal, onText: setText });
    } catch (e) {
      if (ctrl.signal.aborted) return;
      console.error("[book-ask]", e);
      setError(e instanceof AskError && (e.status === 429 || e.status === 503) ? "bpg.ask.paused" : "bpg.ask.failed");
    } finally {
      if (run.current === ctrl) {
        run.current = null;
        setStreaming(false);
      }
    }
  };

  const onAction: OnAction = (event) => {
    const p = event.params as Record<string, unknown>;
    if (event.type === "ask" && typeof p.question === "string") ask(p.question);
    if (event.type === "pick" && typeof p.serviceId === "string" && typeof p.date === "string" && typeof p.startHour === "number") {
      onPick({ serviceId: p.serviceId, date: p.date, startHour: p.startHour });
    }
  };

  return (
    <section aria-labelledby="ask-times" className="animate-rise flex flex-col gap-4 rounded-panel bg-cust p-4 sm:p-8">
      <h2 id="ask-times" className="text-sm font-medium">
        {t("bpg.ask.label")}
      </h2>
      <form
        className="flex items-center gap-2 rounded-full bg-white p-1.5 ps-5 shadow-soft focus-within:ring-2 focus-within:ring-ink"
        onSubmit={(e) => {
          e.preventDefault();
          ask(draft);
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={300}
          placeholder={t("bpg.ask.placeholder")}
          aria-label={t("bpg.ask.label")}
          className="min-w-0 flex-1 bg-transparent py-2 text-base placeholder:text-muted focus:outline-none focus-visible:outline-none!"
        />
        <button type="submit" disabled={!draft.trim() || streaming} aria-label={t("bpg.ask.send")} className="press grid size-10 shrink-0 place-items-center rounded-full bg-brand text-white disabled:opacity-40">
          {streaming ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <ArrowUp className="size-5" aria-hidden />}
        </button>
      </form>

      {!question && (
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((k) => (
            <button key={k} type="button" onClick={() => ask(t(k))} className="press min-h-11 rounded-full bg-white/70 px-4 text-sm font-medium hover:bg-white">
              {t(k)}
            </button>
          ))}
        </div>
      )}

      {question && (
        <div className="flex flex-col gap-4" aria-live="polite" aria-busy={streaming}>
          <p className="self-start rounded-3xl bg-white px-4 py-2 text-sm font-medium shadow-soft">{question}</p>
          {error ? (
            <p role="alert" className="rounded-control border border-ink px-3 py-2 text-sm">
              {t(error)}
            </p>
          ) : streaming && !text ? (
            <p role="status" className="text-sm text-muted">
              {t("bpg.ask.writing")}
            </p>
          ) : (
            text && (
              <BookingAskContext.Provider value={{ services: page.services, ...labels }}>
                <Renderer key={question} response={text} library={bookingLibrary} isStreaming={streaming} onAction={onAction} />
              </BookingAskContext.Provider>
            )
          )}
        </div>
      )}
    </section>
  );
}
