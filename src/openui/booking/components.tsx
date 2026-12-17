"use client";

// The customer ask box's screens (S12, D44). The model names a service alias (v1, v2…), a date and
// an hour; these components work out the real open times from the page's live slots. Tapping a time
// fires `pick`, which fills the booking page's own form, so `book()` still checks it on the server.
import { createContext, useContext } from "react";
import { defineComponent, useTriggerAction } from "@openuidev/react-lang";
import { CalendarCheck, Clock } from "lucide-react";
import { z } from "zod/v4";
import { closestTimes, matchTimes, type OpenTime, type PublicPage } from "@/lib/booking-ask";
import type { TKey } from "@/lib/i18n";

type Service = PublicPage["services"][number];

/** What the booking page gives its generated screens: the live page and its words. */
export type BookingAskCtx = {
  services: Service[];
  t: (key: TKey, vars?: Record<string, string | number>) => string;
  dayLabel: (iso: string, opts: Intl.DateTimeFormatOptions) => string;
  timeLabel: (hour: number) => string;
};

export const BookingAskContext = createContext<BookingAskCtx | null>(null);

function useBooking() {
  const ctx = useContext(BookingAskContext);
  if (!ctx) throw new Error("Booking components need BookingAskContext");
  return ctx;
}

/** v1 → the first service on the page. Unknown aliases give null, so the screen can say so. */
const resolve = (services: Service[], alias: string) => {
  const m = /^v(\d+)$/.exec(alias.trim());
  return m ? (services[Number(m[1]) - 1] ?? null) : null;
};

const SHORT_DAY: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric" };
const LONG_DAY: Intl.DateTimeFormatOptions = { weekday: "long", month: "long", day: "numeric" };

const pill = "press flex min-h-11 flex-col items-center justify-center rounded-control bg-white px-4 py-2 text-sm font-medium text-ink shadow-soft hover:bg-fill";

/** One tappable open time. Fires `pick` with the real service id. */
function TimeButton({ service, time, withDay }: { service: Service; time: OpenTime; withDay?: boolean }) {
  const { t, dayLabel, timeLabel } = useBooking();
  const trigger = useTriggerAction();
  const day = dayLabel(time.date, SHORT_DAY);
  const at = timeLabel(time.startHour);
  return (
    <button
      type="button"
      className={pill}
      onClick={() => trigger(t("bpg.summary", { service: service.name, date: day, time: at }), undefined, { type: "pick", params: { serviceId: service.id, ...time } })}
    >
      {withDay && <span className="text-xs font-normal text-ink-soft">{day}</span>}
      <span className="num whitespace-nowrap">{at}</span>
    </button>
  );
}

function UnknownService() {
  const { t } = useBooking();
  return <p className="text-sm text-muted">{t("bpg.ask.unknownService")}</p>;
}

