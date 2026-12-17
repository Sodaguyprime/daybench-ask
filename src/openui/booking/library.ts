import { createLibrary } from "@openuidev/react-lang";
import { BOOKING_COMPONENTS } from "./components";

/** The customer's screens (S12). Apart from the owner's library: these read the public page, not the store. */
export const bookingLibrary = createLibrary({ root: "Stack", components: BOOKING_COMPONENTS });
