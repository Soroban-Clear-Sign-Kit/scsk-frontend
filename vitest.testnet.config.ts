import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],
    include: ["test/integration/**/*.test.{ts,tsx}"],
    testTimeout: 30000,
  },
});
