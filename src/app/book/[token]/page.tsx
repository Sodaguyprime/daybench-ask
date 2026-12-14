import type { Metadata } from "next";
import { BookingPage } from "@/components/booking-link-page";

export const metadata: Metadata = { title: "Book a visit", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** S10: the public page customers open from the owner's shared link. Outside the app shell and its store. */
export default async function Page({ params }: PageProps<"/book/[token]">) {
  const { token } = await params;
  return <BookingPage token={token} />;
}
