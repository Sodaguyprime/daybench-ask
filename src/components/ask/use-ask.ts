"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { today } from "@/lib/format";
import { useStore } from "@/lib/store";
import { buildContext } from "@/openui/context";
import * as H from "./history";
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
  const run = useRef<AbortController | null>(null);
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
      const ctrl = new AbortController();
      run.current = ctrl;
      setStreaming(true);
      setHistory((h) => H.push(replace ? H.back(h) : h, { question, text: "" }));
      const s = storeRef.current;
      try {
        await streamAsk({
          question,
          context: buildContext(s, today(), s.settings.lang),
          signal: ctrl.signal,
          onText: (text) => setHistory((h) => H.setText(h, text)),
        });
      } catch (e) {
        // An empty answer on screen shows the error state with Retry.
        if (!ctrl.signal.aborted) console.error("[ask]", e);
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
  return {
    answer,
    index: history.index,
    streaming,
    // No text and nothing streaming: the request failed or was stopped before any text came.
    failed: !!answer && !streaming && !answer.text,
    canBack: H.canBack(history),
    canForward: H.canForward(history),
    ask,
    retry: () => answer && ask(answer.question, { replace: true }),
    back: () => {
      stop();
      setHistory(H.back);
    },
    forward: () => {
      stop();
      setHistory(H.forward);
    },
    home: () => {
      stop();
      setHistory((h) => ({ ...h, index: -1 }));
    },
  };
}
