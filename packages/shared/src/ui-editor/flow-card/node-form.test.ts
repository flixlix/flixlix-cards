// @vitest-environment jsdom
import { fieldPaths } from "@flixlix-cards/shared/testing/flow-card-editor";
import { describe, expect, test } from "vite-plus/test";
import { isGroup } from "../form-schema";
import { fromNodeForm, optionsSchema, sensorSchema, toNodeForm } from "./node-form";
import { NODE_EDITORS, type NodeKind } from "./nodes";
import { searchSchema } from "./search";

const KINDS: NodeKind[] = [
  "grid",
  "solar",
  "battery",
  "home",
  "fossil_fuel_percentage",
  "auxiliary",
  "individual",
];

describe("a node's form", () => {
  test.each(
    KINDS.flatMap((kind) =>
      [
        {},
        { entity: "sensor.x" },
        { entity: { consumption: "sensor.in", production: "sensor.out" } },
        { entity: "sensor.x", display_zero: true, display_zero_state: false },
        { entity: "sensor.x", display_zero: false },
        { entity: "sensor.x", display_zero_state: true },
      ].map((node) => ({ kind, node }))
    )
  )("gives $kind $node back as it was when nothing is answered", ({ kind, node }) => {
    const form = toNodeForm(kind, "power", node);

    expect(fromNodeForm(kind, form, { ...form })).toEqual(node);
  });

  test.each(KINDS)("shows every option of %s once", (kind) => {
    const options = [
      ...fieldPaths(sensorSchema(kind, { entity: "sensor.x" })),
      ...fieldPaths(optionsSchema(kind)),
    ];

    expect(options).toEqual([...new Set(options)]);
  });

  test("a new node has one power sensor but an energy meter per direction", () => {
    expect(toNodeForm("battery", "power").sensor_count).toBe("one");
    expect(toNodeForm("battery", "energy").sensor_count).toBe("two");
  });
});

describe("searching a node's options", () => {
  test("keeps the sections around what it finds, opened, and drops the rest", () => {
    const found = searchSchema(optionsSchema("grid"), "state_alert", ({ name }) => name);

    expect(fieldPaths(found)).toEqual(["power_outage.state_alert"]);
    expect(found.filter(isGroup).map(({ expanded }) => expanded)).toEqual([true]);
  });

  test("a section's title finds everything in it", () => {
    const section = NODE_EDITORS.grid.schema
      .filter(isGroup)
      .find(({ name }) => name === "power_outage");

    const found = searchSchema(optionsSchema("grid"), section?.title ?? "", () => "");

    expect(fieldPaths(found)).toEqual(fieldPaths([section]));
  });
});
