"use client";

import { defineComponent, useTriggerAction } from "@openuidev/react-lang";
import { z } from "zod/v4";
import { useStore } from "@/lib/store";
import { useFmt } from "@/lib/use-fmt";

export const UnpaidList = defineComponent({
  name: "UnpaidList",
  description: "Completed jobs not fully paid yet, computed live, newest first, each with a Mark paid button.",
  props: z.object({}),
  component: function UnpaidListView() {
    const store = useStore();
    const fmt = useFmt();
    const trigger = useTriggerAction();
    const owing = store.bookings.filter((b) => store.owedFor(b) > 0).sort((a, b) => b.date.localeCompare(a.date));
    if (owing.length === 0) return <p className="rounded-xl border border-line p-5 text-muted">Everyone has paid.</p>;
    return (
      <ul className="divide-y divide-line rounded-xl border border-line bg-white">
        {owing.map((b) => {
          const name = store.customer(b.customerId)?.name ?? "—";
          return (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{name}</p>
                <p className="text-sm text-muted">
                  {fmt.date(b.date)} · {store.service(b.serviceId)?.name}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="num font-medium">{fmt.moneyText(store.owedFor(b))}</span>
                <button
                  type="button"
                  onClick={() => trigger(`Mark ${name} paid`, undefined, { type: "markPaid", params: { bookingId: b.id } })}
                  className="min-h-11 rounded-lg bg-navy px-4 text-sm font-medium text-white hover:bg-navy-hover"
                >
                  Mark paid
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    );
  },
});
