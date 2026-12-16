import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Build output is the Forge Custom UI resource (manifest `main`).
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: {
    outDir: "../static/verge-care",
    emptyOutDir: true,
  },
});
