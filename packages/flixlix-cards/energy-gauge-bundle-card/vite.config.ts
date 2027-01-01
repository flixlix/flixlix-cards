import { createCardConfig } from "@flixlix-cards/bundler";
import { defineConfig } from "vite-plus";

export default defineConfig(
  createCardConfig({
    entry: "src/energy-gauge-bundle-card.ts",
    name: "energy-gauge-bundle-card",
    port: 5007,
  })
);
