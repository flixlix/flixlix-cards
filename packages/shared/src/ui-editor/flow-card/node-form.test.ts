// @vitest-environment jsdom
import { fieldPaths } from "@flixlix-cards/shared/testing/flow-card-editor";
import { describe, expect, test } from "vite-plus/test";
import { fromNodeForm, optionsSchema, sensorSchema, toNodeForm } from "./node-form";
import { type NodeKind } from "./nodes";

const KINDS: NodeKind[] = [
  "grid",
  "solar",
  "battery",
  "home",
  "fossil_fuel_percentage",
  "auxiliary",
  "individual",
];

const batteryOptions = (node: Record<string, unknown>) => [
  ...fieldPaths(sensorSchema("battery", { ...node, sensor_count: "one" })),
  ...fieldPaths(optionsSchema("battery", node)),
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
      ...fieldPaths(optionsSchema(kind, { entity: "sensor.x", state_of_charge: "sensor.y" })),
    ];

    expect(options).toEqual([...new Set(options)]);
  });

  test("options about a sensor wait for it", () => {
    const waiting = ["invert_state", "use_metadata", "state_of_charge_decimals"];

    expect(batteryOptions({}).filter((option) => waiting.includes(option))).toEqual([]);
    expect(batteryOptions({ entity: "sensor.x", state_of_charge: "sensor.y" })).toEqual(
      expect.arrayContaining(waiting)
    );
  });

  test("a new node has one power sensor but an energy meter per direction", () => {
    expect(toNodeForm("battery", "power").sensor_count).toBe("one");
    expect(toNodeForm("battery", "energy").sensor_count).toBe("two");
  });
});
