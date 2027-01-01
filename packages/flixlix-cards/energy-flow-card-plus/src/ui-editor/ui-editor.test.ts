import { fakeHass, sensor } from "@flixlix-cards/shared/preview/fake-hass";
import {
  change,
  formWith,
  mountFlowCardEditor,
  query,
  shownOptions,
} from "@flixlix-cards/shared/testing/flow-card-editor";
import { type PowerFlowCardPlusConfig, TOPOLOGIES } from "@flixlix-cards/shared/types";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";
import { EnergyFlowCardPlusEditor } from "./ui-editor";

const { loadHaFormMock } = vi.hoisted(() => ({
  loadHaFormMock: vi.fn(),
}));

vi.mock("@flixlix-cards/shared/ui-editor/utils/load-ha-form", () => ({
  loadHaForm: loadHaFormMock,
}));

const TYPE = "custom:energy-flow-card-plus";

const editorConfig = (options: Record<string, unknown>) =>
  ({ type: TYPE, ...options }) as PowerFlowCardPlusConfig;

const mountEditor = (options: Record<string, unknown>) =>
  mountFlowCardEditor(
    new EnergyFlowCardPlusEditor(),
    fakeHass({ states: { "sensor.grid": sensor("5200", { unit: "kWh", name: "Grid meter" }) } }),
    editorConfig(options)
  );

