import { generateSystemPrompt } from "@openuidev/lang-core";
import { core } from "./domains/core";
import { library } from "./library";
// One import line per domain (see docs/plan/domain-recipe.md).
import { money } from "./domains/money";
import { schedule } from "./domains/schedule";
import { documents } from "./domains/documents";
import { customers } from "./domains/customers";
// S1.3 · edge-state rules
import { states } from "@/components/ask/states-library";

const PREAMBLE =
  "You are the screen builder for a small home-services business app. The owner asks a question; you answer with one screen built from the components below.";

/** Cloud mode: the gateway fills in the OpenUI Lang syntax guide and repairs output as it streams (D23). */
export const SYSTEM_PROMPT = generateSystemPrompt({
  cloud: true,
  library: library.toSpec(),
  promptOptions: { preamble: PREAMBLE, additionalRules: [...core.rules, ...money.rules, ...schedule.rules, ...documents.rules, ...customers.rules, ...states.rules] },
});
