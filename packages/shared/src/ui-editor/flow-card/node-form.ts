import localize from "@flixlix-cards/shared/i18n";
import { type UnitFamily } from "@flixlix-cards/shared/utils/energy-dashboard-entities";
import {
  columns,
  dropdown,
  entityPicker,
  type FormField,
  type FormGroup,
  type FormSchema,
  plain,
  toggle,
} from "../form-schema";
import { invertState, nameAndIcon, tolerance, useMetadata } from "../schema/_schema-base";
import { dropSpreadEntity } from "../utils/drop-spread-entity";
import { entityIds } from "../utils/sensors";
import { NODE_EDITORS, type NodeKind } from "./nodes";

/**
 * A node's form asks two things the config spells in more than one way: whether the node has one
 * sensor or one per direction (`entity`), and what it does at zero (`display_zero` with
 * `display_zero_state`). These answers live in the form only.
 */
type SensorCount = "one" | "two";
type AtZero = "show" | "hide_number" | "hide";

type Node = Readonly<Record<string, unknown>>;

const isCombo = (entity: unknown): entity is Record<string, string> =>
  typeof entity === "object" && entity !== null;

const isTwoWay = (kind: NodeKind): kind is "grid" | "battery" =>
  kind === "grid" || kind === "battery";

/** An energy meter counts one direction, so a new energy node starts with two sensors. */
const sensorCount = (family: UnitFamily, { entity }: Node): SensorCount => {
  if (entity === undefined) {
    return family === "energy" ? "two" : "one";
  }
  return isCombo(entity) ? "two" : "one";
};

const atZero = (kind: NodeKind, node: Node): AtZero => {
  const { displayZero, hidesNumber } = NODE_EDITORS[kind];
  if (!(node.display_zero ?? displayZero)) {
    return "hide";
  }
  return hidesNumber && node.display_zero_state === false ? "hide_number" : "show";
};

export const toNodeForm = (kind: NodeKind, family: UnitFamily, node: Node = {}): Node => ({
  ...node,
  ...(isTwoWay(kind) ? { sensor_count: sensorCount(family, node) } : {}),
  ...(NODE_EDITORS[kind].displayZero === undefined ? {} : { at_zero: atZero(kind, node) }),
});

const entityFor = (count: unknown, entity: unknown) => {
  const [first] = isCombo(entity) || typeof entity === "string" ? entityIds(entity) : [];
  if (count === "two") {
    return first === undefined ? {} : { consumption: first };
  }
  return first ?? "";
};

const withAtZero = (kind: NodeKind, node: Node, answer: unknown): Record<string, unknown> => {
  const { display_zero: _shown, display_zero_state: _number, ...rest } = node;
  const shown = answer !== "hide";
  return {
    ...rest,
    ...(shown === NODE_EDITORS[kind].displayZero ? {} : { display_zero: shown }),
    ...(answer === "hide_number" ? { display_zero_state: false } : {}),
  };
};

/** The node's config from what its form returned; `before` is the form as it was shown. */
export const fromNodeForm = (
  kind: NodeKind,
  before: Node,
  after: Record<string, unknown>
): Record<string, unknown> => {
  const { sensor_count: count, at_zero: answer, ...node } = dropSpreadEntity(after);
  if (count !== before.sensor_count) {
    node.entity = entityFor(count, node.entity);
  }
  return answer === before.at_zero ? node : withAtZero(kind, node, answer);
};

export const FLOW_LABELS = {
  grid: { consumption: "buying_from_grid", production: "selling_to_grid" },
  battery: { consumption: "discharging", production: "charging" },
} as const;

const sensorCountField: FormField = {
  name: "sensor_count",
  required: true,
  selector: {
    select: {
      mode: "list",
      options: [
        { value: "one", label: localize("editor.one_sensor") },
        { value: "two", label: localize("editor.two_sensors") },
      ],
    },
  },
};

const sensorPerDirection = (kind: "grid" | "battery"): FormGroup => ({
  type: "grid",
  name: "entity",
  column_min_width: "200px",
  schema: (["consumption", "production"] as const).map((direction) =>
    entityPicker(direction, { translation_key: FLOW_LABELS[kind][direction] })
  ),
});

const SENSOR_SCHEMAS: Record<Exclude<NodeKind, "grid" | "battery">, FormSchema> = {
  solar: [entityPicker("entity"), invertState],
  home: [entityPicker("entity"), plain(toggle("override_state", { help: "override_state" }))],
  fossil_fuel_percentage: [
    entityPicker("entity", { help: "fossil_entity" }),
    toggle("invert_state", { translation_key: "invert_state_non_fossil" }),
  ],
  auxiliary: [entityPicker("entity")],
  individual: [entityPicker("entity")],
};

/** The fields for a node's sensor and which way it counts. */
export const sensorSchema = (kind: NodeKind, form: Node): FormSchema => {
  if (!isTwoWay(kind)) {
    return SENSOR_SCHEMAS[kind];
  }
  return form.sensor_count === "two"
    ? [sensorCountField, sensorPerDirection(kind)]
    : [sensorCountField, entityPicker("entity"), invertState];
};

const atZeroField = (hidesNumber: boolean): FormField =>
  dropdown(
    "at_zero",
    [
      { value: "show", label: localize("editor.at_zero_show") },
      ...(hidesNumber
        ? [{ value: "hide_number", label: localize("editor.at_zero_hide_number") }]
        : []),
      { value: "hide", label: localize("editor.at_zero_hide") },
    ],
    { required: true }
  );

const displayStateField = plain(
  dropdown("display_state", [
    { value: "two_way", label: localize("editor.display_state_two_way") },
    { value: "one_way_no_zero", label: localize("editor.display_state_one_way_no_zero") },
    { value: "one_way", label: localize("editor.display_state_one_way") },
  ])
);

/** Every other option of a node. */
export const optionsSchema = (kind: NodeKind): FormSchema => {
  const { displayZero, hidesNumber = false, lead, schema } = NODE_EDITORS[kind];
  return [
    ...(lead ? [lead] : []),
    ...nameAndIcon,
    ...(displayZero === undefined ? [] : columns([atZeroField(hidesNumber), tolerance])),
    ...(isTwoWay(kind) ? [displayStateField] : []),
    useMetadata,
    ...schema,
  ];
};