function Times({ service, times }: { service: Service; times: OpenTime[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {times.map((x) => (
        <TimeButton key={`${x.date}-${x.startHour}`} service={service} time={x} withDay />
      ))}
    </div>
  );
}

const card = "flex flex-col gap-4 rounded-card bg-white/60 p-4 sm:p-5";

export const Heading = defineComponent({
  name: "Heading",
  description: "The screen's title: one short friendly sentence answering the customer. No times or dates you worked out yourself.",
  props: z.object({ text: z.string() }),
  component: ({ props }) => <h2 className="font-display text-2xl leading-tight tracking-[-0.02em]">{props.text}</h2>,
});

export const Text = defineComponent({
  name: "Text",
  description: "A short line of explanation. Never list times or dates in it: time components show those live.",
  props: z.object({ text: z.string() }),
  component: ({ props }) => <p className="text-base leading-relaxed">{props.text}</p>,
});

/** Nearest open times to a wish, for when the wish itself isn't open. */
export const ClosestTimes = defineComponent({
  name: "ClosestTimes",
  description:
    "The open times nearest a time the customer wanted, nearest first, each tappable to book. service: alias (v1). date: YYYY-MM-DD. hour: start hour, 24h (14 = 2 pm). Use when the wished time is taken or the business is closed then.",
  props: z.object({ service: z.string(), date: z.string(), hour: z.number() }),
  component: ({ props }) => <Closest {...props} />,
});

function Closest({ service: alias, date, hour }: { service: string; date: string; hour: number }) {
  const { services, t, dayLabel, timeLabel } = useBooking();
  const service = resolve(services, alias);
  if (!service) return <UnknownService />;
  const times = closestTimes(service.days, { date, hour }, 4);
  return (
    <section className={card}>
      <p className="flex items-center gap-2 text-sm font-medium">
        <Clock className="size-4" aria-hidden />
        {t("bpg.ask.closestTo", { service: service.name, date: dayLabel(date, SHORT_DAY), time: timeLabel(hour) })}
      </p>
      {times.length ? <Times service={service} times={times} /> : <p className="text-sm">{t("bpg.allFull")}</p>}
    </section>
  );
}

/** The wished time, one tap from the form. Falls back to the closest times if it isn't open (any more). */
export const ConfirmSlot = defineComponent({
  name: "ConfirmSlot",
  description:
    "One exact time the customer asked for, with a button that fills in the booking form. service: alias (v1). date: YYYY-MM-DD. hour: start hour, 24h. If the time isn't open it shows the closest open times instead, so use it whenever the customer names a specific day and time.",
  props: z.object({ service: z.string(), date: z.string(), hour: z.number() }),
  component: function ConfirmSlotView({ props }) {
    const { services, t, dayLabel, timeLabel } = useBooking();
    const trigger = useTriggerAction();
    const service = resolve(services, props.service);
    if (!service) return <UnknownService />;
    const [best] = closestTimes(service.days, { date: props.date, hour: props.hour }, 1);
    const open = best && best.date === props.date && best.startHour === props.hour;
    if (!open) return <Closest {...props} />;
    const day = dayLabel(props.date, LONG_DAY);
    const at = timeLabel(props.hour);
    return (
      <section className={card}>
        <div className="flex items-start gap-3">
          <CalendarCheck className="mt-1 size-5 shrink-0" aria-hidden />
          <div>
            <p className="text-sm text-muted">{t("bpg.ask.isOpen")}</p>
            <p className="font-display text-xl">{t("bpg.summary", { service: service.name, date: day, time: at })}</p>
          </div>
        </div>
        <button
          type="button"
          className="press min-h-11 self-start rounded-control bg-brand px-5 text-sm font-medium text-white"
          onClick={() => trigger(t("bpg.summary", { service: service.name, date: day, time: at }), undefined, { type: "pick", params: { serviceId: service.id, date: props.date, startHour: props.hour } })}
        >
          {t("bpg.book", { time: at })}
        </button>
      </section>
    );
  },
});

/** Open times inside a range, by day. */
export const OpenTimes = defineComponent({
  name: "OpenTimes",
  description:
    "Open times matching a range, grouped by day, each tappable. service: alias. from/to: YYYY-MM-DD (inclusive) or null for the whole two weeks. fromHour/toHour: start hours, 24h, toHour excluded (mornings 8–12, afternoons 12–17), or null. weekdays: 0 = Sunday … 6 = Saturday, or null for any day. If nothing matches it shows the closest open times.",
  props: z.object({
    service: z.string(),
    from: z.string().nullable().optional(),
    to: z.string().nullable().optional(),
    fromHour: z.number().nullable().optional(),
    toHour: z.number().nullable().optional(),
    weekdays: z.array(z.number()).nullable().optional(),
  }),
  component: function OpenTimesView({ props }) {
    const { services, t, dayLabel } = useBooking();
    const service = resolve(services, props.service);
    if (!service) return <UnknownService />;
    const days = matchTimes(service.days, {
      from: props.from ?? undefined,
      to: props.to ?? undefined,
      fromHour: props.fromHour ?? undefined,
      toHour: props.toHour ?? undefined,
      weekdays: props.weekdays ?? undefined,
    }).slice(0, 7);
    if (!days.length) {
      const near = closestTimes(service.days, { date: props.from ?? service.days[0]?.date ?? "", hour: props.fromHour ?? 9 }, 4);
      return (
        <section className={card}>
          <p className="text-sm font-medium">{t("bpg.ask.noneInRange", { service: service.name })}</p>
          {near.length ? <Times service={service} times={near} /> : <p className="text-sm">{t("bpg.allFull")}</p>}
        </section>
      );
    }
    return (
      <section className={card}>
        <p className="text-sm font-medium">{t("bpg.ask.openFor", { service: service.name })}</p>
        <ul className="flex flex-col gap-3">
          {days.map((d) => (
            <li key={d.date} className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <span className="w-32 shrink-0 text-sm text-muted">{dayLabel(d.date, SHORT_DAY)}</span>
              <span className="flex flex-wrap gap-2">
                {d.starts.map((h) => (
                  <TimeButton key={h} service={service} time={{ date: d.date, startHour: h }} />
                ))}
              </span>
            </li>
          ))}
        </ul>
      </section>
    );
  },
});

/** Which service? Tapping one asks the question again for it. */
export const PickService = defineComponent({
  name: "PickService",
  description:
    "When the customer didn't say which service, or it could be more than one: the services as cards. question: the customer's question rewritten without the service (e.g. 'Anything free Thursday morning?'); tapping a service asks it for that service.",
  props: z.object({ question: z.string() }),
  component: function PickServiceView({ props }) {
    const { services, t } = useBooking();
    const trigger = useTriggerAction();
    return (
      <div className="grid gap-2 sm:grid-cols-2">
        {services.map((s) => {
          const q = `${s.name}: ${props.question}`;
          return (
            <button key={s.id} type="button" className="press flex min-h-14 flex-col items-start justify-center rounded-control bg-white px-4 py-2 text-start shadow-soft hover:bg-fill" onClick={() => trigger(q, undefined, { type: "ask", params: { question: q } })}>
              <span className="font-medium">{s.name}</span>
              <span className="text-xs text-ink-soft">{t("bpg.hours", { n: s.hours })}</span>
            </button>
          );
        })}
      </div>
    );
  },
});

/** Nothing fits: say so, and never leave a dead end. */
export const NoMatch = defineComponent({
  name: "NoMatch",
  description:
    "When nothing fits (no service like that, the question isn't about booking, or the two weeks are full): title and text say so kindly and what you can help with. service: alias to also show its next open times, or null.",
  props: z.object({ title: z.string(), text: z.string(), service: z.string().nullable().optional() }),
  component: function NoMatchView({ props }) {
    const { services, t } = useBooking();
    const service = props.service ? resolve(services, props.service) : null;
    const next = service ? closestTimes(service.days, { date: service.days[0]?.date ?? "", hour: 0 }, 3) : [];
    return (
      <section className="flex flex-col gap-3 rounded-card border border-dashed border-line p-5">
        <p className="font-medium">{props.title}</p>
        <p className="text-sm text-muted">{props.text}</p>
        {service && next.length > 0 && (
          <>
            <p className="text-sm font-medium">{t("bpg.ask.nextOpen", { service: service.name })}</p>
            <Times service={service} times={next} />
          </>
        )}
      </section>
    );
  },
});

export const Suggestions = defineComponent({
  name: "Suggestions",
  description: "Two or three short things the customer might ask next (e.g. 'Anything Saturday?'). Tapping one asks it.",
  props: z.object({ questions: z.array(z.string()) }),
  component: function SuggestionsView({ props }) {
    const trigger = useTriggerAction();
    return (
      <div className="flex flex-wrap gap-2">
        {props.questions.slice(0, 3).map((q) => (
          <button key={q} type="button" onClick={() => trigger(q, undefined, { type: "ask", params: { question: q } })} className="press min-h-11 rounded-full bg-white px-4 text-sm font-medium shadow-soft hover:bg-fill">
            {q}
          </button>
        ))}
      </div>
    );
  },
});

const LEAVES = [Heading, Text, ConfirmSlot, ClosestTimes, OpenTimes, PickService, NoMatch, Suggestions];
const leaf = z.union(LEAVES.map((c) => c.ref) as unknown as [z.ZodType, z.ZodType, ...z.ZodType[]]);

export const Stack = defineComponent({
  name: "Stack",
  description: "Vertical layout. The root of every screen.",
  props: z.object({ children: z.array(leaf) }),
  component: ({ props, renderNode }) => <div className="flex flex-col gap-4">{renderNode(props.children)}</div>,
});

export const BOOKING_COMPONENTS = [Stack, ...LEAVES];
