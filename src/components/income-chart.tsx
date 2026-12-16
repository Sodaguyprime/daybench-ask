"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useFmt } from "@/lib/use-fmt";
import type { Period } from "@/lib/money";
import { Money } from "./money";

export type Point = { key: string; value: number | null };

/**
 * One series, so no legend: the card title names it.
 * 2px navy line, faint area, recessive grid, crosshair + tooltip on hover.
 * Future days have no value, so the line stops at today.
 */
export function IncomeChart({ data, period }: { data: Point[]; period: Period }) {
  const f = useFmt();
  const rtl = f.dir === "rtl";
  // SVG presentation attributes cannot read CSS variables, so pass the brand colour directly.
  // The theme-resolved brand fill, so the line stays visible in dark mode (BRAND.md, Dark theme).
  const NAVY = "var(--brand)";

  const tick = (key: string) =>
    period === "year"
      ? f.month(key, { month: "short" })
      : period === "week"
        ? f.date(key, { weekday: "short" })
        : f.n(Number(key.slice(8)));

  const label = (key: string) => (period === "year" ? f.month(key) : f.date(key, { weekday: "long", day: "numeric", month: "long" }));

  return (
    <div className="h-64 w-full md:h-72" role="img" aria-label={f.t("home.chartLabel")}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={NAVY} stopOpacity={0.18} />
              <stop offset="100%" stopColor={NAVY} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis
            dataKey="key"
            reversed={rtl}
            tickFormatter={tick}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted)", fontSize: 12 }}
            interval={period === "month" ? 4 : 0}
            dy={6}
          />
          <YAxis
            orientation={rtl ? "right" : "left"}
            tickFormatter={(v: number) => new Intl.NumberFormat(f.locale, { notation: "compact" }).format(v / 1000)}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted)", fontSize: 12 }}
            width={40}
          />
          <Tooltip
            cursor={{ stroke: NAVY, strokeWidth: 1, strokeDasharray: "4 4" }}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as Point | undefined;
              if (!active || !p || p.value === null) return null;
              return (
                <div className="rounded-control bg-white px-3 py-2 text-sm shadow-pop">
                  <p className="text-muted">{label(p.key)}</p>
                  <Money value={p.value} className="mt-0.5 font-semibold" />
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={NAVY}
            strokeWidth={2}
            fill="url(#incomeFill)"
            connectNulls={false}
            dot={false}
            activeDot={{ r: 5, fill: NAVY, stroke: "var(--surface)", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
