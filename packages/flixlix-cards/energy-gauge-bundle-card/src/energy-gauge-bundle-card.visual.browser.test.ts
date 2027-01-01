import { energyCollection, fakeHass } from "@flixlix-cards/shared/testing/fake-hass";
import { mountCard } from "@flixlix-cards/shared/testing/mount-card";
import { expect, test } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";
import { EnergyGaugeBundleCard } from "./energy-gauge-bundle-card";

const hass = fakeHass({
  energyPreferences: {
    energy_sources: [
      { type: "grid", stat_energy_from: "sensor.import", stat_energy_to: "sensor.export" },
      { type: "solar", stat_energy_from: "sensor.solar" },
    ],
    device_consumption: [],
  },
  statistics: { "sensor.import": 5000, "sensor.export": 3000, "sensor.solar": 12000 },
  energyCollection: energyCollection(new Date(2026, 0, 1), new Date(2026, 0, 1, 23, 59, 59)),
});

test.for(["autarky", "self_consumption"])("%s gauge", async (gaugeType) => {
  const { card } = await mountCard(
    EnergyGaugeBundleCard,
    { type: "custom:energy-gauge-bundle-card", title: "Today", gauge_type: gaugeType },
    hass
  );
  await expect.element(page.elementLocator(card)).toMatchScreenshot(`${gaugeType}-gauge`);
});
