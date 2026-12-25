import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// The same "@/..." shortcut that tsconfig.json gives the app, so tests can import route files.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
