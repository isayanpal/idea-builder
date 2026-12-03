import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "server-only": root("./tests/server-only-stub.ts"),
      "@": root("./src"),
    },
  },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
