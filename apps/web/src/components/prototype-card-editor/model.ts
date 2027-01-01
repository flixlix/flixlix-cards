// PROTOTYPE: throwaway code, do not merge. See README.md in this folder.
import localize from "@flixlix-cards/shared/i18n";
import { sensor, type StateFixtures } from "@flixlix-cards/shared/preview/fake-hass";
import { auxiliarySchema } from "@flixlix-cards/shared/ui-editor/schema/auxiliary";
import { batterySchema } from "@flixlix-cards/shared/ui-editor/schema/battery";
import { buttonSchema } from "@flixlix-cards/shared/ui-editor/schema/button";
import { nonFossilSchema } from "@flixlix-cards/shared/ui-editor/schema/fossil-fuel-percentage";
import { gridSchema } from "@flixlix-cards/shared/ui-editor/schema/grid";
import { homeSchema } from "@flixlix-cards/shared/ui-editor/schema/home";
import { individualSchema } from "@flixlix-cards/shared/ui-editor/schema/individual";
import { solarSchema } from "@flixlix-cards/shared/ui-editor/schema/solar";
import { advancedOptionsSchema as energyAdvanced } from "../../../../../packages/flixlix-cards/energy-flow-card-plus/src/ui-editor/schema/_schema-all";
import { advancedOptionsSchema as powerAdvanced } from "../../../../../packages/flixlix-cards/power-flow-card-plus/src/ui-editor/schema/_schema-all";

export type Json = Record<string, unknown>;
export type Path = readonly (string | number)[];
export type CardKind = "power" | "energy";
export type Config = { type: string; entities: Json } & Json;

export const isRecord = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const getIn = (source: unknown, path: Path): unknown =>
  path.reduce<unknown>((at, key) => {
    if (Array.isArray(at)) {
      const list: unknown[] = at;
      return list[Number(key)];
    }
    return isRecord(at) ? at[key] : undefined;
  }, source);

/** Sets a value; undefined, "" and emptied objects are left out of the YAML. */
const setValue = (source: unknown, path: Path, value: unknown): unknown => {
  const [key, ...rest] = path;
  if (key === undefined) {
    return value === "" ? undefined : value;
  }
  if (typeof key === "number") {
    const current: unknown[] = Array.isArray(source) ? source : [];
    const list = [...current];
    const next = setValue(list[key], rest, value);
    if (next === undefined) {
      list.splice(key, 1);
    } else {
      list[key] = next;
    }
    return list.length > 0 ? list : undefined;
  }
  const record = isRecord(source) ? { ...source } : {};
  const next = setValue(record[key], rest, value);
  if (next === undefined) {
    delete record[key];
  } else {
    record[key] = next;
  }
  return Object.keys(record).length > 0 ? record : undefined;
};

export const setIn = (config: Config, path: Path, value: unknown): Config => {
  const next = setValue(config, path, value);
  return {
    ...(isRecord(next) ? next : {}),
    type: config.type,
    entities: isRecord(next) && isRecord(next.entities) ? next.entities : {},
  };
};

// ---------------------------------------------------------------- nodes

export type NodeKey =
  | "grid"
  | "solar"
  | "battery"
  | "home"
  | "fossil_fuel_percentage"
  | "auxiliary"
  | "individual";

export type NodeInfo = {
  key: NodeKey;
  title: string;
  icon: string;
  color: string;
  about: string;
  schema: readonly unknown[];
  twoWay?: boolean;
  defaults: Json;
};

