"use client";

import { defineComponent, useTriggerAction } from "@openuidev/react-lang";
import { Info, TriangleAlert } from "lucide-react";
import { z } from "zod/v4";
import { useStore } from "@/lib/store";
import { useFmt } from "@/lib/use-fmt";
import { statValue } from "./queries";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

export const Heading = defineComponent({
  name: "Heading",
  description: "The screen's title: a short plain sentence answering the question. No numbers.",
  props: z.object({ text: z.string() }),
  component: ({ props }) => <h2 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">{props.text}</h2>,
});

export const Text = defineComponent({
  name: "Text",
  description: "A short paragraph of explanation. Never put figures, totals or dates you computed yourself in it.",
  props: z.object({ text: z.string(), muted: z.boolean().optional() }),
  component: ({ props }) => <p className={cx("text-base leading-relaxed", props.muted && "text-muted")}>{props.text}</p>,
});

export const Stat = defineComponent({
  name: "Stat",
  description:
    "One money figure computed live from the books between two dates (YYYY-MM-DD, inclusive). metric: income (payments received) | expenses | profit (income minus expenses) | owed (unpaid on completed jobs).",
  props: z.object({
    label: z.string(),
    metric: z.enum(["income", "expenses", "profit", "owed"]),
    from: z.string(),
    to: z.string(),
  }),
  component: function StatView({ props }) {
    const store = useStore();
    const fmt = useFmt();
    const value = statValue(store, props.metric, props.from, props.to);
    return (
      <div className="min-w-0 rounded-xl border border-line bg-white p-4 sm:p-5">
        <p className="text-sm text-muted">{props.label}</p>
        <p className="num mt-2 font-display text-2xl font-bold tracking-tight">{value === null ? "—" : fmt.moneyText(value)}</p>
        <p className="mt-1 text-xs text-muted">
          {value === null ? "Couldn't read those dates" : `${fmt.date(props.from)} – ${fmt.date(props.to)}`}
        </p>
      </div>
    );
  },
});

const TONES = {
  neutral: "bg-surface text-ink",
  good: "bg-navy-50 text-navy",
  warning: "bg-ink text-white",
} as const;

export const Badge = defineComponent({
  name: "Badge",
  description: "A small label. tone: neutral | good | warning.",
  props: z.object({ text: z.string(), tone: z.enum(["neutral", "good", "warning"]).optional() }),
  component: ({ props }) => (
    <span className={cx("inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-medium", TONES[props.tone ?? "neutral"])}>{props.text}</span>
  ),
});

export const Callout = defineComponent({
  name: "Callout",
  description: "A highlighted note. tone: info | warning. Use warning only for something the owner must act on.",
  props: z.object({ title: z.string(), text: z.string(), tone: z.enum(["info", "warning"]).optional() }),
  component: ({ props }) => {
    const warn = props.tone === "warning";
    const Icon = warn ? TriangleAlert : Info;
    return (
      <div role={warn ? "alert" : undefined} className={cx("flex gap-3 rounded-xl border p-4", warn ? "border-ink" : "border-line bg-surface")}>
        <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
        <div>
          <p className="font-medium">{props.title}</p>
          <p className="mt-1 text-sm text-muted">{props.text}</p>
        </div>
      </div>
    );
  },
});

export const EmptyState = defineComponent({
  name: "EmptyState",
  description: "Shown when the answer is 'nothing' (no one free, nothing owed) or the question is outside what this app knows.",
  props: z.object({ title: z.string(), text: z.string() }),
  component: ({ props }) => (
    <div className="rounded-xl border border-dashed border-line px-5 py-10 text-center">
      <p className="font-medium">{props.title}</p>
      <p className="mt-1 text-sm text-muted">{props.text}</p>
    </div>
  ),
});

export const FollowUpChips = defineComponent({
  name: "FollowUpChips",
  description: "Two or three short follow-up questions the owner might ask next. Tapping one asks it.",
  props: z.object({ questions: z.array(z.string()) }),
  component: function Chips({ props }) {
    const trigger = useTriggerAction();
    return (
      <div className="flex flex-wrap gap-2">
        {props.questions.slice(0, 3).map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => trigger(q, undefined, { type: "ask", params: { question: q } })}
            className="press min-h-11 rounded-full bg-white px-4 text-sm font-medium shadow-soft hover:bg-page"
          >
            {q}
          </button>
        ))}
      </div>
    );
  },
});

/** Leaf components that layouts can hold. Domains add theirs through `library.extend` slots. */
const LEAVES = [Heading, Text, Stat, Badge, Callout, EmptyState, FollowUpChips];
const leaf = z.union(LEAVES.map((c) => c.ref) as unknown as [z.ZodType, z.ZodType, ...z.ZodType[]]);

export const Grid = defineComponent({
  name: "Grid",
  description: "Puts 2 or 3 items side by side on wide screens (stacked on phones). Good for a row of Stat cards.",
  props: z.object({ children: z.array(leaf), columns: z.union([z.literal(2), z.literal(3)]).optional() }),
  component: ({ props, renderNode }) => (
    <div className={cx("grid gap-3 sm:grid-cols-2", props.columns === 3 && "lg:grid-cols-3")}>{renderNode(props.children)}</div>
  ),
});

export const Stack = defineComponent({
  name: "Stack",
  description: "Vertical layout. The root of every screen.",
  props: z.object({ children: z.array(z.union([leaf, Grid.ref])) }),
  component: ({ props, renderNode }) => <div className="answer-stack flex flex-col gap-5">{renderNode(props.children)}</div>,
});

export const CORE_COMPONENTS = [Stack, Grid, ...LEAVES];
