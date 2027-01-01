import { fakeEntity, fakeHass } from "@flixlix-cards/shared/testing/fixtures";
import { describe, expect, test } from "vite-plus/test";
import { suggestHomeFlow } from "./suggest-home-flow";

const sensor = (id: string, deviceClass: string) =>
  fakeEntity(id, "100", { device_class: deviceClass });

const hass = fakeHass({
  states: {
    "sensor.solar_power": sensor("sensor.solar_power", "power"),
    "sensor.grid_power": sensor("sensor.grid_power", "power"),
    "sensor.solar_energy": sensor("sensor.solar_energy", "energy"),
    "sensor.grid_import_energy": sensor("sensor.grid_import_energy", "energy"),
    "sensor.grid_export_energy": sensor("sensor.grid_export_energy", "energy"),
    "sensor.washing_machine_power": sensor("sensor.washing_machine_power", "power"),
  },
});

describe("suggestHomeFlow", () => {
  test("a power sensor suggests the live house", () => {
    expect(suggestHomeFlow(hass, "sensor.solar_power")).toEqual({
      config: {
        type: "custom:home-flow-card",
        solar: { entity: "sensor.solar_power" },
        grid: { entity: "sensor.grid_power" },
      },
    });
  });

  test("an energy sensor suggests the house in energy mode", () => {
    expect(suggestHomeFlow(hass, "sensor.solar_energy")).toEqual({
      config: {
        type: "custom:home-flow-card",
        mode: "energy",
        solar: { entity: "sensor.solar_energy" },
        grid: {
          entity: {
            consumption: "sensor.grid_import_energy",
            production: "sensor.grid_export_energy",
          },
        },
      },
    });
  });

  test("an appliance suggests nothing", () => {
    expect(suggestHomeFlow(hass, "sensor.washing_machine_power")).toBeNull();
  });
});
