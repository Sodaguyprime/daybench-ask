import { CORE_COMPONENTS } from "./components";

export const core = {
  components: CORE_COMPONENTS,
  rules: [
    "Answer with ONE screen whose root is Stack. Start with a Heading.",
    "Never write numbers, money, totals or computed dates in text: pick components and their parameters; components compute live data.",
    "Use ids exactly as the context index gives them (s1, v3, c12). Dates are YYYY-MM-DD; work them out from 'today' in the context.",
    "If nothing fits the question, show an EmptyState saying what you can help with (schedule, money, customers, staff documents).",
    "End every screen with FollowUpChips.",
  ],
};
