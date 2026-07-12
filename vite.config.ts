import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "/bioformulation-constellation/",
  build: {
    modulePreload: {
      polyfill: false,
    },
    sourcemap: true,
  },
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary"],
      include: ["src/domain/**/*.ts"],
      thresholds: {
        lines: 90,
        functions: 90,
        statements: 90,
        branches: 85,
      },
    },
  },
});
