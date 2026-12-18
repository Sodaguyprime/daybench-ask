import type { ReactNode } from "react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  CalendarDays,
  Check,
  Database,
  Gauge,
  IdCard,
  LayoutPanelTop,
  type LucideIcon,
  MessageCircleQuestion,
  Pointer,
  RefreshCw,
  ShieldCheck,
  SunMoon,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { Devices } from "./devices";
import { MacWindow } from "./mac-window";
import { ThemeSwitch } from "./theme-switch";
import bookDark from "./shots/book-dark.png";
import bookLight from "./shots/book-light.png";
import custDark from "./shots/cust-dark.png";
import custLight from "./shots/cust-light.png";
import docsDark from "./shots/docs-dark.png";
import docsLight from "./shots/docs-light.png";
import moneyDark from "./shots/money-dark.png";
import moneyLight from "./shots/money-light.png";
import schedDark from "./shots/sched-dark.png";
import schedLight from "./shots/sched-light.png";

// The landing page (S11). Section order follows daybench-site; everything is styled from docs/spec/BRAND.md.
// Marketing sizes come from the Craft extraction: hero 66px/1.0, section headings 46px/1.22, both -0.03em.

const REPO = "https://github.com/Sodaguyprime/daybench-ask";

export function Landing() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-page"
      >
        Skip to content
      </a>
      <Header />
      <main id="main">
        <Hero />
        <Areas />
        <HowItWorks />
        <BothSides />
        <Closing />
      </main>
      <Footer />
    </>
  );
}

/* ---------------- shared bits ---------------- */

const Wrap = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`mx-auto w-full max-w-[1248px] px-5 sm:px-6 ${className}`}>{children}</div>
);

/** Section heading: Newsreader, one italic word passed as `accent`. */
function H2({ children, accent, id, className = "" }: { children: ReactNode; accent?: string; id?: string; className?: string }) {
  return (
    <h2 id={id} className={`font-display text-[34px] leading-[1.15] tracking-[-0.03em] text-balance md:text-[46px] md:leading-[1.22] ${className}`}>
      {children}
      {accent && <em className="italic">{accent}</em>}
    </h2>
  );
}

function Wordmark() {
  return (
    <span className="font-display text-[22px] leading-none tracking-[-0.03em]">
      Daybench <em className="italic">Ask</em>
    </span>
  );
}

const BTN = "press inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full px-6 text-base font-medium whitespace-nowrap";
const BTN_PRIMARY = `${BTN} bg-brand text-white hover:bg-brand-hover`;

/* ---------------- 1. Header: Craft's floating pill bar ---------------- */

const NAV = [
  { href: "#areas", label: "What you can ask", Icon: MessageCircleQuestion },
  { href: "#how", label: "How it works", Icon: LayoutPanelTop },
  { href: "#both-sides", label: "Customers", Icon: CalendarCheck },
];

