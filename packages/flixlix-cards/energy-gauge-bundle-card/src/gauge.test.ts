import { type EnergyPreferences } from "@flixlix-cards/shared/utils/energy-dashboard-entities";
import { describe, expect, test } from "vite-plus/test";
import { energyMeters, gaugeValue, severityColor, severityLevels } from "./gauge";

const preferences = (energy_sources: EnergyPreferences["energy_sources"]): EnergyPreferences => ({
  energy_sources,
  device_consumption: [],
});

const solar = { type: "solar", stat_energy_from: "solar" };
const battery = { type: "battery", stat_energy_from: "discharge", stat_energy_to: "charge" };

describe("energyMeters", () => {
  test("reads every grid connection of current Home Assistant", () => {
    expect(
      energyMeters(
        preferences([
          { type: "grid", stat_energy_from: "import", stat_energy_to: "export" },
          { type: "grid", stat_energy_from: "import_night", stat_energy_to: null },
          solar,
          battery,
        ])
      )
    ).toEqual({
      gridImport: ["import", "import_night"],
      gridExport: ["export"],
      solar: ["solar"],
      batteryDischarge: ["discharge"],
      batteryCharge: ["charge"],
    });
  });

  test("reads the tariff lists of a grid source before Home Assistant 2026.3", () => {
    expect(
      energyMeters(
        preferences([
          {
            type: "grid",
            flow_from: [{ stat_energy_from: "import" }, { stat_energy_from: "import_night" }],
            flow_to: [{ stat_energy_to: "export" }],
          },
          solar,
        ])
      )
    ).toMatchObject({ gridImport: ["import", "import_night"], gridExport: ["export"] });
  });

  test("needs a grid and either solar or a battery", () => {
    const grid = { type: "grid", stat_energy_from: "import" };
    expect(energyMeters(preferences([grid]))).toBeNull();
    expect(energyMeters(preferences([solar, battery]))).toBeNull();
    expect(energyMeters(preferences([grid, battery]))).not.toBeNull();
  });
});

describe("gaugeValue", () => {
  const meters = {
    gridImport: ["import", "import_night"],
    gridExport: ["export"],
    solar: ["solar"],
    batteryDischarge: ["discharge"],
    batteryCharge: ["charge"],
  };
  const growth = {
    import: 3000,
    import_night: 2000,
    export: 3000,
    solar: 12000,
    discharge: 2000,
    charge: 4000,
  };

  test("autarky is the share of home consumption not imported", () => {
    expect(gaugeValue("autarky", meters, growth)).toBeCloseTo((7 / 12) * 100);
  });

  test("self-consumption is the share of solar not exported", () => {
    expect(gaugeValue("self_consumption", meters, growth)).toBe(75);
  });

  test("autarky stays at 0 when the grid also charged the battery", () => {
    expect(gaugeValue("autarky", meters, { import: 10000, charge: 5000 })).toBe(0);
  });

  test("self-consumption stays at 0 when the battery exported more than the sun gave", () => {
    expect(gaugeValue("self_consumption", meters, { solar: 1000, export: 3000 })).toBe(0);
  });

  test("a period without energy is 0", () => {
    expect(gaugeValue("autarky", meters, {})).toBe(0);
    expect(gaugeValue("self_consumption", meters, {})).toBe(0);
  });
});

describe("severity", () => {
  const severity = { green: 70, yellow: 30, red: 0 };

  test.for([
    [0, "var(--error-color)"],
    [29.9, "var(--error-color)"],
    [30, "var(--warning-color)"],
    [70, "var(--success-color)"],
  ] as const)("%d is %s", ([value, color]) => {
    expect(severityColor(value, severity)).toBe(color);
  });

  test("a single threshold works, with the normal color below it", () => {
    expect(severityColor(80, { green: 50 })).toBe("var(--success-color)");
    expect(severityColor(20, { green: 50 })).toBe("var(--info-color)");
  });

  test("levels are sorted by threshold, whatever their order in the config", () => {
    expect(severityLevels({ green: 0, red: 80, yellow: 40 }).map(({ level }) => level)).toEqual([
      0, 40, 80,
    ]);
  });
});
