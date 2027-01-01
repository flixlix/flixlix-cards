// PROTOTYPE: throwaway code, do not merge. Builds the prototype as static files to share.
import { fileURLToPath } from "node:url";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  root: here("."),
  base: "./",
  resolve: { alias: { "@/": here("../../../"), "#/": here("../../../") } },
  build: { outDir: here("../../../../dist-prototype"), emptyOutDir: true },
  plugins: [viteReact()],
});