export const NODES: Record<NodeKey, NodeInfo> = {
  grid: {
    key: "grid",
    title: "Grid",
    icon: "mdi:transmission-tower",
    color: "var(--energy-grid-consumption-color, #488fc2)",
    about: "What you buy from and sell to the grid",
    schema: gridSchema,
    twoWay: true,
    defaults: { display_zero: true, color_value: true, unit_white_space: true },
  },
  solar: {
    key: "solar",
    title: "Solar",
    icon: "mdi:solar-power",
    color: "var(--energy-solar-color, #ff9800)",
    about: "What your panels produce",
    schema: solarSchema,
    defaults: { display_zero: true, display_zero_state: true, unit_white_space: true },
  },
  battery: {
    key: "battery",
    title: "Battery",
    icon: "mdi:battery-high",
    color: "var(--energy-battery-in-color, #f06292)",
    about: "Charging, discharging and how full it is",
    schema: batterySchema,
    twoWay: true,
    defaults: {
      display_zero: true,
      color_value: true,
      unit_white_space: true,
      state_of_charge_unit_white_space: true,
      show_state_of_charge: true,
    },
  },
  home: {
    key: "home",
    title: "Home",
    icon: "mdi:home",
    color: "var(--primary-color)",
    about: "Worked out from the other circles; no sensor needed",
    schema: homeSchema,
    defaults: { circle_animation: true },
  },
  fossil_fuel_percentage: {
    key: "fossil_fuel_percentage",
    title: "Low-carbon",
    icon: "mdi:leaf",
    color: "var(--energy-non-fossil-color, #0f9d58)",
    about: "The green share of your grid power",
    schema: nonFossilSchema,
    defaults: { display_zero_state: true, unit_white_space: true },
  },
  auxiliary: {
    key: "auxiliary",
    title: "Extra circle",
    icon: "mdi:circle-multiple-outline",
    color: "var(--secondary-text-color)",
    about: "A reading outside your home's use, such as a second meter",
    schema: auxiliarySchema,
    defaults: { color_icon: true, unit_white_space: true, display_zero_state: true },
  },
  individual: {
    key: "individual",
    title: "Device",
    icon: "mdi:power-plug",
    color: "#a280db",
    about: "Something you measure on its own, such as a car or heat pump",
    schema: individualSchema,
    defaults: { color_icon: true, unit_white_space: true, display_zero_state: true },
  },
};

export const MAIN_NODES: readonly NodeKey[] = [
  "grid",
  "solar",
  "battery",
  "home",
  "fossil_fuel_percentage",
  "auxiliary",
];

/** One circle on the card: a main node or one of the devices. */
export type Target = { id: string; path: Path; info: NodeInfo };

export const isNodeKey = (key: string): key is NodeKey => key in NODES;

export const mainTarget = (key: NodeKey): Target => ({
  id: key,
  path: ["entities", key],
  info: NODES[key],
});

export const deviceTarget = (index: number): Target => ({
  id: `device-${index}`,
  path: ["entities", "individual", index],
  info: NODES.individual,
});

export const devices = (config: Config): unknown[] => {
  const list = config.entities.individual;
  return Array.isArray(list) ? list : [];
};

export const sensorIds = (config: Config, target: Target): string[] => {
  const entity = getIn(config, [...target.path, "entity"]);
  if (typeof entity === "string") {
    return [entity];
  }
  return isRecord(entity)
    ? [entity.consumption, entity.production].filter((id): id is string => typeof id === "string")
    : [];
};

export const isShown = (config: Config, target: Target): boolean =>
  target.id === "home"
    ? getIn(config, ["entities", "home", "hide"]) !== true
    : sensorIds(config, target).length > 0;

// ---------------------------------------------------------------- fields, from the real schemas

export type Selector = Json;
export type Field = {
  id: string;
  path: string[];
  name: string;
  /** What the current editor calls it. */
  oldLabel: string;
  label: string;
  help?: string;
  selector: Selector;
  group: Group;
};

export type Group = "sensor" | "look" | "zero" | "info" | "outage" | "tap" | "colors" | "charge";

export const GROUP_TITLES: Record<Group, string> = {
  sensor: "Sensor and direction",
  look: "Number and unit",
  colors: "Colours",
  charge: "State of charge",
  zero: "When nothing flows",
  info: "Second line of text",
  outage: "Power outage",
  tap: "Tap actions",
};