describe("energy flow ui editor", () => {
  beforeEach(() => {
    loadHaFormMock.mockReset();
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  test("loads ha-form when attached", async () => {
    await mountEditor({ entities: {} });

    expect(loadHaFormMock).toHaveBeenCalledTimes(1);
  });

  test.each([
    { legacy: { wh_threshold: 900 }, current: { kilo_threshold: 900 } },
    { legacy: { wh_kwh_threshold: 1200 }, current: { kilo_threshold: 1200 } },
    { legacy: { wh_decimals: 1 }, current: { base_decimals: 1 } },
    { legacy: { kwh_decimals: 2 }, current: { kilo_decimals: 2 } },
    { legacy: { mwh_decimals: 3 }, current: { mega_decimals: 3 } },
  ])("converting $legacy rewrites it to $current", async ({ legacy, current }) => {
    const { editor, lastConfig } = await mountEditor({ entities: {}, ...legacy });

    query(editor, ".legacy-fields-alert-button").click();

    expect(lastConfig()).toEqual({
      type: "custom:energy-flow-card-plus",
      entities: {},
      ...current,
    });
  });

  test("wh_kwh_threshold wins over wh_threshold and both are removed", async () => {
    const { editor, lastConfig } = await mountEditor({
      entities: {},
      wh_threshold: 900,
      wh_kwh_threshold: 1200,
    });

    query(editor, ".legacy-fields-alert-button").click();

    expect(lastConfig()).toEqual({
      type: "custom:energy-flow-card-plus",
      entities: {},
      kilo_threshold: 1200,
    });
  });

  test("converting keeps current fields over their legacy names and drops the legacy values", async () => {
    const { editor, lastConfig } = await mountEditor({
      entities: {},
      wh_kwh_threshold: 1200,
      wh_decimals: 1,
      kwh_decimals: 2,
      mwh_decimals: 3,
      kilo_threshold: 5000,
      base_decimals: 0,
      kilo_decimals: 1,
      mega_decimals: 2,
    });

    query(editor, ".legacy-fields-alert-button").click();

    expect(lastConfig()).toEqual({
      type: "custom:energy-flow-card-plus",
      entities: {},
      kilo_threshold: 5000,
      base_decimals: 0,
      kilo_decimals: 1,
      mega_decimals: 2,
    });
  });

  test("converting leaves unrelated options and legacy individual slots untouched", async () => {
    const options = {
      title: "Home",
      clickable_entities: true,
      entities: {
        grid: { entity: "sensor.grid" },
        individual1: { entity: "sensor.legacy_1" },
      },
    };
    const { editor, lastConfig } = await mountEditor({
      ...options,
      wh_threshold: 900,
      wh_kwh_threshold: 1200,
      wh_decimals: 1,
      kwh_decimals: 2,
      mwh_decimals: 3,
    });

    query(editor, ".legacy-fields-alert-button").click();

    expect(lastConfig()).toMatchObject({ type: "custom:energy-flow-card-plus", ...options });
  });

  test("the conversion alert disappears once nothing legacy is left", async () => {
    const { editor, click } = await mountEditor({
      entities: {},
      wh_threshold: 900,
      wh_kwh_threshold: 1200,
      wh_decimals: 1,
      kwh_decimals: 2,
      mwh_decimals: 3,
    });

    await click(".legacy-fields-alert-button");

    expect(editor.shadowRoot?.querySelector(".legacy-fields-alert")).toBeNull();
  });

  test("converting legacy individual slots appends them to entities.individual", async () => {
    const { editor, lastConfig } = await mountEditor({
      entities: {
        individual: [{ entity: "sensor.existing" }],
        individual1: { entity: "sensor.legacy_1" },
        individual2: [{ entity: "sensor.legacy_2" }, { entity: "sensor.legacy_3" }],
      },
    });

    query(editor, ".legacy-fields-alert-button").click();

    const config = lastConfig();
    expect(config?.entities.individual).toEqual([
      { entity: "sensor.existing" },
      { entity: "sensor.legacy_1" },
      { entity: "sensor.legacy_2" },
      { entity: "sensor.legacy_3" },
    ]);
    expect(config?.entities).not.toHaveProperty("individual1");
    expect(config?.entities).not.toHaveProperty("individual2");
  });

  test("a new grid starts with a sensor per direction, as energy meters count one each", async () => {
    const { editor, click, lastConfig } = await mountEditor({
      entities: { solar: { entity: "sensor.pv" } },
    });

    await click(".add-node.grid");
    expect(shownOptions(editor, ".node.grid")).toContain("entity.consumption");

    change(formWith(editor, ".node.grid", "entity.consumption"), {
      entity: { consumption: "sensor.grid" },
    });
    expect(lastConfig()?.entities.grid).toEqual({ entity: { consumption: "sensor.grid" } });
  });

  test("a meter's lifetime total is neither shown nor read as a direction", async () => {
    const { editor, click } = await mountEditor({ entities: { grid: { entity: "sensor.grid" } } });

    await click(".node.grid .node-toggle");

    expect(query(editor, ".node.grid .node-reading").textContent).toBe("");
    expect(editor.shadowRoot?.querySelector(".direction")).toBeNull();
  });

  test("offers the date selection options and no power ones", async () => {
    const { editor, lastConfig } = await mountEditor({
      entities: { grid: { entity: "sensor.grid" } },
    });

    change(formWith(editor, "", "energy_date_selection"), { energy_date_selection: false });

    expect(lastConfig()?.energy_date_selection).toBe(false);
    expect(() => formWith(editor, "", "max_expected_power")).toThrow(
      /no form with max_expected_power/
    );
  });

  test("a card without sensors starts with the questions", async () => {
    const { editor } = await mountEditor({ entities: {} });

    expect(query(editor, ".setup h3").textContent).toBe("What do you have at home?");
  });

  test("converting the dashboard link turns it into the first button", async () => {
    const { editor, lastConfig } = await mountEditor({
      entities: {},
      dashboard_link: "/energy",
      dashboard_link_label: "Energy",
    });

    query(editor, ".dashboard-links-alert .legacy-fields-alert-button").click();

    expect(lastConfig()).toEqual({
      type: "custom:energy-flow-card-plus",
      entities: {},
      buttons: [{ name: "Energy", tap_action: { action: "navigate", navigation_path: "/energy" } }],
    });
  });

  test("setConfig rejects unknown options so HA falls back to YAML", () => {
    const editor = new EnergyFlowCardPlusEditor();

    expect(() => editor.setConfig(editorConfig({ entities: {}, not_an_option: true }))).toThrow(
      /not_an_option/
    );
  });
  test.each(TOPOLOGIES)("setConfig accepts topology %s", (topology) => {
    const editor = new EnergyFlowCardPlusEditor();

    expect(() => editor.setConfig(editorConfig({ entities: {}, topology }))).not.toThrow();
  });

  test("setConfig accepts keep_trailing_zeros", () => {
    const editor = new EnergyFlowCardPlusEditor();

    expect(() =>
      editor.setConfig(editorConfig({ entities: {}, keep_trailing_zeros: true }))
    ).not.toThrow();
  });

  test("setConfig rejects an unknown topology so HA falls back to YAML", () => {
    const editor = new EnergyFlowCardPlusEditor();

    expect(() => editor.setConfig(editorConfig({ entities: {}, topology: "mesh" }))).toThrow(
      /topology/
    );
  });
});
