import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
export default defineConfig({
  root: here(".."),
  // "server-only" blocks everything but Next.js. This runner is on the server too.
  resolve: { alias: { "server-only": here("./empty.ts") } },
  test: { include: ["eval/**/*.eval.ts"], testTimeout: 300_000 },
});