const GROUP_BY_NAME: Record<string, Group> = {
  entity: "sensor",
  invert_state: "sensor",
  state_type: "sensor",
  override_state: "sensor",
  subtract_individual: "sensor",
  connect_to: "sensor",
  accept_negative: "sensor",
  show_direction: "sensor",
  inverted_animation: "sensor",
  calculate_flow_rate: "sensor",
  display_zero: "zero",
  display_zero_state: "zero",
  display_zero_tolerance: "zero",
  display_state: "zero",
  hide: "zero",
  color: "colors",
  color_idle: "colors",
  color_icon: "colors",
  color_value: "colors",
  color_circle: "colors",
  circle_animation: "colors",
  tap_action: "tap",
  hold_action: "tap",
  double_tap_action: "tap",
};

const PLAIN: Record<string, { label: string; help?: string }> = {
  name: { label: "Name" },
  icon: { label: "Icon" },
  invert_state: {
    label: "Sensor counts the other way round",
    help: "Turn on if the arrows point the wrong way.",
  },
  display_zero: { label: "Keep the circle when it reads zero" },
  display_zero_state: { label: "Show the number when it is zero" },
  display_zero_tolerance: {
    label: "Treat as zero below",
    help: "Hides sensor noise, for example 10 W of standby.",
  },
  display_state: { label: "Directions to show" },
  color_value: { label: "Colour the number" },
  color_icon: { label: "Colour the icon" },
  color_circle: { label: "Circle colour follows" },
  color: { label: "Colour" },
  color_idle: { label: "Colour when idle" },
  "color.consumption": { label: "Coming in" },
  "color.production": { label: "Going out" },
  "color.idle": { label: "Idle" },
  use_metadata: {
    label: "Use the sensor's own name and icon",
  },
  unit_of_measurement: { label: "Unit", help: "Leave empty to switch W, kW and MW by size." },
  unit_white_space: { label: "Space before the unit" },
  decimals: { label: "Decimals" },
  override_state: {
    label: "Use the home sensor instead of the calculation",
    help: "Without this, the card ignores the home sensor and adds up the other circles.",
  },
  subtract_individual: {
    label: "Leave devices out of the home number",
  },
  hide: { label: "Hide the home circle" },
  circle_animation: { label: "Animate the ring" },
  state_type: { label: "Show as" },
  connect_to: { label: "Draw a line to" },
  accept_negative: { label: "Allow negative readings" },
  show_direction: { label: "Show an arrow" },
  inverted_animation: { label: "Dots run towards home" },
  calculate_flow_rate: { label: "Dot speed follows the reading" },
  state_of_charge: { label: "Battery level sensor", help: "The one in %." },
  show_state_of_charge: { label: "Show the level" },
  state_of_charge_unit: { label: "Level unit" },
  state_of_charge_unit_white_space: { label: "Space before the level unit" },
  state_of_charge_decimals: { label: "Level decimals" },
  color_state_of_charge_value: { label: "Level colour" },
  tap_action: { label: "On tap" },
  hold_action: { label: "On hold" },
  double_tap_action: { label: "On double tap" },
  "secondary_info.entity": {
    label: "Second sensor",
    help: "For example a price or a temperature.",
  },
  "secondary_info.template": { label: "Or a template" },
  "secondary_info.sum_total": { label: "Add it to the main number" },
  "power_outage.entity": { label: "Outage sensor" },
  "power_outage.entity_generator": { label: "Generator sensor" },
  "power_outage.label_alert": { label: "Text during an outage" },
  "power_outage.icon_alert": { label: "Icon during an outage" },
  "power_outage.color_alert": { label: "Colour during an outage" },
  "power_outage.state_alert": { label: "Sensor state that means outage" },
  title: { label: "Card title" },
  flow_rate_model: { label: "How dot speed follows the reading" },
  topology: {
    label: "How your system is wired",
    help: "Pick battery hub if solar only reaches the house through the battery.",
  },
  base_decimals: { label: "Decimals for small values" },
  kilo_decimals: { label: "Decimals for kilo values" },
  mega_decimals: { label: "Decimals for mega values" },
  kilo_threshold: { label: "Switch to kilo from" },
  mega_threshold: { label: "Switch to mega from" },
  max_flow_rate: { label: "Slowest dot", help: "Seconds along a line." },
  min_flow_rate: { label: "Fastest dot", help: "Seconds along a line." },
  max_expected_power: { label: "Reading at full speed", help: "In watts." },
  min_expected_power: { label: "Reading at slowest speed", help: "In watts." },
  clickable_entities: { label: "Tap a circle to see its history" },
  disable_dots: { label: "Stop the moving dots" },
  no_labels: { label: "Hide the names" },
  keep_trailing_zeros: { label: "Keep trailing zeros, such as 1.0 kW" },
  sort_individual_devices: { label: "Put the biggest device first" },
  allow_layout_break: {
    label: "Always show four devices",
    help: "Even where the card is too narrow for them.",
  },
  energy_date_selection: { label: "Follow the dashboard's date picker" },
  collection_key: { label: "Date picker to follow", help: "Only if the dashboard has several." },
  "display_zero_lines.mode": { label: "Lines with nothing flowing" },
  "display_zero_lines.transparency": { label: "How faded, in %" },
  "display_zero_lines.grey_color": { label: "Grey to use" },
  "display_zero_lines.grey_out_circles": { label: "Grey out idle circles too" },
};

