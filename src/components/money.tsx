"use client";

import { useFmt } from "@/lib/use-fmt";
import type { Baisa } from "@/lib/types";

/**
 * The new Omani rial sign has no font support yet, so it is drawn from an
 * image used as a mask: it takes the text colour (works on navy and white).
 * Height = 0.72em ≈ digit height of Inter, sitting on the baseline like a digit.
 */
export function RialSign({ label }: { label: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      className="inline-block shrink-0 bg-current align-baseline"
      style={{
        height: "0.72em",
        width: "calc(0.72em * 1.9)",
        maskImage: "url(/omr-symbol.png)",
        WebkitMaskImage: "url(/omr-symbol.png)",
        maskSize: "contain",
        WebkitMaskSize: "contain",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: "center",
        WebkitMaskPosition: "center",
      }}
    />
  );
}

/**
 * Money amount. Symbol always sits to the left of the number, also in Arabic,
 * so the block is forced LTR. `short` drops ",000" decimals for whole amounts.
 */
export function Money({ value, short, className }: { value: Baisa; short?: boolean; className?: string }) {
  const f = useFmt();
  if (f.currency !== "OMR") {
    return <span className={`num whitespace-nowrap ${className ?? ""}`}>{f.moneyText(value)}</span>;
  }
  return (
    <span dir="ltr" className={`num inline-flex items-baseline gap-[0.25em] whitespace-nowrap ${className ?? ""}`}>
      <RialSign label={f.t("cur.rialSymbol")} />
      <span>{f.number(value, short)}</span>
    </span>
  );
}
