"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { today } from "@/lib/format";
import { useStore } from "@/lib/store";
import { buildContext } from "@/openui/context";
import * as H from "./history";
import { errorState } from "./states-error";
import { streamAsk } from "./stream";

export type AskState = ReturnType<typeof useAsk>;

/**
 * The ask experience's state: the answer history and the live stream for the newest
 * answer. Going Back or Forward stops a running stream.
 */
export function useAsk() {
  const store = useStore();
  const [history, setHistory] = useState(H.emptyHistory);
  const [streaming, setStreaming] = useState(false);
  // Why the newest ask failed (S1.3). Cleared by a new ask or by moving through history.
  const [error, setError] = useState<unknown>(null);
  const run = useRef<AbortController | null>(null);
  // The history as it is now, so `ask` can send the conversation so far without depending on it.
  const historyRef = useRef(history);
  useEffect(() => {
    historyRef.current = history;
  }, [history]);
  // The context index is built from the store when the question is sent; a ref keeps `ask` stable.
  const storeRef = useRef(store);
  useEffect(() => {
    storeRef.current = store;
  }, [store]);

  const stop = useCallback(() => {
    run.current?.abort();
    run.current = null;
    setStreaming(false);
  }, []);

  useEffect(() => stop, [stop]);

  const ask = useCallback(
    async (question: string, { replace = false } = {}) => {
      stop();
      setError(null);
      const ctrl = new AbortController();
      run.current = ctrl;
      setStreaming(true);
      // A retry replaces the answer on screen, so its context is the conversation before it.
      const turns = H.turnsFor(replace ? H.back(historyRef.current) : historyRef.current);
      setHistory((h) => H.push(replace ? H.back(h) : h, { question, text: "" }));
      const s = storeRef.current;
      try {
        await streamAsk({
          question,
          context: buildContext(s, today(), s.settings.lang),
          turns,
          signal: ctrl.signal,
          onText: (text) => setHistory((h) => H.setText(h, text)),
        });
      } catch (e) {
        // An empty answer on screen shows the error state with Retry.
        if (!ctrl.signal.aborted) {
          console.error("[ask]", e);
          if (run.current === ctrl) setError(e);
        }
      } finally {
        if (run.current === ctrl) {
          run.current = null;
          setStreaming(false);
        }
      }
    },
    [stop],
  );

  const answer = H.current(history);
  const failed = !!answer && !streaming && !answer.text;
  return {
    answer,
    index: history.index,
    streaming,
    // No text and nothing streaming: the request failed or was stopped before any text came.
    failed,
    /** Which edge state to show when `failed`: limited, cap, paused or a plain error with Retry. */
    error: failed ? errorState(error) : null,
    canBack: H.canBack(history),
    canForward: H.canForward(history),
    ask,
    retry: () => answer && ask(answer.question, { replace: true }),
    back: () => {
      stop();
      setError(null);
      setHistory(H.back);
    },
    forward: () => {
      stop();
      setError(null);
      setHistory(H.forward);
    },
    home: () => {
      stop();
      setHistory((h) => ({ ...h, index: -1 }));
    },
  };
}
