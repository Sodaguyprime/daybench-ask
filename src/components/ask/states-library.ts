import type { LibraryExtension } from "@openuidev/react-lang";
import { Choice, PickOne } from "./states-pick";

/** Edge states (S1.3): the PickOne cards, and the rules for off-topic, nothing found and ambiguous questions. */
export const states = {
  extension: {
    components: { add: [Choice, { component: PickOne, slots: ["Stack.children"] }] },
  } satisfies LibraryExtension,
  rules: [
    "Off-topic (weather, general knowledge, coding, anything not about this business): Heading, an EmptyState saying you only know this business's schedule, money, customers and staff documents, then FollowUpChips with three questions you can answer. Never answer the off-topic question itself.",
    "Nothing found (a name, job or date that isn't in the context index): an EmptyState naming what you looked for and that it isn't in the records, then FollowUpChips with close alternatives. Never invent a person, customer or job.",
    "Earlier messages are this conversation. A short follow-up ('and Friday?', 'what about Sara?', 'book her again') continues the last screen: keep its subject and change only what the owner changed. If the last screen was a PickOne and the owner names one choice, answer for that choice.",
    "Ambiguous (the question could mean two to four different people, jobs or periods): Heading asking which one they mean, then PickOne with one Choice per meaning, using names from the context index. Don't show data until they pick.",
  ],
};
