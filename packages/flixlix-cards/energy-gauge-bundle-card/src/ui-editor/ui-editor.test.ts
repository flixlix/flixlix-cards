import { fakeHass } from "@flixlix-cards/shared/testing/fake-hass";
import { describe, expect, test } from "vite-plus/test";
import { type EnergyGaugeBundleCardConfig } from "../types";
import { EnergyGaugeBundleCardEditor } from "./ui-editor";

const type = "custom:energy-gauge-bundle-card";

const firedConfig = (event: Event): unknown =>
  "detail" in event &&
  typeof event.detail === "object" &&
  event.detail !== null &&
  "config" in event.detail
    ? event.detail.config
    : undefined;

const mountEditor = async (config: Partial<EnergyGaugeBundleCardConfig>) => {
  const editor = new EnergyGaugeBundleCardEditor();
  editor.hass = fakeHass();
  editor.setConfig(Object.freeze({ type, ...config }));
  document.body.append(editor);
  await editor.updateComplete;
  const form = editor.shadowRoot?.querySelector("ha-form");
  if (!form || !("data" in form) || !("schema" in form)) {
    throw new Error("no form");
  }
  const { data, schema } = form;
  const change = (patch: object) => {
    let fired: unknown;
    editor.addEventListener("config-changed", (event) => {
      fired = firedConfig(event);
    });
    const value = { ...(typeof data === "object" ? data : {}), ...patch };
    form.dispatchEvent(new CustomEvent("value-changed", { detail: { value } }));
    return fired;
  };
  return { data, schema: JSON.stringify(schema), change };
};

describe("editor", () => {
  test("shows the card's defaults without writing them to the config", async () => {
    const { data, change } = await mountEditor({});
    expect(data).toMatchObject({
      gauge_type: "autarky",
      needle: true,
      min: 0,
      max: 100,
      show: { name: true, tooltip: true },
    });
    expect(change({ title: "Energy" })).toEqual({ type, title: "Energy" });
  });

  test("keeps options the user set, even at their default", async () => {
    const { change } = await mountEditor({ decimals: 1, show: { name: true } });
    expect(change({ min: 10, show: { name: true, tooltip: false } })).toEqual({
      type,
      decimals: 1,
      min: 10,
      show: { name: true, tooltip: false },
    });
  });

  test("defining thresholds starts from the card's own, and turning it off removes them", async () => {
    const without = await mountEditor({});
    expect(without.schema).not.toContain('"severity"');
    expect(without.change({ define_severity: true })).toEqual({
      type,
      severity: { green: 70, yellow: 30, red: 0 },
    });

    const severity = { green: 50, yellow: 20, red: 0 };
    const configured = await mountEditor({ severity });
    expect(configured.schema).toContain('"severity"');
    expect(configured.change({ max: 90 })).toEqual({ type, max: 90, severity });
    expect(configured.change({ define_severity: false })).toEqual({ type });
  });
});
