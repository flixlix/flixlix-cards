import {
  energyCollection,
  fakeHass,
  type FakeHassOptions,
  type StatisticsWindow,
} from "@flixlix-cards/shared/testing/fake-hass";
import { mountCard } from "@flixlix-cards/shared/testing/mount-card";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";
import { EnergyGaugeBundleCard } from "./energy-gauge-bundle-card";

const energyPreferences = {
  energy_sources: [
    { type: "grid", stat_energy_from: "sensor.import", stat_energy_to: "sensor.export" },
    { type: "solar", stat_energy_from: "sensor.solar" },
    { type: "battery", stat_energy_from: "sensor.discharge", stat_energy_to: "sensor.charge" },
  ],
  device_consumption: [],
};

const today = {
  "sensor.import": 5000,
  "sensor.export": 3000,
  "sensor.solar": 12000,
  "sensor.charge": 4000,
  "sensor.discharge": 2000,
};

const day = (date: number) => ({
  start: new Date(2026, 0, date),
  end: new Date(2026, 0, date, 23, 59, 59),
});

const mountGauge = (config: object = {}, options: FakeHassOptions = {}) =>
  mountCard(
    EnergyGaugeBundleCard,
    { type: "custom:energy-gauge-bundle-card", ...config },
    fakeHass({
      energyPreferences,
      statistics: today,
      energyCollection: energyCollection(day(2).start, day(2).end),
      ...options,
    })
  );

const gaugeOf = (root: ShadowRoot) => {
  const gauge = root.querySelector<HTMLElement>("ha-gauge");
  if (!gauge) {
    throw new Error("no gauge");
  }
  return gauge;
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("energy gauge bundle card", () => {
  test("shows the home's autarky over the selected period", async () => {
    const { root, text } = await mountGauge();
    expect(gaugeOf(root)).toMatchObject({
      valueText: "58.3",
      label: "%",
      min: 0,
      max: 100,
      needle: true,
      levels: [
        { level: 0, stroke: "var(--error-color)" },
        { level: 30, stroke: "var(--warning-color)" },
        { level: 70, stroke: "var(--success-color)" },
      ],
    });
    expect(text(".name")).toBe("Autarky");
    expect(text("ha-tooltip")).toBe("This card indicates how self-sufficient your home is.");
  });

  test("shows self-consumption as a colored bar instead of a needle", async () => {
    const { root, text } = await mountGauge({ gauge_type: "self_consumption" });
    const gauge = gaugeOf(root);
    expect(gauge).toMatchObject({ valueText: "75", needle: false, levels: undefined });
    expect(gauge.style.getPropertyValue("--gauge-color")).toBe("var(--success-color)");
    expect(text(".name")).toBe("Self Consumption");
  });

  test("applies the card's own range, unit, decimals, name, tooltip and thresholds", async () => {
    const { root, text } = await mountGauge({
      title: "Energy",
      min: 10,
      max: 90,
      unit_of_measurement: "pct",
      decimals: 0,
      needle: false,
      name: "Independence",
      tooltip: "My hint",
      severity: { green: 50 },
    });
    const gauge = gaugeOf(root);
    expect(gauge).toMatchObject({ valueText: "58", label: "pct", min: 10, max: 90 });
    expect(gauge.style.getPropertyValue("--gauge-color")).toBe("var(--success-color)");
    expect(text(".name")).toBe("Independence");
    expect(text("ha-tooltip")).toBe("My hint");
  });

  test("hides the name and the tooltip", async () => {
    const { root } = await mountGauge({ show: { name: false, tooltip: false } });
    expect(root.querySelector(".name, ha-tooltip, #info")).toBeNull();
  });

  test("follows the dashboard's period", async () => {
    const collection = energyCollection(day(2).start, day(2).end);
    const { root, settle } = await mountGauge(
      {},
      {
        energyCollection: collection,
        statistics: ({ start }: StatisticsWindow) =>
          start.getDate() === 1 ? { "sensor.import": 1000, "sensor.solar": 1000 } : today,
      }
    );
    collection.setPeriod(day(1).start, day(1).end);
    collection.refresh();
    await settle();
    expect(gaugeOf(root)).toMatchObject({ valueText: "50" });
  });

  test("shows today on a dashboard without a date picker and keeps it current", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    let solar = 1000;
    const { root, settle } = await mountGauge(
      {},
      {
        energyCollection: undefined,
        statistics: () => ({ "sensor.import": 1000, "sensor.solar": solar }),
      }
    );
    expect(gaugeOf(root)).toMatchObject({ valueText: "50" });

    solar = 3000;
    vi.advanceTimersByTime(10 * 60 * 1000);
    vi.useRealTimers();
    await settle();
    expect(gaugeOf(root)).toMatchObject({ valueText: "75" });
  });

  test.for([
    ["was never set up", null],
    ["has no solar or battery", { energy_sources: [{ type: "grid" }], device_consumption: [] }],
  ] as const)("says there is no data when the energy dashboard %s", async ([, preferences]) => {
    const { text } = await mountGauge(
      {},
      {
        energyPreferences: preferences && {
          energy_sources: [...preferences.energy_sources],
          device_consumption: [],
        },
      }
    );
    expect(text(".message")).toBe("There is no data to show.");
  });

  test("shows why the energy dashboard could not be read instead of loading forever", async () => {
    const { text } = await mountGauge({}, { energyPreferences: undefined });
    expect(text(".message")).toContain("energy/get_prefs");
  });

  test("opens the entity's details on a tap only when clickable", async () => {
    const opened: unknown[] = [];
    const clickGauge = async (config: object) => {
      const { card, root } = await mountGauge({ entity: "sensor.solar", ...config });
      card.addEventListener("hass-more-info", (event) => {
        opened.push("detail" in event ? event.detail : undefined);
      });
      gaugeOf(root).click();
    };
    await clickGauge({});
    expect(opened).toEqual([]);
    await clickGauge({ clickable: true });
    expect(opened).toEqual([{ entityId: "sensor.solar" }]);
  });

  test("has HA load its gauge and tooltip", async () => {
    const defined = customElements.get.bind(customElements);
    vi.spyOn(customElements, "get").mockImplementation((name) =>
      name === "ha-gauge" ? undefined : defined(name)
    );
    const createCardElement = vi.fn();
    vi.stubGlobal("loadCardHelpers", async () => ({ createCardElement }));
    const card = new EnergyGaugeBundleCard();
    document.body.append(card);
    await expect
      .poll(() => createCardElement.mock.calls)
      .toEqual([[{ type: "energy-self-sufficiency-gauge" }]]);
    card.remove();
  });
});