const groupOf = (path: string[], name: string): Group => {
  if (path[0] === "secondary_info") {
    return "info";
  }
  if (path[0] === "power_outage") {
    return "outage";
  }
  if (name.includes("state_of_charge")) {
    return "charge";
  }
  return GROUP_BY_NAME[path[0] ?? name] ?? "look";
};

/** Every leaf field of an ha-form schema, so no variant can silently drop an option. */
export const flatten = (schema: unknown, prefix: string[] = []): Field[] => {
  if (Array.isArray(schema)) {
    return schema.flatMap((entry: unknown) => flatten(entry, prefix));
  }
  if (!isRecord(schema)) {
    return [];
  }
  const name = typeof schema.name === "string" ? schema.name : "";
  const path = name ? [...prefix, name] : prefix;
  if (schema.schema !== undefined) {
    return flatten(schema.schema, path);
  }
  const key = path.join(".");
  const plain = PLAIN[key] ?? PLAIN[name];
  const translation =
    typeof schema.translation_key === "string" ? schema.translation_key : undefined;
  const oldLabel =
    { name: "Name", icon: "Icon", entity: "Entity", title: "Title" }[name] ??
    localize(`editor.${translation ?? name}`);
  return [
    {
      id: key,
      path,
      name,
      oldLabel,
      label: plain?.label ?? oldLabel,
      help: plain?.help,
      selector: isRecord(schema.selector) ? schema.selector : {},
      group: groupOf(path, name),
    },
  ];
};

/** A node's fields without the main sensor, which every variant draws itself. */
export const nodeFields = (info: NodeInfo): Field[] => {
  const seen = new Set<string>();
  return flatten(info.schema).filter((field) => {
    if (field.path[0] === "entity" || seen.has(field.id)) {
      return false;
    }
    seen.add(field.id);
    return true;
  });
};

export const buttonFields = flatten(buttonSchema);

const zeroLinesMode = (config: Config) => {
  const mode = getIn(config, ["display_zero_lines", "mode"]);
  return typeof mode === "string" ? mode : "show";
};

export const advancedSchema = (kind: CardKind, config: Config): readonly unknown[] =>
  (kind === "power" ? powerAdvanced : energyAdvanced)(zeroLinesMode(config));

export type CardGroup = { title: string; icon: string; fields: Field[] };

