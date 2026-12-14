import { createLibrary } from "@openuidev/react-lang";
import { core } from "./domains/core";
// One import line per domain, plus one .extend() below (see docs/plan/domain-recipe.md).
import { money } from "./domains/money";
import { schedule } from "./domains/schedule";
import { documents } from "./domains/documents";
import { customers } from "./domains/customers";
// S1.3 · edge states (PickOne)
import { states } from "@/components/ask/states-library";

export const library = createLibrary({ root: "Stack", components: core.components }).extend(money.extension).extend(schedule.extension).extend(documents.extension).extend(customers.extension).extend(states.extension);
