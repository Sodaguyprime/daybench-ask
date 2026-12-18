"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  Home,
  IdCard,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Settings,
  Sparkles,
  Sun,
  Users,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";
import { restartDemo, useStore } from "@/lib/store";
import { useFmt } from "@/lib/use-fmt";
import type { TKey } from "@/lib/i18n";
import { initials } from "@/lib/format";
import { useSidebar } from "@/lib/sidebar";
import { useTheme } from "@/lib/use-theme";
import { cx } from "./ui";

const NAV = [
  { href: "/app", label: "nav.home", icon: Home },
  { href: "/app/calendar", label: "nav.calendar", icon: CalendarDays },
  { href: "/app/bookings", label: "nav.bookings", icon: ClipboardList },
  { href: "/app/customers", label: "nav.customers", icon: Users },
  { href: "/app/team", label: "nav.team", icon: IdCard },
  { href: "/app/money", label: "nav.money", icon: Wallet },
] as const satisfies readonly { href: string; label: TKey; icon: unknown }[];

/** Business logo, or its first letter on a brand-colour circle. */
export function BrandMark({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  if (logoUrl)
    // eslint-disable-next-line @next/next/no-img-element -- signed Storage URLs expire; next/image would cache them
    return <img src={logoUrl} alt="" className="size-8 shrink-0 rounded-full object-contain" />;
  return (
    <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-brand font-display text-base text-white">
      {initials(name)[0]}
    </span>
  );
}

const SIDE_ITEM = "flex min-h-11 items-center gap-3 rounded-full px-3.5 text-sm font-medium transition-colors";

function isActive(path: string, href: string) {
  return href === "/app" ? path === "/app" : path.startsWith(href);
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const store = useStore();
  const { settings } = store;
  const logoUrl = store.fileUrl(settings.logoPath);
  const { t } = useFmt();
  const [collapsed, setCollapsed] = useSidebar();
  const { theme, setPref } = useTheme();
  // One tap flips to the other theme; Settings also offers "match my device".
  const flipTheme = () => setPref(theme === "dark" ? "light" : "dark");
  const themeLabel = t(theme === "dark" ? "theme.toLight" : "theme.toDark");
  const ThemeIcon = theme === "dark" ? Sun : Moon;
  // Pages outside the tab bar: where the phone back arrow leads.
  const up = path.startsWith("/app/settings/") ? "/app/settings" : path.startsWith("/app/settings") ? "/app" : null;
  // The calendar is a 7-column grid: let it use the whole width instead of the reading-width cap.
  const wide = path.startsWith("/app/calendar");

  return (
    <div className="min-h-screen bg-page md:flex">
      {/* Desktop sidebar: a white panel floating on the page (Craft nav). Collapses to icons so wide pages get the room. */}
      <aside
        className={cx(
          "sticky top-4 m-4 me-0 hidden h-[calc(100vh-2rem)] shrink-0 flex-col overflow-hidden rounded-card bg-white shadow-bar transition-[width] duration-200 ease-out motion-reduce:transition-none md:flex",
          collapsed ? "w-[72px]" : "w-60",
        )}
      >
        <div className={cx("flex h-16 shrink-0 items-center gap-2.5 px-5", collapsed && "justify-center px-0")}>
          <BrandMark name={settings.businessName} logoUrl={logoUrl} />
          <span className={cx("truncate font-display text-lg", collapsed && "sr-only")}>{settings.businessName}</span>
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
                isActive(path, href) ? "bg-brand text-white" : "text-ink hover:bg-fill",
              )}
            >
              <Icon className="size-5 shrink-0" strokeWidth={1.5} aria-hidden />
              <span className={cx("truncate", collapsed && "sr-only")}>{t(label)}</span>
            </Link>
          ))}
        </nav>
        <div className="flex flex-col gap-1 border-t border-line p-3">
          <Link
            href="/app/settings"
            title={collapsed ? t("nav.settings") : undefined}
            aria-current={isActive(path, "/app/settings") ? "page" : undefined}
            className={cx(SIDE_ITEM, collapsed && "justify-center px-0", isActive(path, "/app/settings") ? "bg-brand text-white" : "hover:bg-fill")}
          >
            <Settings className="size-5 shrink-0" strokeWidth={1.5} aria-hidden />
            <span className={cx("truncate", collapsed && "sr-only")}>{t("nav.settings")}</span>
          </Link>
          <button
            type="button"
            onClick={restartDemo}
            title={collapsed ? t("demo.reset") : undefined}
            className={cx(SIDE_ITEM, "text-start text-muted hover:bg-fill hover:text-ink", collapsed && "justify-center px-0")}
          >
            <RotateCcw className="size-5 shrink-0" strokeWidth={1.5} aria-hidden />
            <span className={cx("truncate", collapsed && "sr-only")}>{t("demo.reset")}</span>
          </button>
          <button
            type="button"
            onClick={flipTheme}
            title={collapsed ? themeLabel : undefined}
            className={cx(SIDE_ITEM, "text-start text-muted hover:bg-fill hover:text-ink", collapsed && "justify-center px-0")}
          >
            <ThemeIcon className="size-5 shrink-0" strokeWidth={1.5} aria-hidden />
            <span className={cx("truncate", collapsed && "sr-only")}>{themeLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-expanded={!collapsed}
            title={collapsed ? t("nav.expand") : undefined}
            className={cx(SIDE_ITEM, "text-start text-muted hover:bg-fill hover:text-ink", collapsed && "justify-center px-0")}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-5 shrink-0 rtl:-scale-x-100" strokeWidth={1.5} aria-hidden />
            ) : (
              <PanelLeftClose className="size-5 shrink-0 rtl:-scale-x-100" strokeWidth={1.5} aria-hidden />
            )}
            <span className={cx("truncate", collapsed && "sr-only")}>{collapsed ? t("nav.expand") : t("nav.collapse")}</span>
          </button>
        </div>
      </aside>

      {/* Mobile top bar: sits on the page, no rule under it. */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-page/90 px-4 backdrop-blur md:hidden">
        <span className="flex min-w-0 items-center gap-2.5">
          {/* Settings isn't in the tab bar, so give it a way back on phones. */}
          {up && (
            <Link href={up} aria-label={t("common.back")} className="-ms-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-fill">
              <ArrowLeft className="size-5 rtl:-scale-x-100" strokeWidth={1.5} aria-hidden />
            </Link>
          )}
          <BrandMark name={settings.businessName} logoUrl={logoUrl} />
          <span className="truncate font-display text-lg">{settings.businessName}</span>
        </span>
        <span className="-me-2 flex shrink-0 items-center">
          <button type="button" onClick={flipTheme} aria-label={themeLabel} className="grid size-11 place-items-center rounded-full hover:bg-fill">
            <ThemeIcon className="size-5" strokeWidth={1.5} aria-hidden />
          </button>
          <Link href="/app/settings" aria-label={t("nav.settings")} className="grid size-11 place-items-center rounded-full hover:bg-fill">
            <Settings className="size-5" strokeWidth={1.5} aria-hidden />
          </Link>
        </span>
      </header>

      <main className={cx("mx-auto w-full min-w-0 flex-1 px-4 pt-4 pb-32 md:px-8 md:pt-8 md:pb-12", wide ? "max-w-[1600px]" : "max-w-[1120px]")}>
        <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-card border border-line bg-white/60 py-2 ps-4 pe-2 text-sm md:rounded-full">
          <Sparkles className="size-4 shrink-0 text-ink" strokeWidth={1.5} aria-hidden />
          <p className="min-w-0 flex-1 text-ink-soft">{t("demo.banner")}</p>
          <button type="button" onClick={restartDemo} className="flex min-h-11 items-center gap-2 rounded-full px-3 font-medium text-ink hover:bg-fill">
            <RotateCcw className="size-4" strokeWidth={1.5} aria-hidden /> {t("demo.reset")}
          </button>
        </div>
        {/* A new screen eases in (S7.4). Keyed by path so each page gets its own entrance. */}
        <div key={path} className="animate-fade">
          {children}
        </div>
      </main>

      {/* Mobile tabs: a white pill floating above the safe area, thumb-reachable. */}
      <nav
        aria-label={t("nav.main")}
        className="fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-30 grid grid-cols-6 rounded-full bg-white px-1 shadow-bar md:hidden"
      >
        {NAV.map(({ href, label, icon: Icon }) => {
          const on = isActive(path, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={on ? "page" : undefined}
              className={cx("flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 text-xs font-medium", on ? "text-ink" : "text-muted")}
            >
              <span className={cx("grid h-7 w-11 place-items-center rounded-full transition-colors", on && "bg-brand text-white")}>
                <Icon className="size-5" strokeWidth={1.5} aria-hidden />
              </span>
              <span className="max-w-full truncate">{t(label)}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
