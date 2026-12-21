import path from "node:path";
import { defineConfig } from "vitest/config";
// Pure logic runs in node. Component tests opt in to jsdom with a `// @vitest-environment jsdom` docblock.
// Reports: `npm run test:ci` writes reports/junit.xml; coverage (text, json-summary, lcov, cobertura, html) goes to coverage/.
export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname) } },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    environment: "node",
    // jsdom + MUI + animation tests are CPU-heavy; on a cold cache or a busy CI agent the first render in a file can
    // exceed Vitest's 5s default (seen once as a spurious timeout on a green suite). Unhandled errors still fail the run.
    testTimeout: 20_000,
    hookTimeout: 20_000,
    coverage: {
      provider: "v8",
      include: ["lib/**", "hooks/**", "components/**"],
      exclude: ["**/*.d.ts"],
      reporter: ["text-summary", "json-summary", "lcov", "cobertura", "html"],
      reportsDirectory: "coverage",
    },
  },
});
