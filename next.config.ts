import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

// Next only reads env files from this folder; also load the repo-root ones. loadEnvFile never overrides existing
// variables, so the first file listed wins. (--env-file flags can't be used: Next re-spawns with them in NODE_OPTIONS.)
for (const file of [".env.local", ".env", "../.env.local", "../.env"]) {
  const full = path.resolve(__dirname, file);
  if (fs.existsSync(full)) process.loadEnvFile(full);
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "standalone",
  // The app root is this folder. A stray lockfile higher up the repo would otherwise be picked as the workspace root.
  turbopack: { root: path.resolve(__dirname) },
};
export default nextConfig;
