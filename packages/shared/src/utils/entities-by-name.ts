import { type ComboEntity, type ConfigEntities } from "../types";
import { type UnitFamily } from "./energy-dashboard-entities";
import { isNumberValue, sortedCopy } from "./utils";
import { type HomeAssistant } from "custom-card-helpers";

const NODE_WORDS = {
  grid: ["grid", "utility", "net", "mains", "meter"],
  solar: ["solar", "pv", "photovoltaic"],
  battery: ["battery", "batt", "storage"],
};
type NodeName = keyof typeof NODE_WORDS;
const NODES: NodeName[] = ["grid", "solar", "battery"];

/** Words for energy leaving a node (a split entity's consumption) and entering it (its production). */
const OUT_WORDS =
  "import imported consumption consumed discharge discharged discharging from".split(" ");
const IN_WORDS = "export exported return returned production charge charged charging to".split(" ");

const HOME_WORDS = ["home", "house", "household", "load"];
/** Words that leave a home sensor measuring the whole home, unlike `home_office_power`. */
const WHOLE_HOME_WORDS =
  "sensor total current active inverter consumption consumed usage power energy daily today".split(
    " "
  );

type Sensor = { id: string; words: string[] };

const hasAny = (words: string[], list: string[]): boolean =>
  list.some((word) => words.includes(word));

/**
 * Available sensors of a device class, as the whole words of their ID, shortest ID first.
 * Forecasts measure power too, but not what flows now.
 */
const sensorsOf = (hass: HomeAssistant, deviceClass: string): Sensor[] =>
  sortedCopy(
    Object.values(hass.states)
      .filter(
        ({ entity_id, state, attributes }) =>
          entity_id.startsWith("sensor.") &&
          isNumberValue(state) &&
          attributes.device_class === deviceClass
      )
      .map(({ entity_id }) => ({ id: entity_id, words: entity_id.split(/[._]/u) }))
      .filter(({ words }) => !words.includes("forecast")),
    (a, b) => a.id.length - b.id.length
  );

/** The only node a sensor's name points at, if it points at exactly one. */
const namedNode = ({ words }: Sensor): NodeName | undefined => {
  const [node, ...others] = NODES.filter((name) => hasAny(words, NODE_WORDS[name]));
  return others.length === 0 ? node : undefined;
};

const isWholeHome = ({ words }: Sensor): boolean =>
  hasAny(words, HOME_WORDS) &&
  words.every((word) => HOME_WORDS.includes(word) || WHOLE_HOME_WORDS.includes(word));

const withoutDirection = ({ words }: Sensor): string =>
  words.filter((word) => !OUT_WORDS.includes(word) && !IN_WORDS.includes(word)).join();

/**
 * A node's entity from one of its sensors. A sensor named after one direction is paired with the
 * one named after the other; one that only measures energy entering the node is no use alone,
 * since the cards would read it as energy leaving.
 */
const nodeEntity = (
  sensors: Sensor[],
  node: NodeName,
  sensor: Sensor
): string | ComboEntity | undefined => {
  const isOut = hasAny(sensor.words, OUT_WORDS);
  if (node === "solar" || isOut === hasAny(sensor.words, IN_WORDS)) {
    return sensor.id;
  }
  const opposite = sensors.find(
    (other) =>
      hasAny(other.words, isOut ? IN_WORDS : OUT_WORDS) &&
      !hasAny(other.words, isOut ? OUT_WORDS : IN_WORDS) &&
      withoutDirection(other) === withoutDirection(sensor)
  );
  if (!opposite) {
    return isOut ? sensor.id : undefined;
  }
  const [out, into] = isOut ? [sensor, opposite] : [opposite, sensor];
  return { consumption: out.id, production: into.id };
};

const withNode = (
  entities: ConfigEntities,
  node: NodeName,
  entity: string | ComboEntity
): ConfigEntities => ({ ...entities, [node]: { entity } });

/**
 * Fills grid, solar, battery and its state of charge from entity IDs where
 * `known` has none. A sensor counts for a node only when its name points at no other node, so
 * `battery_grid_power` is left for the user to place.
 */
export const withEntitiesByName = (
  hass: HomeAssistant,
  family: UnitFamily,
  known: ConfigEntities
): ConfigEntities => {
  const sensors = sensorsOf(hass, family);
  let entities = known;
  for (const node of NODES.filter((name) => !known[name])) {
    const entity = sensors
      .filter((sensor) => namedNode(sensor) === node)
      .map((sensor) => nodeEntity(sensors, node, sensor))
      .find(Boolean);
    if (entity) {
      entities = withNode(entities, node, entity);
    }
  }
  const battery = entities.battery;
  if (battery && !battery.state_of_charge) {
    const levels = sensorsOf(hass, "battery");
    const stateOfCharge =
      levels.find(({ words }) => words.includes("soc")) ??
      levels.find(({ words }) => hasAny(words, NODE_WORDS.battery));
    if (stateOfCharge) {
      return { ...entities, battery: { ...battery, state_of_charge: stateOfCharge.id } };
    }
  }
  return entities;
};

/**
 * Entities for a card built around one sensor: the sensor on the node its name points at, the
 * other nodes guessed by name. Null when the name says nothing about grid, solar, battery or the
 * whole home, or when no node is left to draw a flow from.
 */
export const entitiesAround = (
  hass: HomeAssistant,
  family: UnitFamily,
  entityId: string
): ConfigEntities | null => {
  const sensors = sensorsOf(hass, family);
  const picked = sensors.find(({ id }) => id === entityId);
  if (!picked) {
    return null;
  }
  const node = namedNode(picked);
  if (node) {
    const entity = nodeEntity(sensors, node, picked);
    return entity ? withEntitiesByName(hass, family, withNode({}, node, entity)) : null;
  }
  if (!isWholeHome(picked)) {
    return null;
  }
  const entities = withEntitiesByName(hass, family, {});
  return NODES.some((name) => entities[name]) ? { ...entities, home: { entity: entityId } } : null;
};
