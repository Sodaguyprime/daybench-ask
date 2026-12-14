"use client";

import { defineComponent, useTriggerAction } from "@openuidev/react-lang";
import { ChevronRight } from "lucide-react";
import { z } from "zod/v4";

/** One reading of an ambiguous question. Only used inside PickOne. */
export const Choice = defineComponent({
  name: "Choice",
  description:
    "One possible meaning of the owner's question, as a card: title (a person, job or period, e.g. 'Sara Al-Balushi'), detail (a few words telling them apart, no numbers you computed), question (the full unambiguous question to ask when tapped).",
  props: z.object({ title: z.string(), detail: z.string(), question: z.string() }),
  component: function ChoiceCard({ props }) {
    const trigger = useTriggerAction();
    return (
      <button
        type="button"
        onClick={() => trigger(props.question, undefined, { type: "ask", params: { question: props.question } })}
        className="flex min-h-16 w-full items-center gap-3 rounded-xl border border-line bg-white px-4 py-3 text-start hover:border-navy-300 hover:bg-surface"
      >
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{props.title}</span>
          <span className="block text-sm text-muted">{props.detail}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted rtl:-scale-x-100" aria-hidden />
      </button>
    );
  },
});

/** "Which one did you mean?": 2 to 4 cards, each asking the clear version of the question. */
export const PickOne = defineComponent({
  name: "PickOne",
  description:
    "When the question could mean two to four different things (two customers named Sara, 'last week' vs 'this week'), show the choices as cards instead of guessing. Tapping one asks it.",
  props: z.object({ choices: z.array(Choice.ref) }),
  component: ({ props, renderNode }) => <div className="grid gap-2 sm:grid-cols-2">{renderNode(props.choices.slice(0, 4))}</div>,
});
