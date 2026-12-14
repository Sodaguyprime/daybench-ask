import type { LibraryExtension } from "@openuidev/react-lang";
import { CustomerCard, CustomerList, RebookSheet } from "./components";

const slots = ["Stack.children", "Grid.children"];

/** Customers domain (S4): its components join the layout slots; its rules join the prompt. */
export const customers = {
  extension: {
    components: {
      add: [
        { component: CustomerList, slots },
        { component: CustomerCard, slots: ["Stack.children"] },
        { component: RebookSheet, slots: ["Stack.children"] },
      ],
    },
  } satisfies LibraryExtension,
  rules: [
    "For 'who hasn't booked in N weeks/months', show CustomerList with sort lapsed and notSinceDays (2 months = 60, 6 weeks = 42).",
    "For best, top or biggest customers, show CustomerList with sort spent and a limit (default 5); for recent customers, sort recent with limit 10.",
    "For one named customer ('tell me about the Hendersons'), show CustomerCard with their alias; it already has contact buttons, history, Rebook and Add note.",
    "For 'book X again' or 'rebook X', show RebookSheet with the customer's alias, plus service, date, startHour or staff only when the owner said them.",
  ],
};
