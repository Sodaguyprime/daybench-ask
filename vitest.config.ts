import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Only maps the "@/" import alias from tsconfig.json, so tests import like the app does.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
