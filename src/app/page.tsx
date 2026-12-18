import type { Metadata } from "next";
import { Landing } from "@/components/landing/landing";

// S11: the shared link opens here; the app itself lives at /app.
export const metadata: Metadata = {
  title: "Daybench Ask: ask your business a question, get a screen back",
  description:
    "A demo for small service businesses built with OpenUI. Ask a question and get a working screen with buttons that really book, charge and remind.",
  // The app stays out of search engines (root layout); this page is the one to find and share.
  robots: { index: true, follow: true },
};

export default function LandingPage() {
  return <Landing />;
}
