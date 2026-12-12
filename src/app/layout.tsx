import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Inter, Plus_Jakarta_Sans } from "next/font/google";
import { APP_NAME } from "@/lib/brand";
import "./globals.css";

// Font 1: Inter for all body text, tables and numbers.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
// Font 2: Plus Jakarta Sans for headings only.
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["600", "700"],
});
// Font 3: IBM Plex Sans Arabic, used for everything when the language is Arabic.
const arabic = IBM_Plex_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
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
  themeColor: "#ffffff",
  // Lets the bottom tab bar sit above the iPhone home indicator.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable} ${arabic.variable} h-full antialiased`}>
      <body className="min-h-full">
        {children}
      </body>
    </html>
  );
}
