import type { LibraryExtension } from "@openuidev/react-lang";
import { DayTimeline, JobCard, StaffAvailability, WeekStrip } from "./components";

const slots = ["Stack.children", "Grid.children"];

/** Schedule domain: its components join the layout slots; its rules join the prompt. */
export const schedule = {
  extension: {
    components: {
      add: [DayTimeline, StaffAvailability, JobCard, WeekStrip].map((component) => ({ component, slots })),
    },
  } satisfies LibraryExtension,
  rules: [
    "Hours are 24h numbers: 3pm is 15, 9:30am is 9.5. Morning is 8 to 12, afternoon is 12 to 18, a whole day is 8 to 18.",
    "For 'who's free' or 'who can take' questions, show StaffAvailability for that day and hours; when a kind of job is named, pass only the staff whose role fits (an AC job needs the AC technician) plus the service alias, and the customer alias if one is named.",
    "For 'what's on' a day, show DayTimeline for that day; for a week, show WeekStrip, with a DayTimeline of the busiest-sounding day only if asked.",
    "To move, cancel or finish one job, show its JobCard found by date plus only the staff, customer and start hour the owner actually named (never guess an hour; use null to skip a prop); for a move, also set moveToDate and/or moveToHour. Never say the job was moved, cancelled or done: the owner taps the button.",
  ],
};
