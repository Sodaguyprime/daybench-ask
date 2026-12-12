import type { z } from "zod/v4";
import type { Store } from "@/lib/store";

/** What an action handler gets: the live demo store and today's date (business local time). */
export type ActionContext = { store: Store; today: string };

export type ActionResult = { ok: true } | { ok: false; error: string };

export type ActionHandler<S extends z.ZodType = z.ZodType> = {
  /** Checks the payload before anything touches the store. */
  schema: S;
  run: (payload: z.infer<S>, ctx: ActionContext) => ActionResult;
};

/** Typed helper for one domain action: the payload type comes from the schema. */
export function defineHandler<S extends z.ZodType>(handler: ActionHandler<S>): ActionHandler<S> {
  return handler;
}