/** The GitHub mark (lucide has no brand icons), drawn at the same size as the line icons. */
function GitHubMark({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

function Header() {
  return (
    <header className="sticky top-3 z-40 px-3 sm:top-4 sm:px-4">
      <div className="mx-auto flex min-h-16 max-w-[1216px] items-center gap-4 rounded-full bg-white ps-6 pe-2.5 shadow-bar">
        <Link href="/" aria-label="Daybench Ask, back to top" className="rounded-full">
          <Wordmark />
        </Link>
        <nav aria-label="Main" className="mx-auto hidden gap-1 md:flex">
          {NAV.map((n) => (
            <a
              key={n.href}
              href={n.href}
              className="flex items-center gap-2 rounded-full px-4 py-2.5 text-[15px] text-ink-soft transition-colors hover:bg-fill hover:text-ink"
            >
              <n.Icon className="size-4" aria-hidden />
              {n.label}
            </a>
          ))}
        </nav>
        <Link href="/app" className={`${BTN_PRIMARY} ms-auto min-h-11 px-5 text-[15px] md:ms-0`}>
          Open the app <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
        </Link>
      </div>
    </header>
  );
}

/* ---------------- 2. Hero: the app on a laptop and a phone ---------------- */

function Hero() {
  return (
    <section aria-labelledby="hero-title" className="overflow-x-clip pt-12 pb-10 md:pt-20 lg:pt-24 lg:pb-16">
      <Wrap>
        <div className="mx-auto max-w-[860px] animate-rise text-center">
          <h1 id="hero-title" className="font-display text-[44px] leading-[1.04] tracking-[-0.03em] text-balance sm:text-[56px] md:text-[66px] md:leading-none">
            Ask your business a question. Get a <em className="italic">screen</em> back.
          </h1>
          <p className="mx-auto mt-6 max-w-[34rem] text-lg leading-[1.45] text-muted md:text-xl">
            For the owner of a small cleaning, AC or pest-control business. Ask in plain words, and the answer arrives as a working screen with buttons
            that really book, charge and remind.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href="/app" className={BTN_PRIMARY}>
              Open the app <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
            </Link>
          </div>
          <p className="mt-5 text-sm text-muted">No sign-up. It runs on a sample business, right in your browser.</p>
        </div>
        {/* The devices take the full width, so the app inside them is big enough to read. */}
        <div className="mx-auto mt-12 max-w-[1120px] animate-rise [animation-delay:120ms] md:mt-16">
          <Devices />
        </div>
      </Wrap>
    </section>
  );
}



/* ---------------- 4. The four areas, alternating like daybench-site's features ---------------- */

type Area = {
  key: "sched" | "money" | "cust" | "docs";
  name: string;
  title: string;
  accent: string;
  body: string;
  points: string[];
  question: string;
  shot: { light: StaticImageData; dark: StaticImageData; alt: string };
  /** The same icon the app's nav uses for this area. */
  Icon: LucideIcon;
};

const AREAS: Area[] = [
  {
    key: "sched",
    Icon: CalendarDays,
    name: "Schedule",
    title: "See who's free, then book them in ",
    accent: "one tap",
    body: "Ask about a day or a person. You get the day's jobs by staff member, or a grid of who's free when, and free slots carry an Assign button.",
    points: ["The day's jobs, by staff member", "Assign a job straight from a free slot", "Move, cancel or finish a job from its card"],
    question: "Who's free Thursday afternoon?",
    shot: { light: schedLight, dark: schedDark, alt: "An answer screen on the blue schedule panel: staff and their free hours on Thursday afternoon, with Assign buttons" },
  },
  {
    key: "money",
    Icon: Wallet,
    name: "Money",
    title: "What came in, and who ",
    accent: "still owes you",
    body: "Profit for any period against your goal, a running income chart, and every unpaid job with its amount.",
    points: ["Income, expenses and profit for a week, month or year", "Mark paid in full or in part, by cash, transfer or card", "A payment reminder, already written, ready for WhatsApp"],
    question: "Who still owes me money?",
    shot: { light: moneyLight, dark: moneyDark, alt: "An answer screen on the green money panel: three unpaid jobs, each with Mark paid and Send reminder buttons" },
  },
  {
    key: "cust",
    Icon: Users,
    name: "Customers",
    title: "Bring back the customers who've ",
    accent: "gone quiet",
    body: "Find who hasn't booked in a while, open one to see their history, and book them again without leaving the answer.",
    points: ["Last visit, total spent and number of jobs", "Call or WhatsApp from the customer's card", "Rebook in a few taps, checked against the calendar"],
    question: "Who hasn't booked in a while?",
    shot: { light: custLight, dark: custDark, alt: "An answer screen on the peach customers panel: two customers who haven't booked in over two months, with their last visit and total spent" },
  },
  {
    key: "docs",
    Icon: IdCard,
    name: "Staff documents",
    title: "Visas and cards, sorted ",
    accent: "before they expire",
    body: "Staff passports, visas and labour cards, grouped by expired, expiring soon and fine. Record a renewal or remind the person.",
    points: ["Expired, expiring and valid, at a glance", "Record the new expiry date when it's renewed", "Remind the staff member with a message ready to send"],
    question: "Whose documents expire soon?",
    shot: { light: docsLight, dark: docsDark, alt: "An answer screen on the yellow documents panel: staff documents that have expired or expire soon, with Renewed and Remind buttons" },
  },
];

function Areas() {
  return (
    <section id="areas" aria-labelledby="areas-title" className="scroll-mt-24 pt-24 pb-12 md:pt-32 md:pb-16">
      <Wrap>
        <div className="mx-auto max-w-2xl text-center">
          <H2 id="areas-title" accent="every day">
            Four things an owner checks{" "}
          </H2>
          <p className="mt-4 text-lg text-muted">Each window below is a screenshot of a real answer. Open the app and tap the same question to get it live.</p>
        </div>
        <div className="mt-16 flex flex-col gap-20 md:mt-24 md:gap-28">
          {AREAS.map((a, i) => (
            <article key={a.key} aria-labelledby={`area-${a.key}`} className="reveal grid items-center gap-8 md:grid-cols-12 md:gap-14">
              {/* A screenshot, framed as a Mac app window so it reads as a picture of the app. */}
              <figure className={`md:col-span-7 ${i % 2 ? "md:order-2" : ""}`}>
                <MacWindow title={`Daybench Ask · ${a.question}`}>
                  <Image src={a.shot.light} alt={a.shot.alt} sizes="(min-width: 768px) 640px, 100vw" className="block h-auto w-full dark:hidden" />
                  <Image src={a.shot.dark} alt={a.shot.alt} sizes="(min-width: 768px) 640px, 100vw" className="hidden h-auto w-full dark:block" />
                </MacWindow>
              </figure>
              <div className={`md:col-span-5 ${i % 2 ? "md:order-1" : ""}`}>
                <span
                  style={{ backgroundColor: `var(--chip-${a.key})`, color: `var(--chip-${a.key}-ink)` }}
                  className="mb-5 grid size-12 place-items-center rounded-control shadow-lift"
                  aria-hidden
                >
                  <a.Icon className="size-6" strokeWidth={1.75} />
                </span>
                <h3 id={`area-${a.key}`} className="font-display text-[28px] leading-[1.2] tracking-[-0.02em] text-balance md:text-[32px]">
                  <span className="sr-only">{a.name}: </span>
                  {a.title}
                  <em className="italic">{a.accent}</em>
                </h3>
                <p className="mt-4 text-lg leading-[1.45] text-muted">{a.body}</p>
                <ul className="mt-6 flex flex-col gap-3">
                  {a.points.map((p) => (
                    <li key={p} className="flex gap-3">
                      <span
                        style={{ backgroundColor: `var(--chip-${a.key})`, color: `var(--chip-${a.key}-ink)` }}
                        className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full"
                        aria-hidden
                      >
                        <Check className="size-3" strokeWidth={2.5} />
                      </span>
                      {p}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/app"
                  className="press mt-8 inline-flex min-h-11 items-center gap-2 rounded-full bg-white ps-5 pe-4 text-sm font-medium text-ink shadow-soft hover:shadow-lift"
                >
                  Ask &ldquo;{a.question}&rdquo; in the app <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </Wrap>
    </section>
  );
}

/* ---------------- 5. How it works (daybench-site's process section) ---------------- */

const STEPS = [
  { Icon: MessageCircleQuestion, title: "Ask", body: "Type a question, or tap one of the suggestions." },
  { Icon: LayoutPanelTop, title: "OpenUI picks the screen", body: "The model chooses components from our library and gives them settings. It never writes the numbers." },
  { Icon: Pointer, title: "Tap", body: "Every button is real: assign, mark paid, remind, rebook, mark renewed." },
  { Icon: RefreshCw, title: "The app keeps up", body: "Calendar, Bookings, Money and Team show the change straight away, and Undo puts it back." },
];

const GUARANTEES = [
  { Icon: Database, text: "Numbers come from the business's own data, never from the model" },
  { Icon: ShieldCheck, text: "Each action checks itself again before it changes anything" },
  { Icon: Zap, text: "The six suggestions replay saved answers, so they're instant and free" },
  { Icon: Gauge, text: "Typed questions go to the model live, with a per-visitor and a daily limit" },
];

function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-title" className="scroll-mt-24 pt-24 pb-12 md:pt-32 md:pb-16">
      <Wrap>
        <div className="mx-auto max-w-2xl text-center">
          <H2 id="how-title" accent="not a paragraph">
            The answer is a screen,{" "}
          </H2>
          <p className="mt-4 text-lg text-muted">No chat window with a few components dropped in. One question, one working screen.</p>
        </div>
        <div className="mt-14 grid gap-4 md:mt-16 md:grid-cols-2 md:gap-6">
          <article className="reveal rounded-card bg-white p-6 shadow-soft md:p-10">
            <h3 className="font-display text-[28px] leading-[1.2] tracking-[-0.02em]">From question to done</h3>
            <ol className="mt-8">
              {STEPS.map((s, i) => (
                <li key={s.title} className="relative grid grid-cols-[40px_1fr] gap-4 pb-7 last:pb-0">
                  {i < STEPS.length - 1 && <span className="absolute start-[19.5px] top-12 bottom-1 w-px bg-line-strong" aria-hidden />}
                  <span className="grid size-10 place-items-center rounded-full bg-ink text-page" aria-hidden>
                    <s.Icon className="size-5" strokeWidth={1.75} />
                  </span>
                  <div className="pt-2">
                    <h4 className="font-medium">{s.title}</h4>
                    <p className="mt-1 text-muted">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </article>
          <article className="reveal flex flex-col rounded-card p-6 md:p-10" style={{ backgroundColor: "var(--sched)" }}>
            <h3 className="font-display text-[28px] leading-[1.2] tracking-[-0.02em]">
              Safe to <em className="italic">tap</em>
            </h3>
            <p className="mt-2 text-ink-soft">The model only decides what to show. Everything it shows is worked out from real data.</p>
            <ul className="mt-8 flex flex-col gap-3">
              {GUARANTEES.map(({ Icon, text }) => (
                <li key={text} className="flex gap-3 rounded-control bg-white/60 p-4 dark:bg-white/10">
                  <Icon className="mt-0.5 size-5 shrink-0" strokeWidth={1.75} aria-hidden />
                  {text}
                </li>
              ))}
            </ul>
          </article>
        </div>
      </Wrap>
    </section>
  );
}

/* ---------------- 6. Both sides (daybench-site's proof section) ---------------- */

function BothSides() {
  return (
    <section id="both-sides" aria-labelledby="both-title" className="scroll-mt-24 pt-24 pb-12 md:pt-32 md:pb-16">
      <Wrap>
        <div className="grid items-center gap-10 md:grid-cols-12 md:gap-14">
          <div className="md:col-span-6">
            <H2 id="both-title" accent="both sides">
              OpenUI on{" "}
            </H2>
            <p className="mt-6 font-display text-[24px] leading-[1.3] tracking-[-0.02em] text-ink-soft md:text-[28px]">
              The owner asks and gets a working screen. The customer asks on the booking link and gets a booking screen.
            </p>
            <p className="mt-6 text-lg text-muted">
              Turn on online booking in Settings and share the link. Customers type what suits them, and only times that are really open come back.
            </p>
          </div>
          {/* A real capture of the booking page's ask box (S12): no service was named, so the model picked the service screen. */}
          <figure className="reveal md:col-span-6">
            <MacWindow title="Brightside Home Services · Book a visit">
              <Image
                src={bookLight}
                alt="The customer booking page: asked 'I'm free next Thursday from 11 to 12', it shows the five services to choose from and three ready-made follow-ups for Thursday at 11 am"
                sizes="(min-width: 768px) 600px, 100vw"
                className="block h-auto w-full dark:hidden"
              />
              <Image src={bookDark} alt="The customer booking page: asked 'I'm free next Thursday from 11 to 12', it shows the five services to choose from and three ready-made follow-ups for Thursday at 11 am" sizes="(min-width: 768px) 600px, 100vw" className="hidden h-auto w-full dark:block" />
            </MacWindow>
            <figcaption className="mt-4 text-sm text-muted">
              A real answer from the booking page. No service was named, so it asks which one. Tapping a time fills in the booking form, which is checked again before it&apos;s saved.
            </figcaption>
          </figure>
        </div>
        <article className="reveal mt-12 flex flex-col gap-6 rounded-card bg-white p-6 shadow-soft md:mt-16 md:flex-row md:items-center md:justify-between md:p-8">
          <div className="flex gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-control bg-fill" aria-hidden>
              <SunMoon className="size-6" strokeWidth={1.75} />
            </span>
            <div>
              <h3 className="text-lg font-medium">Light and dark, phone first</h3>
              <p className="mt-1 max-w-[36rem] text-muted">
                Built for owners who run the day from their phone, early and late. The theme follows the device, or flip it here.
              </p>
            </div>
          </div>
          <div className="w-full md:w-64">
            <ThemeSwitch />
          </div>
        </article>
      </Wrap>
    </section>
  );
}

/* ---------------- 7. Closing band ---------------- */

function Closing() {
  return (
    <section aria-labelledby="closing-title" className="pt-16 md:pt-24">
      <Wrap>
        <div className="flex flex-col gap-8 rounded-panel bg-ink px-6 py-12 text-page md:flex-row md:items-center md:justify-between md:px-14 md:py-16">
          <div>
            <h2 id="closing-title" className="font-display text-[34px] leading-[1.15] tracking-[-0.03em] md:text-[46px]">
              Try it on a sample <em className="italic">business</em>
            </h2>
            <p className="mt-3 max-w-[32rem] text-lg opacity-80">A week of jobs, staff and unpaid invoices, ready to ask about. No sign-up, nothing to install.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/app" className={`${BTN} bg-page text-ink hover:opacity-90`}>
              Open the app <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
            </Link>
            <a href={REPO} target="_blank" rel="noopener noreferrer" className={`${BTN} border border-current/30 hover:border-current`}>
              <GitHubMark /> See the code
            </a>
          </div>
        </div>
      </Wrap>
    </section>
  );
}

/* ---------------- 8. Footer ---------------- */

const FOOTER_COLS: { title: string; links: [string, string][] }[] = [
  {
    title: "Product",
    links: [
      ["Open the app", "/app"],
      ["What you can ask", "#areas"],
      ["How it works", "#how"],
      ["Customers", "#both-sides"],
    ],
  },
  {
    title: "Project",
    links: [
      ["Code on GitHub", REPO],
      ["Burn The Chat", "https://www.burnthechat.com"],
      ["OpenUI", "https://www.openui.com"],
    ],
  },
];

function Footer() {
  return (
    <footer className="pt-16 pb-10">
      <Wrap>
        <div className="grid gap-10 md:grid-cols-12 md:gap-12">
          <div className="md:col-span-5">
            <Wordmark />
            <p className="mt-4 max-w-xs text-muted">Ask your business a question. Get the screen you need, not a paragraph.</p>
          </div>
          <div className="grid grid-cols-2 gap-8 md:col-span-6 md:col-start-7">
            {FOOTER_COLS.map((c) => (
              <nav key={c.title} aria-label={c.title}>
                <h3 className="text-sm font-medium">{c.title}</h3>
                <ul className="mt-3 flex flex-col gap-1">
                  {c.links.map(([label, href]) => (
                    <li key={label}>
                      {href.startsWith("https:") ? (
                        <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-muted hover:text-ink">
                          {href === REPO && <GitHubMark />}
                          {label}
                          <ArrowUpRight className="size-3.5 rtl:-scale-x-100" aria-hidden />
                        </a>
                      ) : (
                        <Link href={href} className="inline-flex min-h-11 items-center text-muted hover:text-ink">
                          {label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-2 border-t border-line pt-6 text-sm text-muted sm:flex-row sm:justify-between">
          <p>
            Built for Burn The Chat, December 2026, by Mohanad Moawia (
            <a href="https://github.com/Mohanad2439" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-ink hover:underline">@Mohanad2439</a>
            ) and Ammar Ahmed (
            <a href="https://github.com/Sodaguyprime" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-ink hover:underline">@Sodaguyprime</a>
            )
          </p>
          <p>Brightside Home Services and everyone in the demo are fictional.</p>
        </div>
      </Wrap>
    </footer>
  );
}