const CARD_GROUPS: { title: string; icon: string; names: string[] }[] = [
  {
    title: "Layout and wiring",
    icon: "mdi:vector-polyline",
    names: [
      "topology",
      "display_zero_lines",
      "no_labels",
      "sort_individual_devices",
      "allow_layout_break",
      "clickable_entities",
    ],
  },
  {
    title: "Number format",
    icon: "mdi:decimal",
    names: [
      "base_decimals",
      "kilo_decimals",
      "mega_decimals",
      "kilo_threshold",
      "mega_threshold",
      "keep_trailing_zeros",
    ],
  },
  {
    title: "Moving dots",
    icon: "mdi:dots-horizontal",
    names: [
      "disable_dots",
      "flow_rate_model",
      "min_flow_rate",
      "max_flow_rate",
      "min_expected_power",
      "max_expected_power",
    ],
  },
  {
    title: "Date picker",
    icon: "mdi:calendar",
    names: ["energy_date_selection", "collection_key"],
  },
];

export const TITLE_FIELD: Field = {
  id: "title",
  path: ["title"],
  name: "title",
  oldLabel: "Title",
  label: "Card title",
  selector: { text: {} },
  group: "look",
};

export const cardGroups = (kind: CardKind, config: Config): CardGroup[] => {
  const fields = flatten(advancedSchema(kind, config));
  return CARD_GROUPS.map(({ title, icon, names }) => ({
    title,
    icon,
    fields: names.flatMap((name) => fields.filter((field) => field.path[0] === name)),
  })).filter((group) => group.fields.length > 0);
};

export const CARD_DEFAULTS: Json = {
  clickable_entities: true,
  sort_individual_devices: true,
  energy_date_selection: true,
  topology: "standard",
  flow_rate_model: "duration",
  mode: "show",
};

// ---------------------------------------------------------------- a made-up home

type Reading = { state: string; unit: string; name: string };

const READINGS: Record<string, Reading> = {
  "sensor.grid_power": { state: "-1150", unit: "W", name: "Grid meter" },
  "sensor.roof_pv_power": { state: "4200", unit: "W", name: "Roof PV" },
  // Counts charging as positive, as many inverters do; the card expects the opposite.
  "sensor.battery_power": { state: "1600", unit: "W", name: "Battery inverter" },
  "sensor.battery_level": { state: "68", unit: "%", name: "Battery level" },
  "sensor.grid_fossil_share": { state: "34", unit: "%", name: "Grid fossil share" },
  "sensor.house_power": { state: "1450", unit: "W", name: "House meter" },
  "sensor.wallbox_power": { state: "0", unit: "W", name: "Wallbox" },
  "sensor.heat_pump_power": { state: "620", unit: "W", name: "Heat pump" },
  "sensor.washing_machine_power": { state: "340", unit: "W", name: "Washing machine" },
  "sensor.garage_power": { state: "85", unit: "W", name: "Garage meter" },
  "sensor.grid_import_energy": { state: "5.2", unit: "kWh", name: "Grid import" },
  "sensor.grid_export_energy": { state: "3.8", unit: "kWh", name: "Grid export" },
  "sensor.roof_pv_energy": { state: "21.4", unit: "kWh", name: "Roof PV yield" },
  "sensor.battery_discharge_energy": { state: "4.6", unit: "kWh", name: "Battery discharged" },
  "sensor.battery_charge_energy": { state: "5.1", unit: "kWh", name: "Battery charged" },
  "sensor.house_energy": { state: "22.3", unit: "kWh", name: "House consumption" },
  "sensor.wallbox_energy": { state: "8.8", unit: "kWh", name: "Wallbox energy" },
  "sensor.heat_pump_energy": { state: "6.2", unit: "kWh", name: "Heat pump energy" },
  "sensor.electricity_price": { state: "0.31", unit: "€/kWh", name: "Electricity price" },
  "sensor.outdoor_temperature": { state: "7.5", unit: "°C", name: "Outdoor temperature" },
  "binary_sensor.grid_outage": { state: "off", unit: "", name: "Grid outage" },
};

