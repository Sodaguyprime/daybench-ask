import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, IBM_Plex_Sans_Arabic, Newsreader } from "next/font/google";
import { APP_NAME } from "@/lib/brand";
import { THEME_COLOR, THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

// The three fonts from docs/spec/BRAND.md.
// Font 1: Hanken Grotesk for body, UI and numbers.
const hanken = Hanken_Grotesk({ variable: "--font-hanken", subsets: ["latin"], weight: ["400", "500", "600"] });
// Font 2: Newsreader for display, titles and the italic accent word.
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});
// Font 3: IBM Plex Sans Arabic, used for everything when the language is Arabic.
const arabic = IBM_Plex_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Bookings, staff, customers and money for a home-service business.",
  // A private business tool: keep it out of search engines.
  robots: { index: false, follow: false },
  // Lets people add the dashboard to their home screen so it opens full-screen like an app.
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
  // Phone numbers in the app are already links; stop iOS from guessing more.
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  // Phone browser bar matches the page; the theme script repoints it when the owner picks a theme.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLOR.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLOR.dark },
  ],
  // Lets the bottom tab bar sit above the iPhone home indicator.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the head script sets data-theme before React hydrates.
    <html lang="en" data-theme="light" suppressHydrationWarning className={`${hanken.variable} ${newsreader.variable} ${arabic.variable} h-full antialiased`}>
      <head>
        {/* Before first paint, so a dark page never flashes light (Next docs: preventing flash before hydration). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">
        {children}
      </body>
    </html>
  );
}
