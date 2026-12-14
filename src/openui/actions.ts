import { fail, type ActionContext, type ActionHandler, type ActionResult } from "./define";
// One import line per domain (see docs/plan/domain-recipe.md).
import { moneyActions } from "./domains/money/actions";
import { scheduleActions } from "./domains/schedule/actions";
import { documentActions } from "./domains/documents/actions";
import { customerActions } from "./domains/customers/actions";

export type { ActionContext, ActionResult } from "./define";

const REGISTRY: Record<string, ActionHandler> = {
  ...moneyActions,
  ...scheduleActions,
  ...documentActions,
  ...customerActions,
};

/**
 * Runs a component's action against the store. The payload is checked first;
 * an unknown action or a bad payload changes nothing.
 */
export function dispatch(name: string, payload: unknown, ctx: ActionContext): ActionResult {
  const handler = Object.hasOwn(REGISTRY, name) ? REGISTRY[name] : undefined;
  if (!handler) return fail(ctx.store, "err.unknownAction", { name });
  const parsed = handler.schema.safeParse(payload);
  if (!parsed.success) return fail(ctx.store, "err.badPayload", { name });
  return handler.run(parsed.data, ctx);
}
