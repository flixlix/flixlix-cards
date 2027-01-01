// @vitest-environment jsdom

import { fakeHass, sensor, type StateFixtures } from "@flixlix-cards/shared/preview/fake-hass";
import {
  change,
  formData,
  formWith,
  mountFlowCardEditor,
  query,
  shownOptions,
} from "@flixlix-cards/shared/testing/flow-card-editor";
import { type FlowCardPlusConfig } from "@flixlix-cards/shared/types";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";
import { FlowCardEditor } from "./flow-card-editor";

vi.mock("../utils/load-ha-form", () => ({ loadHaForm: vi.fn() }));

class TestEditor extends FlowCardEditor {
  protected readonly family = "power";
  protected readonly renamedFields = [];
  protected readonly renamedFieldsNotice = "";
  protected assertConfig(): void {}
}
customElements.define("test-flow-card-editor", TestEditor);

const states: StateFixtures = {
  "sensor.grid": sensor("-1150", { unit: "W", name: "Grid meter" }),
  "sensor.battery": sensor("1600", { unit: "W", name: "Battery inverter" }),
  "sensor.ev": sensor("7.2", { unit: "kW", name: "Wallbox" }),
  "sensor.idle": sensor("0", { unit: "W", name: "Idle meter" }),
};

const editorConfig = (options: Record<string, unknown>) =>
  ({ type: "custom:test-flow-card", ...options }) as FlowCardPlusConfig;

const mountEditor = (options: Record<string, unknown>) =>
  mountFlowCardEditor(new TestEditor(), fakeHass({ states }), editorConfig(options));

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

/** The direction the editor says a sensor means. */
const pressedDirection = (editor: Element) =>
  texts(editor, '.direction button[aria-pressed="true"]');

/** The options a search found, each with the places it is in. */
const foundPlaces = (editor: Element): Record<string, string[]> =>
  Object.fromEntries(
    [...(editor.shadowRoot?.querySelectorAll(".hit") ?? [])].map((hit): [string, string[]] => [
      hit.querySelector(".hit-label")?.textContent ?? "",
      [...hit.querySelectorAll("button")].map((button) => button.textContent?.trim() ?? ""),
    ])
  );

const sectionSummary = (editor: Element, section: string): unknown =>
  Reflect.get(query(editor, `[data-section="${section}"]`), "secondary");

const pickColor = (editor: Element, option: string, color: string) => {
  const input = query(editor, `[data-option="${option}"] input`);
  Reflect.set(input, "value", color);
  input.dispatchEvent(new Event("change"));
};

describe("flow card editor", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  describe("one sensor or two", () => {
    test("going from one to two keeps the sensor as the consumption", async () => {
      const { editor, click, lastConfig } = await openNode("grid", { entity: "sensor.grid" });
      expect(shownOptions(editor, ".node.grid")).not.toContain("entity.production");

      await click(".node.grid .sensor-count .two");

      expect(lastConfig()?.entities.grid).toEqual({ entity: { consumption: "sensor.grid" } });
      expect(shownOptions(editor, ".node.grid")).toContain("entity.production");
    });

    test("going from two to one keeps the consumption sensor", async () => {
      const { click, lastConfig } = await openNode("battery", {
        entity: { consumption: "sensor.battery", production: "sensor.idle" },
      });

      await click(".node.battery .sensor-count .one");

      expect(lastConfig()?.entities.battery).toEqual({ entity: "sensor.battery" });
    });

    test("two can be chosen before there is any sensor", async () => {
      const { editor, click } = await mountEditor(withGrid);
      await click(".add-node.battery");

      await click(".node.battery .sensor-count .two");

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

  describe("search", () => {
    test.each([
      { by: "its label", text: "zero below" },
      { by: "its name in YAML", text: "display_zero_tolerance" },
      { by: "its section", text: "number and zero" },
      { by: "its help", text: "noise" },
    ])("finds an option by $by", async ({ text }) => {
      const { editor, search } = await mountEditor(withGrid);

      await search(text);

      expect(foundPlaces(editor)["Treat as zero below"]).toContain("Grid");
    });

    test("finds a question by the options it writes", async () => {
      const { editor, search } = await mountEditor(withGrid);

      await search("display_zero_state");

      expect(foundPlaces(editor)).toEqual({ "When it reads zero": ["Grid"] });
    });

    test("names an option once, with every place that has it", async () => {
      const { editor, search } = await mountEditor({
        entities: { ...withGrid.entities, individual: [{ entity: "sensor.ev" }] },
      });

      await search("when it reads zero");

      expect(foundPlaces(editor)).toEqual({ "When it reads zero": ["Grid", "Wallbox"] });
    });

    test("picking a place leaves the search and opens the option there", async () => {
      const { editor, search, click } = await mountEditor(withGrid);
      await search("circle color follows");

      await click('.hit button[data-place="grid"]');

      expect(editor.shadowRoot?.querySelector(".results")).toBeNull();
      const section = query(editor, '.node.grid [data-section="Colors"]');
      expect(Reflect.get(section, "expanded")).toBe(true);
      expect(section.querySelector(".revealed")?.getAttribute("data-option")).toBe("color_circle");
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

  describe("a closed section", () => {
    test("names the options it has set, and no defaults", async () => {
      const { editor } = await openNode("battery", {
        entity: "sensor.battery",
        decimals: 1,
        display_zero: false,
        color: { production: [1, 2, 3] },
      });

      expect(sectionSummary(editor, "Number and zero")).toBe("When it reads zero, Decimals");
      expect(sectionSummary(editor, "Colors")).toBe("Charging");
      expect(sectionSummary(editor, "Interaction")).toBe("");
    });
  });

  describe("colors", () => {
    test("one that is picked is written, and clearing it goes back to the default", async () => {
      const { editor, click, lastConfig } = await openNode("grid", { entity: "sensor.grid" });

      pickColor(editor, "color.consumption", "#0a141e");
      await editor.updateComplete;
      expect(lastConfig()?.entities.grid).toEqual({
        entity: "sensor.grid",
        color: { consumption: [10, 20, 30] },
      });

      await click('[data-option="color.consumption"] .clear-color');
      expect(lastConfig()?.entities.grid).toEqual({ entity: "sensor.grid" });
    });

    test("the home's true and false show as words and are written as they were", async () => {
      const { editor, lastConfig } = await openNode("home", {
        entity: "sensor.idle",
        color_value: true,
      });
      const form = formWith(editor, ".node.home", "color_value");
      expect(formData(form).color_value).toBe("color_dynamically");

      change(formWith(editor, ".node.home", "color_icon"), { color_icon: "no_color" });

      expect(lastConfig()?.entities.home).toEqual({
        entity: "sensor.idle",
        color_value: true,
        color_icon: false,
      });
    });
  });
});
