import {
  type ConfigEntities,
  type ConfigEntity,
  type FlowCardPlusConfig,
  type IndividualDeviceType,
} from "@flixlix-cards/shared/types";
import { type FormField, type FormSchema } from "../form-schema";
import { connectToField } from "../schema/auxiliary";
import { batterySchema, stateOfChargeField } from "../schema/battery";
import { nonFossilSchema } from "../schema/fossil-fuel-percentage";
import { gridSchema } from "../schema/grid";
import { homeSchema } from "../schema/home";
import { individualSchema } from "../schema/individual";
import { solarSchema } from "../schema/solar";
import { entityIds } from "../utils/sensors";

export const MAIN_NODES = [
  "grid",
  "solar",
  "battery",
  "home",
  "fossil_fuel_percentage",
  "auxiliary",
] as const;

export type MainNode = (typeof MAIN_NODES)[number];
export type NodeKind = MainNode | "individual";

/** One node of the card: a main node, or an individual device by its position. */
export type NodeRef = { kind: MainNode } | { kind: "individual"; index: number };

type NodeEditor = {
  icon: string;
  color: string;
  /** Asked right after the node's sensor. */
  lead?: FormField;
  /** The options only this kind of node has, or has in its own way. */
  schema: FormSchema;
  /** Whether the node stays at zero while `display_zero` is unset; without it, it never hides. */
  displayZero?: boolean;
  /** Whether `display_zero_state` can hide the number alone. */
  hidesNumber?: boolean;
  /** The most decimals its number can have; without it, the card writes the number its own way. */
  decimals?: number;
};

export const NODE_EDITORS: Record<NodeKind, NodeEditor> = {
  grid: {
    icon: "mdi:transmission-tower",
    color: "var(--energy-grid-consumption-color, #488fc2)",
    schema: gridSchema,
    decimals: 10,
    displayZero: true,
  },
  solar: {
    icon: "mdi:solar-power",
    color: "var(--energy-solar-color, #ff9800)",
    schema: solarSchema,
    decimals: 10,
    displayZero: true,
    hidesNumber: true,
  },
  battery: {
    icon: "mdi:battery-high",
    color: "var(--energy-battery-in-color, #f06292)",
    lead: stateOfChargeField,
    schema: batterySchema,
    decimals: 10,
    displayZero: true,
  },
  home: {
    icon: "mdi:home",
    color: "var(--primary-color)",
    schema: homeSchema,
  },
  fossil_fuel_percentage: {
    icon: "mdi:leaf",
    color: "var(--energy-non-fossil-color, #0f9d58)",
    schema: nonFossilSchema,
    displayZero: false,
    hidesNumber: true,
  },
  auxiliary: {
    icon: "mdi:circle-multiple-outline",
    color: "var(--secondary-text-color)",
    lead: connectToField,
    schema: individualSchema,
    decimals: 4,
    displayZero: false,
    hidesNumber: true,
  },
  individual: {
    icon: "mdi:flash",
    color: "var(--secondary-text-color)",
    schema: individualSchema,
    decimals: 4,
    displayZero: false,
    hidesNumber: true,
  },
};

export const nodeId = (ref: NodeRef): string =>
  ref.kind === "individual" ? `individual-${ref.index}` : ref.kind;

export const devicesOf = (config: FlowCardPlusConfig): IndividualDeviceType[] => {
  const devices = config.entities.individual;
  return Array.isArray(devices) ? devices : [];
};

export const nodeConfig = (config: FlowCardPlusConfig, ref: NodeRef): ConfigEntity | undefined =>
  ref.kind === "individual" ? devicesOf(config)[ref.index] : config.entities[ref.kind];

/** Writes the devices; an emptied list drops `individual` from the YAML. */
export const setDevices = <T extends FlowCardPlusConfig>(
  config: T,
  devices: IndividualDeviceType[]
): T => {
  const { individual: _previous, ...entities } = config.entities;
  return {
    ...config,
    entities: devices.length > 0 ? { ...entities, individual: devices } : entities,
  };
};

/** Writes a node's options as the form returned them. */
export const setNode = <T extends FlowCardPlusConfig>(
  config: T,
  ref: NodeRef,
  node: Record<string, unknown>
): T => {
  if (ref.kind !== "individual") {
    return { ...config, entities: { ...config.entities, [ref.kind]: node } };
  }
  const devices = [...devicesOf(config)];
  devices[ref.index] = { ...node, entity: typeof node.entity === "string" ? node.entity : "" };
  return setDevices(config, devices);
};

export const removeNode = <T extends FlowCardPlusConfig>(config: T, ref: NodeRef): T => {
  if (ref.kind === "individual") {
    return setDevices(
      config,
      devicesOf(config).filter((_, index) => index !== ref.index)
    );
  }
  const entities: ConfigEntities = { ...config.entities };
  delete entities[ref.kind];
  return { ...config, entities };
};

/** Whether any node reads an entity yet; a card added without one starts with the questions. */
export const hasSensors = ({ entities }: FlowCardPlusConfig): boolean =>
  [
    ...MAIN_NODES.map((node) => entities[node]),
    ...[entities.individual, entities.individual1, entities.individual2].flatMap(
      (devices) => devices ?? []
    ),
  ].some((node) => entityIds(node?.entity).length > 0);
