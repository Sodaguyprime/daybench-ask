"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  ClipboardList,
  Home,
  IdCard,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Settings,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";
import { restartDemo, useStore } from "@/lib/store";
import { useFmt } from "@/lib/use-fmt";
import type { TKey } from "@/lib/i18n";
import { initials } from "@/lib/format";
import { useSidebar } from "@/lib/sidebar";
import { cx } from "./ui";

const NAV = [
  { href: "/", label: "nav.home", icon: Home },
  { href: "/calendar", label: "nav.calendar", icon: CalendarDays },
  { href: "/bookings", label: "nav.bookings", icon: ClipboardList },
  { href: "/customers", label: "nav.customers", icon: Users },
  { href: "/team", label: "nav.team", icon: IdCard },
  { href: "/money", label: "nav.money", icon: Wallet },
] as const satisfies readonly { href: string; label: TKey; icon: unknown }[];

/** Business logo, or its first letter on a brand-colour tile. */
export function BrandMark({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  if (logoUrl)
    // eslint-disable-next-line @next/next/no-img-element -- signed Storage URLs expire; next/image would cache them
    return <img src={logoUrl} alt="" className="size-8 shrink-0 rounded-lg object-contain" />;
  return (
    <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-navy font-display text-sm font-bold text-white">
      {initials(name)[0]}
    </span>
  );
}

const SIDE_ITEM = "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium";

function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path.startsWith(href);
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const store = useStore();
  const { settings } = store;
  const logoUrl = store.fileUrl(settings.logoPath);
  const { t } = useFmt();
  const [collapsed, setCollapsed] = useSidebar();
  // The calendar is a 7-column grid: let it use the whole width instead of the reading-width cap.
  const wide = path.startsWith("/calendar");

  return (
    <div className="min-h-screen bg-surface md:flex">
      {/* Desktop sidebar: collapses to icons so wide pages (the calendar) get the room. */}
      <aside
        className={cx(
          "sticky top-0 hidden h-screen shrink-0 flex-col overflow-hidden border-e border-line bg-white transition-[width] duration-200 ease-out motion-reduce:transition-none md:flex",
          collapsed ? "w-[72px]" : "w-60",
        )}
      >
        <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-line px-5">
          <BrandMark name={settings.businessName} logoUrl={logoUrl} />
          <span className={cx("truncate font-display font-semibold", collapsed && "sr-only")}>{settings.businessName}</span>
        </div>
        <nav aria-label={t("nav.main")} className="flex flex-1 flex-col gap-1 p-3">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              title={collapsed ? t(label) : undefined}
              aria-current={isActive(path, href) ? "page" : undefined}
              className={cx(
                SIDE_ITEM,
                collapsed && "justify-center px-0",
                isActive(path, href) ? "bg-navy text-white" : "text-ink hover:bg-surface",
              )}
            >
              <Icon className="size-5 shrink-0" aria-hidden />
              <span className={cx("truncate", collapsed && "sr-only")}>{t(label)}</span>
            </Link>
          ))}
        </nav>
        <div className="flex flex-col gap-1 border-t border-line p-3">
          <Link
            href="/settings"
            title={collapsed ? t("nav.settings") : undefined}
            aria-current={isActive(path, "/settings") ? "page" : undefined}
            className={cx(SIDE_ITEM, collapsed && "justify-center px-0", isActive(path, "/settings") ? "bg-navy text-white" : "hover:bg-surface")}
          >
            <Settings className="size-5 shrink-0" aria-hidden />
            <span className={cx("truncate", collapsed && "sr-only")}>{t("nav.settings")}</span>
          </Link>
          <button
            type="button"
            onClick={restartDemo}
            title={collapsed ? t("demo.reset") : undefined}
            className={cx(SIDE_ITEM, "text-start text-muted hover:bg-surface", collapsed && "justify-center px-0")}
          >
            <RotateCcw className="size-5 shrink-0" aria-hidden />
            <span className={cx("truncate", collapsed && "sr-only")}>{t("demo.reset")}</span>
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-expanded={!collapsed}
            title={collapsed ? t("nav.expand") : undefined}
            className={cx(SIDE_ITEM, "text-start text-muted hover:bg-surface", collapsed && "justify-center px-0")}
          >
            {collapsed ? <PanelLeftOpen className="size-5 shrink-0 rtl:-scale-x-100" aria-hidden /> : <PanelLeftClose className="size-5 shrink-0 rtl:-scale-x-100" aria-hidden />}
            <span className={cx("truncate", collapsed && "sr-only")}>{collapsed ? t("nav.expand") : t("nav.collapse")}</span>
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-white px-4 md:hidden">
        <span className="flex min-w-0 items-center gap-2.5">
          <BrandMark name={settings.businessName} logoUrl={logoUrl} />
          <span className="truncate font-display font-semibold">{settings.businessName}</span>
        </span>
        <Link href="/settings" aria-label={t("nav.settings")} className="grid size-11 place-items-center rounded-lg hover:bg-surface">
          <Settings className="size-5" />
        </Link>
      </header>

      <main className={cx("mx-auto w-full min-w-0 flex-1 px-4 pt-6 pb-28 md:px-8 md:pt-8 md:pb-12", wide ? "max-w-[1600px]" : "max-w-6xl")}>
        <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-line bg-white p-3 ps-4 text-sm">
          <Sparkles className="size-5 shrink-0 text-navy" aria-hidden />
          <p className="min-w-0 flex-1">{t("demo.banner")}</p>
          <button type="button" onClick={restartDemo} className="flex min-h-9 items-center gap-2 rounded-lg px-3 font-medium text-navy hover:bg-surface">
            <RotateCcw className="size-4" aria-hidden /> {t("demo.reset")}
          </button>
        </div>
        {children}
      </main>

      {/* Mobile bottom tabs: thumb-reachable */}
      <nav aria-label={t("nav.main")} className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(path, href) ? "page" : undefined}
            className={cx("flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium", isActive(path, href) ? "text-navy" : "text-muted")}
          >
            <Icon className={cx("size-5", isActive(path, href) && "stroke-[2.5]")} aria-hidden />
            {t(label)}
          </Link>
        ))}
      </nav>
    </div>
  );
}
