"use client";

import { useRef, useState } from "react";
import { Renderer } from "@openuidev/react-lang";
import { Button, Input, PageHeader } from "@/components/ui";
import { today } from "@/lib/format";
import { useStore } from "@/lib/store";
import { dispatch } from "@/openui/actions";
import { buildContext } from "@/openui/context";
import { extractOpenUI } from "@/openui/extract";
import { library } from "@/openui/library";

/** S0.3 test bench for the ask pipeline. S1.1 replaces it with the real Ask home. */
export default function AskTestPage() {
  const store = useStore();
  const [question, setQuestion] = useState("Who still owes me money?");
  const [answer, setAnswer] = useState<string | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [note, setNote] = useState("");
  const run = useRef(0);

  async function ask(q: string) {
    const id = ++run.current;
    setQuestion(q);
    setAnswer("");
    setNote("");
    setStreaming(true);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, context: buildContext(store, today(), store.settings.lang) }),
      });
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let raw = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done || id !== run.current) break;
        raw += value;
        setAnswer(extractOpenUI(raw, { streaming: true }));
      }
      if (id === run.current) setAnswer(extractOpenUI(raw));
    } catch (e) {
      if (id === run.current) setNote(`Couldn't get an answer (${e instanceof Error ? e.message : "error"}).`);
    } finally {
      if (id === run.current) setStreaming(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Ask (test bench)" subtitle="S0.3 pipeline check: question → /api/ask → OpenUI Renderer" />
      <form
        className="mb-6 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (question.trim()) void ask(question.trim());
        }}
      >
        <Input aria-label="Question" value={question} onChange={(e) => setQuestion(e.target.value)} />
        <Button type="submit" disabled={streaming}>
          Ask
        </Button>
      </form>
      {note && (
        <p role="status" className="mb-4 rounded-lg bg-surface px-4 py-3 text-sm">
          {note}
        </p>
      )}
      <Renderer
        response={answer}
        library={library}
        isStreaming={streaming}
        onAction={(event) => {
          if (event.type === "ask" && typeof event.params.question === "string") return void ask(event.params.question);
          const result = dispatch(event.type, event.params, { store, today: today() });
          setNote(result.ok ? `Done: ${event.humanFriendlyMessage}` : `Couldn't do that: ${result.error}`);
        }}
      />
    </div>
  );
}
