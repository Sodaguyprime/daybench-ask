import type { LibraryExtension } from "@openuidev/react-lang";
import { DocumentExpiryList, StaffCard } from "./components";

const slots = ["Stack.children", "Grid.children"];

/** Staff documents domain: its components join the layout slots; its rules join the prompt. */
export const documents = {
  extension: {
    components: { add: [DocumentExpiryList, StaffCard].map((component) => ({ component, slots })) },
  } satisfies LibraryExtension,
  rules: [
    "For 'whose documents expire' or paperwork questions, show DocumentExpiryList (problems only unless they ask for everything).",
    "For a question about one person's document ('is Ravi's visa still valid?'), show DocumentExpiryList for that staff alias with includeValid true; for 'tell me about <staff member>', show StaffCard.",
    "Never say a document was renewed or a reminder was sent: the owner taps the button.",
  ],
};
