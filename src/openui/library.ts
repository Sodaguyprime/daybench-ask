import { createLibrary } from "@openuidev/react-lang";
import { core } from "./domains/core";
// One import line per domain, plus one .extend() below (see docs/plan/domain-recipe.md).
import { money } from "./domains/money";
import { schedule } from "./domains/schedule";
import { documents } from "./domains/documents";

export const library = createLibrary({ root: "Stack", components: core.components }).extend(money.extension).extend(schedule.extension).extend(documents.extension);
