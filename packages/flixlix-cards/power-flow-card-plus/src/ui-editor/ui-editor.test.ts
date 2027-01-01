import { fakeHass, sensor, type StateFixtures } from "@flixlix-cards/shared/preview/fake-hass";
import {
  change,
  formData,
  formWith,
  mountFlowCardEditor,
  query,
  rendered,
  shownOptions,
} from "@flixlix-cards/shared/testing/flow-card-editor";
import { type PowerFlowCardPlusConfig, TOPOLOGIES } from "@flixlix-cards/shared/types";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";
import { PowerFlowCardPlusEditor } from "./ui-editor";

const { loadHaFormMock } = vi.hoisted(() => ({
  loadHaFormMock: vi.fn(),
}));

vi.mock("@flixlix-cards/shared/ui-editor/utils/load-ha-form", () => ({
  loadHaForm: loadHaFormMock,
}));

const TYPE = "custom:power-flow-card-plus";

const states: StateFixtures = {
  "sensor.grid": sensor("-1150", { unit: "W", name: "Grid meter" }),
  "sensor.battery": sensor("1600", { unit: "W", name: "Battery inverter" }),
  "sensor.ev": sensor("7.2", { unit: "kW", name: "Wallbox" }),
  "sensor.idle": sensor("0", { unit: "W", name: "Idle meter" }),
};

const editorConfig = (options: Record<string, unknown>) =>
  ({ type: TYPE, ...options }) as PowerFlowCardPlusConfig;

const mountEditor = (options: Record<string, unknown>) =>
  mountFlowCardEditor(new PowerFlowCardPlusEditor(), fakeHass({ states }), editorConfig(options));

/** Opens a card that is set up already, as most edits do, with one node's row open. */
async function openNode(node: string, options: unknown, more: Record<string, unknown> = {}) {
  const entities = { [node]: node === "individual" ? [options] : options };
  const mounted = await mountEditor({ entities, ...more });
  await mounted.click(`.node.${node} .node-toggle`);
  return mounted;
}

const texts = (root: Element, selector: string) =>
  [...(root.shadowRoot?.querySelectorAll(selector) ?? [])].map((element) =>
    element.textContent?.trim()
  );

const withGrid = { entities: { grid: { entity: "sensor.grid" } } };

async function openButtons(buttons: unknown[]) {
  const mounted = await mountEditor({ ...withGrid, buttons });
  return { ...mounted, list: await rendered(mounted.editor, "buttons-editor") };
}

type Entry = { name?: string; type?: string; schema?: unknown; selector?: object };

const entries = (schema: unknown): Entry[] => (Array.isArray(schema) ? (schema as Entry[]) : []);

const fields = (schema: unknown): Entry[] =>
  entries(schema).flatMap((entry) => (entry.schema ? fields(entry.schema) : [entry]));

const isToggle = ({ selector = {} }: Entry) => "boolean" in selector;

/** Every grid that lays its fields out in columns. */
const grids = (schema: unknown): Entry[] =>
  entries(schema).flatMap((entry) =>
    (entry.type === "grid" ? [entry] : []).concat(grids(entry.schema))
  );

/** The direction the editor says a sensor means. */
const pressedDirection = (editor: Element) =>
  texts(editor, '.direction button[aria-pressed="true"]');

/** The question the first setup is at. */
const setupQuestion = (editor: Element) => query(editor, ".setup h3").textContent;

