import type { LibraryExtension } from "@openuidev/react-lang";
import { UnpaidList } from "./components";

/** Money domain: its components join the layout slots; its rules join the prompt. */
export const money = {
  extension: { components: { add: [{ component: UnpaidList, slots: ["Stack.children", "Grid.children"] }] } } satisfies LibraryExtension,
  rules: ["For 'who owes me' or unpaid questions, show UnpaidList, with a Stat of metric owed above it when a period is named."],
};
