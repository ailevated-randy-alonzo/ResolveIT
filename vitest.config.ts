import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    root: ".",
    include: ["tests/{unit,integration}/**/*.test.ts"],
    testTimeout: 15000,
    hookTimeout: 60000,
    fileParallelism: false,
  },
});
