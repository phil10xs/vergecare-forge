import { fileURLToPath } from "url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Build output is the Forge Custom UI resource (manifest `main`).
// VC_E2E=1 swaps @forge/bridge for a stub: the real bridge throws at
// import outside Atlassian products, which would kill automated runs.
export default defineConfig({
  plugins: [react()],
  base: "./",
  resolve: process.env.VC_E2E
    ? {
        alias: {
          "@forge/bridge": fileURLToPath(new URL("./src/bridge-stub.ts", import.meta.url)),
        },
      }
    : undefined,
  build: {
    outDir: "../static/verge-care",
    emptyOutDir: true,
  },
});
