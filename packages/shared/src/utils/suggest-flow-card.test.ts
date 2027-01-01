import { describe, expect, test } from "vite-plus/test";
import { fakeEntity, fakeHass } from "../testing/fixtures";
import { suggestFlowCard } from "./suggest-flow-card";

const hassWith = (deviceClass: string, ...ids: string[]) =>
  fakeHass({
    states: Object.fromEntries(
      ids.map((id) => [id, fakeEntity(id, "100", { device_class: deviceClass })])
    ),
  });

const suggestPower = suggestFlowCard("power-flow-card-plus", "power");
const suggestEnergy = suggestFlowCard("energy-flow-card-plus", "energy");

describe("suggestFlowCard", () => {
  test("puts the picked sensor on its node and guesses the others", () => {
    const hass = hassWith(
      "power",
      "sensor.grid_power",
      "sensor.solar_power",
      "sensor.solar_roof_east_power"
    );

    expect(suggestPower(hass, "sensor.solar_roof_east_power")).toEqual({
      config: {
        type: "custom:power-flow-card-plus",
        entities: {
          grid: { entity: "sensor.grid_power" },
          solar: { entity: "sensor.solar_roof_east_power" },
        },
      },
    });
  });

  test.each(["sensor.grid_import_energy", "sensor.grid_export_energy"])(
    "pairs %s with the meter of the other direction",
    (picked) => {
      const hass = hassWith("energy", "sensor.grid_export_energy", "sensor.grid_import_energy");

      expect(suggestEnergy(hass, picked)?.config.entities.grid?.entity).toEqual({
        consumption: "sensor.grid_import_energy",
        production: "sensor.grid_export_energy",
      });
    }
  );

  test("reads battery discharge as consumption, also when another node was picked", () => {
    const hass = hassWith(
      "energy",
      "sensor.solar_energy",
      "sensor.battery_charge_energy",
      "sensor.battery_discharge_energy"
    );

    expect(suggestEnergy(hass, "sensor.solar_energy")?.config.entities.battery?.entity).toEqual({
      consumption: "sensor.battery_discharge_energy",
      production: "sensor.battery_charge_energy",
    });
  });

  test("an export meter without an import meter is not suggested as import", () => {
    const hass = hassWith("energy", "sensor.grid_export_energy");

    expect(suggestEnergy(hass, "sensor.grid_export_energy")).toBeNull();
  });

  test("a whole-home sensor needs a node for its energy to come from", () => {
    const picked = "sensor.home_consumption_power";

    expect(suggestPower(hassWith("power", picked), picked)).toBeNull();
    expect(
      suggestPower(hassWith("power", picked, "sensor.grid_power"), picked)?.config.entities
    ).toEqual({ grid: { entity: "sensor.grid_power" }, home: { entity: picked } });
  });

  test.each([
    "sensor.washing_machine_power",
    "sensor.home_office_power",
    "sensor.solar_power_forecast",
    "sensor.battery_grid_power",
    "sensor.does_not_exist",
  ])("stays out of the picker for %s", (picked) => {
    const hass = hassWith(
      "power",
      "sensor.grid_power",
      "sensor.washing_machine_power",
      "sensor.home_office_power",
      "sensor.solar_power_forecast",
      "sensor.battery_grid_power"
    );

    expect(suggestPower(hass, picked)).toBeNull();
  });

  test("the power card leaves energy sensors to the energy card, and the reverse", () => {
    const energy = hassWith("energy", "sensor.solar_energy");
    const power = hassWith("power", "sensor.solar_power");

    expect(suggestPower(energy, "sensor.solar_energy")).toBeNull();
    expect(suggestEnergy(power, "sensor.solar_power")).toBeNull();
  });

  test("survives Home Assistant's list-only preview without leaving a trace in the saved config", () => {
    const hass = hassWith("power", "sensor.solar_power");

    const entities = suggestPower(hass, "sensor.solar_power")?.config.entities;

    expect(entities).toHaveProperty("length", 0);
    expect(JSON.stringify(entities)).toBe('{"solar":{"entity":"sensor.solar_power"}}');
  });
});