export const STATES: StateFixtures = Object.fromEntries(
  Object.entries(READINGS).map(([id, { state, unit, name }]) => [
    id,
    sensor(state, { unit: unit || undefined, name }),
  ])
);

export const entityIds = Object.keys(READINGS);
export const entityName = (id: string) => READINGS[id]?.name ?? id;
export const entityUnit = (id: string) => READINGS[id]?.unit ?? "";
export const entityNumber = (id: string) => Number(READINGS[id]?.state);
export const entityReading = (id: string) => {
  const reading = READINGS[id];
  if (!reading) {
    return "not found";
  }
  const number = Number(reading.state);
  return Number.isFinite(number)
    ? `${number.toLocaleString("en", { maximumFractionDigits: 2 })} ${reading.unit}`.replace(
        "-",
        "−"
      )
    : reading.state;
};

/** Units that make sense for a field, so the picker can list those first. */
export const suits = (kind: CardKind, want: "main" | "percent" | "any") => (id: string) => {
  if (want === "any") {
    return true;
  }
  const unit = entityUnit(id);
  return want === "percent" ? unit === "%" : unit === (kind === "power" ? "W" : "kWh");
};

/** What the card makes of a single two-way sensor right now, in words. */
export const directionNow = (config: Config, target: Target) => {
  const entity = getIn(config, [...target.path, "entity"]);
  if (typeof entity !== "string" || !target.info.twoWay) {
    return undefined;
  }
  const number = entityNumber(entity);
  // A sensor at zero says nothing about its direction.
  if (!number) {
    return undefined;
  }
  const inverted = getIn(config, [...target.path, "invert_state"]) === true;
  const incoming = inverted ? number < 0 : number > 0;
  const words =
    target.info.key === "grid"
      ? { in: "buying from the grid", out: "selling to the grid" }
      : { in: "discharging", out: "charging" };
  return { now: incoming ? words.in : words.out, other: incoming ? words.out : words.in, inverted };
};

export type StartKey = "new" | "existing" | "empty";
export const STARTS: { key: StartKey; label: string }[] = [
  { key: "new", label: "Just added" },
  { key: "existing", label: "Set up before" },
  { key: "empty", label: "No sensors found" },
];

const newEntities = (kind: CardKind): Json =>
  kind === "power"
    ? {
        grid: { entity: "sensor.grid_power" },
        solar: { entity: "sensor.roof_pv_power" },
        battery: { entity: "sensor.battery_power", state_of_charge: "sensor.battery_level" },
      }
    : {
        grid: {
          entity: {
            consumption: "sensor.grid_import_energy",
            production: "sensor.grid_export_energy",
          },
        },
        solar: { entity: "sensor.roof_pv_energy" },
        battery: {
          entity: {
            consumption: "sensor.battery_discharge_energy",
            production: "sensor.battery_charge_energy",
          },
        },
      };

export const startConfig = (kind: CardKind, start: StartKey): Config => {
  const type = `custom:${kind}-flow-card-plus`;
  const suffix = kind === "power" ? "power" : "energy";
  if (start === "empty") {
    return { type, entities: {} };
  }
  const entities = newEntities(kind);
  if (start === "new") {
    return { type, entities };
  }
  const battery = isRecord(entities.battery) ? entities.battery : {};
  return {
    type,
    title: kind === "power" ? "Right now" : "Today",
    entities: {
      ...entities,
      battery: kind === "power" ? { ...battery, invert_state: true } : battery,
      fossil_fuel_percentage: { entity: "sensor.grid_fossil_share" },
      individual: [
        {
          entity: `sensor.wallbox_${suffix}`,
          name: "Car",
          icon: "mdi:car-electric",
          display_zero: true,
        },
        { entity: `sensor.heat_pump_${suffix}`, name: "Heat pump", icon: "mdi:heat-pump" },
      ],
    },
    display_zero_lines: { mode: "transparency", transparency: 50 },
  };
};
