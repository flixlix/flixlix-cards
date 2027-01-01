import localize from "@flixlix-cards/shared/i18n";
import { type UnitFamily } from "@flixlix-cards/shared/utils/energy-dashboard-entities";
import {
  dropdown,
  type FormField,
  type FormGroup,
  type FormSchema,
  plain,
  sensorPicker,
  toggle,
} from "../form-schema";
import { stateOfChargeSection } from "../schema/battery";
import { stateTypeField } from "../schema/fossil-fuel-percentage";
import {
  invertState,
  nameAndIcon,
  readingSection,
  tolerance,
  useMetadata,
} from "../schema/_schema-base";
import { dropSpreadEntity } from "../utils/drop-spread-entity";
import { entityIds } from "../utils/sensors";
import { NODE_EDITORS, type NodeKind } from "./nodes";

/**
 * A node's form asks two things the config spells in more than one way: whether the node has one
 * sensor or one per direction (`entity`), and what it does at zero (`display_zero` with
 * `display_zero_state`). These answers live in the form only.
 */
export type SensorCount = "one" | "two";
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

const HOME_COLORS = ["color_value", "color_icon"];

/** The home's colors can be `true` or `false`, which Home Assistant's dropdown shows as empty. */
const homeColors = (node: Node, [from, to]: [readonly unknown[], readonly unknown[]]) =>
  Object.fromEntries(
    HOME_COLORS.filter((name) => from.includes(node[name])).map((name) => [
      name,
      to[from.indexOf(node[name])],
    ])
  );

const COLOR_FLAGS = [true, false];
const COLOR_WORDS = ["color_dynamically", "no_color"];

export const toNodeForm = (kind: NodeKind, family: UnitFamily, node: Node = {}): Node => ({
  ...node,
  ...(isTwoWay(kind) ? { sensor_count: sensorCount(family, node) } : {}),
  ...(NODE_EDITORS[kind].displayZero === undefined ? {} : { at_zero: atZero(kind, node) }),
  ...(kind === "home" ? homeColors(node, [COLOR_FLAGS, COLOR_WORDS]) : {}),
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
  if (kind === "home") {
    return { ...node, ...homeColors(node, [COLOR_WORDS, COLOR_FLAGS]) };
  }
  return answer === before.at_zero ? node : withAtZero(kind, node, answer);
};

export const FLOW_LABELS = {
  grid: { consumption: "buying_from_grid", production: "selling_to_grid" },
  battery: { consumption: "discharging", production: "charging" },
} as const;

const sensorPerDirection = (kind: "grid" | "battery"): FormGroup => ({
  type: "grid",
  name: "entity",
  schema: (["consumption", "production"] as const).map((direction) =>
    sensorPicker(direction, { translation_key: FLOW_LABELS[kind][direction] })
  ),
});

const SENSOR_SCHEMAS: Record<Exclude<NodeKind, "grid" | "battery">, FormSchema> = {
  solar: [sensorPicker("entity"), invertState],
  home: [sensorPicker("entity"), plain(toggle("override_state", { help: "override_state" }))],
  fossil_fuel_percentage: [
    sensorPicker("entity", { help: "fossil_entity" }),
    toggle("invert_state", { translation_key: "invert_state_non_fossil" }),
  ],
  auxiliary: [sensorPicker("entity")],
  individual: [sensorPicker("entity")],
};

const hasSensor = ({ entity }: Node): boolean =>
  (isCombo(entity) || typeof entity === "string") && entityIds(entity).length > 0;

/** The fields for a node's sensor and, once there is one, which way it counts. */
export const sensorSchema = (kind: NodeKind, form: Node): FormSchema => {
  if (isTwoWay(kind)) {
    return form.sensor_count === "two"
      ? [sensorPerDirection(kind)]
      : [sensorPicker("entity"), ...(hasSensor(form) ? [invertState] : [])];
  }
  return hasSensor(form) ? SENSOR_SCHEMAS[kind] : SENSOR_SCHEMAS[kind].slice(0, 1);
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
    { required: true, writes: ["display_zero", "display_zero_state"] }
  );

const displayStateField = plain(
  dropdown(
    "display_state",
    [
      { value: "two_way", label: localize("editor.display_state_two_way") },
      { value: "one_way_no_zero", label: localize("editor.display_state_one_way_no_zero") },
      { value: "one_way", label: localize("editor.display_state_one_way") },
    ],
    { default: "two_way" }
  )
);

const readingSections = (kind: NodeKind): FormSchema => {
  const { displayZero, hidesNumber = false, decimals } = NODE_EDITORS[kind];
  return displayZero === undefined
    ? []
    : [
        readingSection(decimals, [
          ...(kind === "fossil_fuel_percentage" ? [stateTypeField] : []),
          atZeroField(hidesNumber),
          tolerance,
          ...(isTwoWay(kind) ? [displayStateField] : []),
        ]),
      ];
};

/** Every other option of a node. */
export const optionsSchema = (kind: NodeKind, node: Node): FormSchema => {
  const { lead, schema } = NODE_EDITORS[kind];
  return [
    ...(lead ? [lead] : []),
    ...nameAndIcon,
    ...(hasSensor(node) ? [useMetadata] : []),
    ...readingSections(kind),
    ...(node.state_of_charge ? [stateOfChargeSection] : []),
    ...schema,
  ];
};
