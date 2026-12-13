import type { LibraryExtension } from "@openuidev/react-lang";
import { ExpenseBreakdown, IncomeChart, ProfitSummary, UnpaidList } from "./components";

const slots = ["Stack.children", "Grid.children"];

/** Money domain: its components join the layout slots; its rules join the prompt. */
export const money = {
  extension: {
    components: {
      add: [ProfitSummary, IncomeChart, ExpenseBreakdown, UnpaidList].map((component) => ({ component, slots })),
    },
  } satisfies LibraryExtension,
  rules: [
    "A named month means its first to last day; 'this month' means the 1st to today. With no period named, use this month.",
    "For 'how did <period> go' or profit questions, show ProfitSummary for that period, then IncomeChart (month for a month, year for a year, week for a week) with a date inside it.",
    "For spending questions, show ExpenseBreakdown for the period; pass the category when one is named (supplies, fuel, salary...).",
    "For 'who owes me' or unpaid questions, show UnpaidList, with a Stat of metric owed above it when a period is named.",
    "Never say a payment, reminder or expense was recorded: the owner taps the button.",
  ],
};