describe("power flow ui editor", () => {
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
    { legacy: { watt_threshold: 900 }, current: { kilo_threshold: 900 } },
    { legacy: { w_decimals: 1 }, current: { base_decimals: 1 } },
    { legacy: { kw_decimals: 2 }, current: { kilo_decimals: 2 } },
  ])("converting $legacy rewrites it to $current", async ({ legacy, current }) => {
    const { editor, lastConfig } = await mountEditor({ entities: {}, ...legacy });

    query(editor, ".legacy-fields-alert-button").click();

    expect(lastConfig()).toEqual({ type: "custom:power-flow-card-plus", entities: {}, ...current });
  });

  test("converting keeps current fields over their legacy names and drops the legacy values", async () => {
    const { editor, lastConfig } = await mountEditor({
      entities: {},
      watt_threshold: 900,
      w_decimals: 1,
      kw_decimals: 2,
      kilo_threshold: 5000,
      base_decimals: 0,
      kilo_decimals: 1,
    });

    query(editor, ".legacy-fields-alert-button").click();

    expect(lastConfig()).toEqual({
      type: "custom:power-flow-card-plus",
      entities: {},
      kilo_threshold: 5000,
      base_decimals: 0,
      kilo_decimals: 1,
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
      watt_threshold: 900,
      w_decimals: 1,
      kw_decimals: 2,
    });

    query(editor, ".legacy-fields-alert-button").click();

    expect(lastConfig()).toMatchObject({ type: "custom:power-flow-card-plus", ...options });
  });

  test("the conversion alert disappears once nothing legacy is left", async () => {
    const { editor, click } = await mountEditor({
      entities: {},
      watt_threshold: 900,
      w_decimals: 1,
      kw_decimals: 2,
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

  test("editing a node writes its options under that node", async () => {
    const { editor, lastConfig } = await openNode("grid", { entity: "sensor.grid" });

    change(formWith(editor, ".node.grid", "name"), { name: "Meter" });

    expect(lastConfig()).toEqual(
      editorConfig({ entities: { grid: { entity: "sensor.grid", name: "Meter" } } })
    );
  });

  test("a row names the node's sensor and what it reads", async () => {
    const { editor } = await mountEditor({
      entities: {
        grid: { entity: { consumption: "sensor.grid", production: "sensor.idle" } },
        individual: [{ entity: "sensor.ev" }, { entity: "sensor.idle", name: "Oven" }],
      },
    });

    expect(texts(editor, ".node-name")).toEqual(["Grid", "Home", "Wallbox", "Oven"]);
    expect(texts(editor, ".node-source")).toEqual([
      "Grid meter / Idle meter",
      "Calculated from the other circles",
      "sensor.ev",
      "Idle meter",
    ]);
    expect(texts(editor, ".node-reading")).toEqual(["-1,150 W / 0 W", "", "7.2 kW", "0 W"]);
  });

  test("the home row says its sensor counts only once it replaces the calculation", async () => {
    const calculated = await mountEditor({ entities: { home: { entity: "sensor.ev" } } });
    expect(texts(calculated.editor, ".node-source")).toEqual(["Calculated from the other circles"]);

    const measured = await mountEditor({
      entities: { home: { entity: "sensor.ev", override_state: true } },
    });
    expect(texts(measured.editor, ".node-source")).toEqual(["Wallbox"]);
  });

  test("adding a circle opens it without touching the config until it has a sensor", async () => {
    const { editor, click, lastConfig } = await mountEditor(withGrid);

    await click(".add-node.solar");
    expect(lastConfig()).toBeUndefined();

    change(formWith(editor, ".node.solar", "entity"), { entity: "sensor.pv" });
    expect(lastConfig()?.entities.solar).toEqual({ entity: "sensor.pv" });
  });

  test("removing a circle drops it from the config and offers it again", async () => {
    const { editor, click, lastConfig } = await openNode("grid", { entity: "sensor.grid" });

    await click(".node.grid .remove-node");

    expect(lastConfig()?.entities).toEqual({});
    expect(query(editor, ".add-node.grid")).toBeTruthy();
  });

  describe("one sensor or two", () => {
    test("going from one to two keeps the sensor as the consumption", async () => {
      const { editor, lastConfig } = await openNode("grid", { entity: "sensor.grid" });
      expect(shownOptions(editor, ".node.grid")).not.toContain("entity.production");

      change(formWith(editor, ".node.grid", "sensor_count"), { sensor_count: "two" });
      await editor.updateComplete;

      expect(lastConfig()?.entities.grid).toEqual({ entity: { consumption: "sensor.grid" } });
      expect(shownOptions(editor, ".node.grid")).toContain("entity.production");
    });

    test("going from two to one keeps the consumption sensor", async () => {
      const { editor, lastConfig } = await openNode("battery", {
        entity: { consumption: "sensor.battery", production: "sensor.idle" },
      });

      change(formWith(editor, ".node.battery", "sensor_count"), { sensor_count: "one" });

      expect(lastConfig()?.entities.battery).toEqual({ entity: "sensor.battery" });
    });

    test("two can be chosen before there is any sensor", async () => {
      const { editor, click } = await mountEditor(withGrid);
      await click(".add-node.battery");

      change(formWith(editor, ".node.battery", "sensor_count"), { sensor_count: "two" });
      await editor.updateComplete;

      expect(shownOptions(editor, ".node.battery")).toContain("entity.consumption");
    });

    test("a config saved with a spread entity string is cleaned on the next edit", async () => {
      const spread = Object.fromEntries(Array.from("sensor.grid", (char, index) => [index, char]));
      const { editor, lastConfig } = await openNode("grid", {
        entity: { ...spread, consumption: "sensor.grid_import" },
      });

      change(formWith(editor, ".node.grid", "name"), { name: "Meter" });

      expect(lastConfig()?.entities.grid).toEqual({
        name: "Meter",
        entity: { consumption: "sensor.grid_import" },
      });
    });
  });

  describe("the direction check", () => {
    test.each([
      { node: "grid", options: {}, now: "Selling to the grid" },
      { node: "grid", options: { invert_state: true }, now: "Buying from the grid" },
      { node: "battery", options: {}, now: "Discharging" },
      { node: "battery", options: { invert_state: true }, now: "Charging" },
    ])("says $node with $options is $now", async ({ node, options, now }) => {
      const { editor } = await openNode(node, { entity: `sensor.${node}`, ...options });

      expect(pressedDirection(editor)).toEqual([now]);
    });

    test("picking the other direction turns the sensor around, and back", async () => {
      const { editor, click, lastConfig } = await openNode("battery", { entity: "sensor.battery" });

      await click(".direction .production");
      expect(lastConfig()?.entities.battery).toEqual({
        entity: "sensor.battery",
        invert_state: true,
      });
      expect(pressedDirection(editor)).toEqual(["Charging"]);

      await click(".direction .consumption");
      expect(lastConfig()?.entities.battery).toEqual({ entity: "sensor.battery" });
    });

    test.each([
      { why: "reads zero", grid: { entity: "sensor.idle" } },
      {
        why: "is below the tolerance",
        grid: { entity: "sensor.grid", display_zero_tolerance: 2000 },
      },
      { why: "does not exist", grid: { entity: "sensor.gone" } },
    ])("a sensor that $why gets a plain toggle instead", async ({ grid }) => {
      const { editor } = await openNode("grid", grid);

      expect(editor.shadowRoot?.querySelector(".direction")).toBeNull();
      expect(shownOptions(editor, ".node.grid")).toContain("invert_state");
    });
  });

  describe("what a node does at zero", () => {
    test.each([
      { node: "grid", options: {}, shown: "show" },
      { node: "grid", options: { display_zero: false }, shown: "hide" },
      { node: "solar", options: { display_zero_state: false }, shown: "hide_number" },
      // the card hides these at zero unless told otherwise
      { node: "individual", options: {}, shown: "hide" },
      { node: "fossil_fuel_percentage", options: {}, shown: "hide" },
      { node: "individual", options: { display_zero: true }, shown: "show" },
    ])("$node with $options shows $shown", async ({ node, options, shown }) => {
      const { editor } = await openNode(node, { entity: "sensor.idle", ...options });

      expect(formData(formWith(editor, `.node.${node}`, "at_zero")).at_zero).toBe(shown);
    });

    test.each([
      { node: "solar", answer: "hide", written: { display_zero: false } },
      { node: "solar", answer: "hide_number", written: { display_zero_state: false } },
      { node: "auxiliary", answer: "show", written: { display_zero: true } },
      {
        node: "auxiliary",
        answer: "hide_number",
        written: { display_zero: true, display_zero_state: false },
      },
    ])("answering $answer for $node writes $written", async ({ node, answer, written }) => {
      const { editor, lastConfig } = await openNode(node, { entity: "sensor.idle" });

      change(formWith(editor, `.node.${node}`, "at_zero"), { at_zero: answer });

      expect(lastConfig()?.entities).toEqual({ [node]: { entity: "sensor.idle", ...written } });
    });

    test("another edit leaves options that only repeat the default alone", async () => {
      const grid = { entity: "sensor.grid", display_zero: true };
      const { editor, lastConfig } = await openNode("grid", grid);

      change(formWith(editor, ".node.grid", "name"), { name: "Meter" });

      expect(lastConfig()?.entities.grid).toEqual({ ...grid, name: "Meter" });
    });
  });

  describe("devices", () => {
    const devices = [{ entity: "sensor.a" }, { entity: "sensor.b", name: "B" }];

    test("are edited and removed by their position", async () => {
      const { editor, click, lastConfig } = await mountEditor({
        entities: { individual: devices },
      });

      await click(".devices .node:nth-of-type(2) .node-toggle");
      change(formWith(editor, ".devices", "entity"), { entity: "sensor.c" });
      expect(lastConfig()?.entities.individual).toEqual([
        { entity: "sensor.a" },
        { entity: "sensor.c", name: "B" },
      ]);

      await click(".devices .remove-node");
      expect(lastConfig()?.entities.individual).toEqual([{ entity: "sensor.a" }]);
    });

    test("removing the last one drops individual from the config", async () => {
      const { click, lastConfig } = await openNode("individual", { entity: "sensor.a" });

      await click(".devices .remove-node");

      expect(lastConfig()?.entities).toEqual({});
    });

    test("picking an entity adds a device", async () => {
      const { editor, lastConfig } = await mountEditor(withGrid);

      query(editor, ".add-device").dispatchEvent(
        new CustomEvent("value-changed", { detail: { value: "sensor.ev" } })
      );

      expect(lastConfig()?.entities.individual).toEqual([{ entity: "sensor.ev" }]);
    });
  });

  describe("search", () => {
    test("finds an option by its label, its name in YAML, its section and its help", async () => {
      const { editor, search } = await mountEditor(withGrid);

      await search("zero below");
      expect(shownOptions(editor, ".results")).toContain("display_zero_tolerance");

      await search("display_zero_tolerance");
      expect(shownOptions(editor, ".results")).toContain("display_zero_tolerance");

      await search("power outage");
      expect(shownOptions(editor, ".results")).toContain("power_outage.state_alert");

      await search("standby");
      expect(shownOptions(editor, ".results")).toContain("display_zero_tolerance");
    });

    test("an option found there writes to the node it belongs to", async () => {
      const { editor, search, lastConfig } = await mountEditor({
        entities: { solar: { entity: "sensor.pv" } },
      });

      await search("decimals");
      const form = formWith(editor, ".results", "secondary_info.decimals");
      change(form, { secondary_info: { decimals: 2 } });

      expect(lastConfig()?.entities.solar).toEqual({
        entity: "sensor.pv",
        secondary_info: { decimals: 2 },
      });
    });

    test("a node's own name finds its row", async () => {
      const { editor, search } = await mountEditor(withGrid);

      await search("grid");

      expect(editor.shadowRoot?.querySelector(".results .node.grid")).not.toBeNull();
    });

    test("says so when nothing matches", async () => {
      const { editor, search } = await mountEditor(withGrid);

      await search("xyzzy");

      expect(editor.shadowRoot?.textContent).toContain("No option matches.");
    });
  });

  describe("a card without sensors", () => {
    test("starts with the questions, one per source it has", async () => {
      const { editor, click, lastConfig } = await mountEditor({ entities: {} });
      expect(setupQuestion(editor)).toBe("What do you have at home?");

      await click(".source.battery");
      await click(".source.grid");
      await click(".next");
      expect(setupQuestion(editor)).toBe("How do you measure the grid?");

      change(formWith(editor, ".setup", "entity"), { entity: "sensor.grid" });
      await editor.updateComplete;
      await click(".direction .consumption");
      await click(".next");
      expect(setupQuestion(editor)).toBe("How do you measure the battery?");

      change(formWith(editor, ".setup", "entity"), { entity: "sensor.battery" });
      await editor.updateComplete;
      change(formWith(editor, ".setup", "state_of_charge"), { state_of_charge: "sensor.soc" });
      await click(".next");
      expect(setupQuestion(editor)).toBe("Anything you want to see on its own?");

      await click(".next");
      change(formWith(editor, ".setup", "title"), { title: "Home" });
      await click(".next");

      expect(lastConfig()).toEqual(
        editorConfig({
          title: "Home",
          entities: {
            grid: { entity: "sensor.grid", invert_state: true },
            battery: { entity: "sensor.battery", state_of_charge: "sensor.soc" },
          },
        })
      );
      expect(texts(editor, ".main-nodes .node-name")).toEqual(["Grid", "Battery", "Home"]);
    });

    test("needs a source that draws something before it goes on", async () => {
      const { editor, click } = await mountEditor({ entities: {} });
      const blocked = () => query(editor, ".next").hasAttribute("disabled");

      await click(".source.fossil_fuel_percentage");
      expect(blocked()).toBe(true);

      await click(".source.solar");
      expect(blocked()).toBe(false);
    });

    test("giving up a source drops what was answered for it", async () => {
      const { editor, click, lastConfig } = await mountEditor({ entities: {} });
      await click(".source.solar");
      await click(".next");
      change(formWith(editor, ".setup", "entity"), { entity: "sensor.pv" });
      await editor.updateComplete;

      await click(".back");
      await click(".source.solar");

      expect(lastConfig()?.entities).toEqual({});
    });

    test("can skip the questions", async () => {
      const { editor, click } = await mountEditor({ entities: {} });

      await click(".skip");

      expect(editor.shadowRoot?.querySelector(".setup")).toBeNull();
      expect(query(editor, ".add-node.grid")).toBeTruthy();
    });

    test.each([
      { entities: { grid: { entity: "sensor.grid" } } },
      { entities: { individual: [{ entity: "sensor.ev" }] } },
      { entities: { individual1: { entity: "sensor.ev" } } },
    ])("is not one with $entities", async (options) => {
      const { editor } = await mountEditor(options);

      expect(editor.shadowRoot?.querySelector(".setup")).toBeNull();
    });
  });

  test("adding a button writes it and opens its form, whose edits land on that button", async () => {
    const solar = { name: "Solar", tap_action: { action: "navigate", navigation_path: "/solar" } };
    const { editor, list, lastConfig } = await openButtons([solar]);

    query(list, ".add-button").click();
    await editor.updateComplete;
    await rendered(editor, "buttons-editor");
    expect(lastConfig()?.buttons).toEqual([solar, { icon: "mdi:gesture-tap-button" }]);

    change(query(list, "ha-form"), { name: "Battery", icon: "mdi:battery" });
    expect(lastConfig()?.buttons).toEqual([solar, { name: "Battery", icon: "mdi:battery" }]);
  });

  test("removing a button keeps the others in order, and the last one drops buttons from the config", async () => {
    const { editor, list, lastConfig } = await openButtons([
      { name: "Solar" },
      { name: "Battery" },
    ]);

    query(list, ".remove-icon").click();
    expect(lastConfig()?.buttons).toEqual([{ name: "Battery" }]);
    await editor.updateComplete;

    query(await rendered(editor, "buttons-editor"), ".remove-icon").click();
    expect(lastConfig()).toEqual(editorConfig(withGrid));
  });

  test("the buttons list shows each button by its name, else its entity", async () => {
    const { list } = await openButtons([{ name: "Solar" }, { entity: "sensor.unknown" }]);

    expect(texts(list, ".button-label")).toEqual(["Solar", "sensor.unknown"]);
  });

  test("setConfig accepts buttons and rejects an unknown button option so HA falls back to YAML", () => {
    const editor = new PowerFlowCardPlusEditor();
    const button = { name: "Solar", icon: "mdi:solar-power", entity: "sensor.solar" };

    expect(() => editor.setConfig(editorConfig({ entities: {}, buttons: [button] }))).not.toThrow();
    expect(() =>
      editor.setConfig(editorConfig({ entities: {}, buttons: [{ ...button, colour: "red" }] }))
    ).toThrow(/colour/);
  });

  test("converting dashboard links puts them in front of the buttons and drops the legacy keys", async () => {
    const { editor, click, lastConfig } = await mountEditor({
      title: "Home",
      entities: {},
      dashboard_link: "/energy",
      second_dashboard_link: "https://example.com/solar",
      second_dashboard_link_label: "Inverter",
      buttons: [{ name: "Battery", icon: "mdi:home-battery" }],
    });

    await click(".dashboard-links-alert .legacy-fields-alert-button");

    expect(lastConfig()).toEqual({
      type: "custom:power-flow-card-plus",
      title: "Home",
      entities: {},
      buttons: [
        {
          name: "Go to the energy dashboard",
          tap_action: { action: "navigate", navigation_path: "/energy" },
        },
        { name: "Inverter", tap_action: { action: "url", url_path: "https://example.com/solar" } },
        { name: "Battery", icon: "mdi:home-battery" },
      ],
    });
    expect(editor.shadowRoot?.querySelector(".dashboard-links-alert")).toBeNull();
  });

  test("without dashboard links there is nothing to convert", async () => {
    const { editor } = await mountEditor({ entities: {}, buttons: [{ name: "Solar" }] });

    expect(editor.shadowRoot?.querySelector(".dashboard-links-alert")).toBeNull();
  });

  describe("an individual device's visibility conditions (#332)", () => {
    const pluggedIn = { condition: "state", entity: "binary_sensor.ev_plugged", state: "on" };

    // runs first: the next test defines Home Assistant's editor for the rest of the file
    test("without Home Assistant's conditions editor, they are a YAML field", async () => {
      const { editor } = await openNode("individual", { entity: "sensor.ev" });

      expect(shownOptions(editor, ".devices")).toContain("visibility");
      expect(editor.shadowRoot?.querySelector("ha-card-conditions-editor")).toBeNull();
    });

    test("with Home Assistant's conditions editor, they need no YAML", async () => {
      // stands in for Home Assistant's own, defined while a dashboard is being edited
      customElements.define(
        "ha-card-conditions-editor",
        class extends HTMLElement {
          conditions: unknown[] = [];
        }
      );
      const { editor, lastConfig } = await openNode("individual", {
        entity: "sensor.ev",
        visibility: [pluggedIn],
      });
      const conditions = query(editor, "ha-card-conditions-editor");

      expect(shownOptions(editor, ".devices")).not.toContain("visibility");
      expect(Reflect.get(conditions, "conditions")).toEqual([pluggedIn]);

      const home = { condition: "state", entity: "device_tracker.ev", state: "home" };
      conditions.dispatchEvent(
        new CustomEvent("value-changed", { detail: { value: [pluggedIn, home] } })
      );
      expect(lastConfig()?.entities.individual).toEqual([
        { entity: "sensor.ev", visibility: [pluggedIn, home] },
      ]);

      await editor.updateComplete;
      conditions.dispatchEvent(new CustomEvent("value-changed", { detail: { value: [] } }));
      expect(lastConfig()?.entities.individual).toEqual([{ entity: "sensor.ev" }]);
    });
  });

  test("editing the title writes only the title, not the defaults shown next to it", async () => {
    const { editor, lastConfig } = await mountEditor(withGrid);

    change(formWith(editor, "", "title"), { title: "Home" });

    expect(lastConfig()).toEqual(editorConfig({ title: "Home", ...withGrid }));
  });

  test("choosing how idle lines are drawn writes it and offers what goes with it", async () => {
    const { editor, lastConfig } = await mountEditor(withGrid);
    const form = formWith(editor, "", "display_zero_lines.mode");

    change(form, { display_zero_lines: { mode: "transparency", transparency: 50 } });
    await editor.updateComplete;

    expect(lastConfig()?.display_zero_lines).toEqual({ mode: "transparency", transparency: 50 });
    expect(formWith(editor, "", "display_zero_lines.transparency")).toBeTruthy();
  });

  test.each([
    { options: {}, shown: "duration" },
    { options: { use_new_flow_rate_model: true }, shown: "duration" },
    { options: { use_new_flow_rate_model: false }, shown: "relative" },
    { options: { flow_rate_model: "speed" }, shown: "speed" },
    { options: { flow_rate_model: "duration", use_new_flow_rate_model: false }, shown: "duration" },
  ])("the flow rate model select shows $shown for $options", async ({ options, shown }) => {
    const { editor } = await mountEditor({ ...withGrid, ...options });

    expect(formData(formWith(editor, "", "flow_rate_model")).flow_rate_model).toBe(shown);
  });

  test("choosing a flow rate model writes flow_rate_model and drops the older alias", async () => {
    const { editor, lastConfig } = await mountEditor({
      ...withGrid,
      use_new_flow_rate_model: false,
    });

    change(formWith(editor, "", "flow_rate_model"), { flow_rate_model: "speed" });

    expect(lastConfig()).toEqual(editorConfig({ ...withGrid, flow_rate_model: "speed" }));
  });

  test("setConfig rejects an unknown flow_rate_model so HA falls back to YAML", () => {
    const editor = new PowerFlowCardPlusEditor();

    expect(() => editor.setConfig(editorConfig({ entities: {}, flow_rate_model: "fast" }))).toThrow(
      /flow_rate_model/
    );
  });

  test("setConfig rejects unknown options so HA falls back to YAML", () => {
    const editor = new PowerFlowCardPlusEditor();

    expect(() => editor.setConfig(editorConfig({ entities: {}, not_an_option: true }))).toThrow(
      /not_an_option/
    );
  });
  test.each(TOPOLOGIES)("setConfig accepts topology %s", (topology) => {
    const editor = new PowerFlowCardPlusEditor();

    expect(() => editor.setConfig(editorConfig({ entities: {}, topology }))).not.toThrow();
  });

  test("setConfig rejects an unknown topology so HA falls back to YAML", () => {
    const editor = new PowerFlowCardPlusEditor();

    expect(() => editor.setConfig(editorConfig({ entities: {}, topology: "mesh" }))).toThrow(
      /topology/
    );
  });

  test("labels read as plain words, with the unit an option is in", async () => {
    const { editor } = await openNode("individual", { entity: "sensor.ev" });
    const form = formWith(editor, "", "kilo_decimals");
    const computeLabel = Reflect.get(form, "computeLabel") as (field: object) => string;
    const computeHelper = Reflect.get(form, "computeHelper") as (
      field: object
    ) => string | undefined;
    const label = (name: string) => {
      const field = fields(Reflect.get(form, "schema")).find((entry) => entry.name === name);
      return field && computeLabel(field);
    };

    expect(label("kilo_decimals")).toBe("Decimals (kW)");
    expect(label("mega_threshold")).toBe("Unit changes at (kW → MW)");
    expect(label("no_labels")).toBe("Hide the names");
    expect(computeHelper({ name: "x", help: "invert_state" })).toBe(
      "Turn on if the card shows the wrong direction."
    );
  });

  // HA's ha-form grid top-aligns its cells, so a toggle next to a taller field sits off-centre.
  test.each(["grid", "solar", "battery", "home", "individual"])(
    "no grid in the %s and card forms puts a toggle beside a field",
    async (node) => {
      const { editor } = await openNode(node, { entity: "sensor.idle" });

      const mixed = [...(editor.shadowRoot?.querySelectorAll("ha-form") ?? [])]
        .flatMap((form) => grids(Reflect.get(form, "schema")))
        .map(({ schema }) => entries(schema).filter(({ selector }) => selector))
        .filter((cells) => cells.some(isToggle) && !cells.every(isToggle));

      expect(mixed).toEqual([]);
    }
  );
});
