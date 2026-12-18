import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

// What the browser may load and connect to. The model is called from our own /api/ask route,
// so the page only ever talks to its own origin.
const csp = [
  "default-src 'self'",
  // Next.js needs inline scripts to start the page (and eval for hot reload in development).
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  // A demo with sample data only, so it may be embedded (portfolio, hackathon page).
  "frame-ancestors *",
].join("; ");

const headers = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The microphone is allowed for this site only, for voice questions.
  { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  reactCompiler: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers }];
  },
  // S11: the landing page took "/", and the app moved under /app. Old links to app pages still land.
  async redirects() {
    return ["calendar", "bookings", "customers", "team", "money", "settings"].map((page) => ({
      source: `/${page}/:rest*`,
      destination: `/app/${page}/:rest*`,
      permanent: false,
    }));
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
