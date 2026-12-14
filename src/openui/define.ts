import type { z } from "zod/v4";
import { translate, type TKey } from "@/lib/i18n";
import type { Store } from "@/lib/store";

/** What an action handler gets: the live demo store and today's date (business local time). */
export type ActionContext = { store: Store; today: string };

/**
 * `undo` reverses the change (S1.1's toast offers it). Every action that changes data
 * should return one. It gets a fresh context when called: the store it closed over is stale.
 */
export type ActionResult = { ok: true; undo?: (ctx: ActionContext) => void } | { ok: false; error: string };

/** A refusal, explained in the app's language (the err.* strings). */
export function fail(store: Pick<Store, "settings">, key: TKey, vars?: Record<string, string | number>): ActionResult {
  return { ok: false, error: translate(store.settings.lang, key, vars) };
}

export type ActionHandler<S extends z.ZodType = z.ZodType> = {
  /** Checks the payload before anything touches the store. */
  schema: S;
  run: (payload: z.infer<S>, ctx: ActionContext) => ActionResult;
};

/** Typed helper for one domain action: the payload type comes from the schema. */
export function defineHandler<S extends z.ZodType>(handler: ActionHandler<S>): ActionHandler<S> {
  return handler;
}
