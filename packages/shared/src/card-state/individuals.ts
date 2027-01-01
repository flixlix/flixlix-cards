import { getFirstEntityName } from "@flixlix-cards/shared/states/utils/mutli-entity";
import {
  INDIVIDUAL_POSITIONS,
  type IndividualDeviceType,
  type IndividualObject,
  type IndividualPosition,
} from "@flixlix-cards/shared/types";
import {
  computeFieldIcon,
  computeFieldName,
} from "@flixlix-cards/shared/utils/compute-field-attributes";
import { convertColorListToHex } from "@flixlix-cards/shared/utils/convert-color";
import { isNumberValue, nonEmpty, sortedCopy } from "@flixlix-cards/shared/utils/utils";
import { type HomeAssistant } from "custom-card-helpers";
import { type Formatter } from "./format";
import { type Normalized } from "./normalize";
import { type CardStateInput, type IndividualSlot, type ReadyCardState } from "./types";

const unconfigured: IndividualObject = {
  field: undefined,
  entity: "",
  has: false,
  state: null,
  displayZero: false,
  displayZeroTolerance: 0,
  icon: "",
  name: "",
  color: null,
  invertAnimation: false,
  showDirection: false,
  displayState: "",
  secondary: {
    entity: undefined,
    icon: undefined,
    text: undefined,
    templateResult: undefined,
    show: false,
  },
};

const missingStates = new Set(["", "unavailable", "unknown"]);

/**
 * The secondary entity's state, numeric or text such as "heating"; null while it is missing.
 * `periodValue` replaces the live state with the entity's energy over the selected period.
 */
const secondaryReading = (
  hass: HomeAssistant,
  field: IndividualDeviceType,
  periodValue: number | null
) => {
  if (periodValue !== null) {
    return periodValue === 0 ? null : periodValue;
  }
  const entity = field.secondary_info?.entity;
  const state = entity === undefined ? undefined : hass.states[getFirstEntityName(entity)]?.state;
  if (state === undefined || missingStates.has(state)) {
    return null;
  }
  const value = isNumberValue(state) ? Number(state) : state;
  return value === 0 ? null : value;
};

const secondaryShown = (
  info: IndividualDeviceType["secondary_info"],
  state: string | number | null,
  templateResult: string | undefined
): boolean => {
  if (templateResult || info?.display_zero) {
    return true;
  }
  if (!state) {
    return false;
  }
  if (!isNumberValue(state)) {
    return true;
  }
  return Number(state) >= (info?.display_zero_tolerance ?? 0) || !!info?.accept_negative;
};

const individualSecondary = (
  hass: HomeAssistant,
  format: Formatter,
  field: IndividualDeviceType,
  templateResult: string | undefined,
  periodValue: number | null
): IndividualObject["secondary"] => {
  const info = field.secondary_info;
  const state = secondaryReading(hass, field, periodValue);
  return {
    entity: nonEmpty(info?.entity),
    icon: nonEmpty(info?.icon),
    text: !info?.entity
      ? undefined
      : format(state, {
          unit: nonEmpty(info.unit_of_measurement),
          unitWhiteSpace: info.unit_white_space !== false,
          decimals: info.decimals ?? 0,
          accept_negative: info.accept_negative ?? false,
          reading: periodValue !== null,
        }),
    templateResult: nonEmpty(templateResult),
    show: secondaryShown(info, state, templateResult),
    tap_action: info?.tap_action,
    hold_action: info?.hold_action,
    double_tap_action: info?.double_tap_action,
  };
};

const fieldColor = (color: IndividualDeviceType["color"]): string | null => {
  if (typeof color === "string" && color) {
    return color;
  }
  return typeof color === "object" ? convertColorListToHex(color) : null;
};

type DeviceReading = {
  state: number;
  has: boolean;
  feeding: boolean;
  templateResult: string | undefined;
  secondaryPeriodValue: number | null;
};

const deviceNode = (
  input: CardStateInput,
  format: Formatter,
  field: IndividualDeviceType,
  { state, has, feeding, templateResult, secondaryPeriodValue }: DeviceReading,
  fallbackName: string
): IndividualObject => ({
  field,
  entity: field.entity,
  has,
  state,
  displayZero: field.display_zero ?? false,
  displayZeroTolerance: field.display_zero_tolerance ?? 0,
  icon: computeFieldIcon(input.hass, field, "mdi:flash"),
  name: computeFieldName(input.hass, field, fallbackName),
  color: fieldColor(field.color),
  invertAnimation: (field.inverted_animation ?? false) !== feeding,
  showDirection: field.show_direction ?? false,
  displayState: format(feeding ? -state : state, {
    decimals: field.decimals,
    unit: field.unit_of_measurement,
    unitWhiteSpace: field.unit_white_space,
    accept_negative: feeding,
    reading: true,
  }),
  secondary: individualSecondary(input.hass, format, field, templateResult, secondaryPeriodValue),
});

const periodSecondaries = ({ readings }: CardStateInput) =>
  readings.status === "ready" ? readings.periodSecondaries : undefined;

/** Individual device nodes in config order. */
export const individualNodes = (
  input: CardStateInput,
  { totals, presence, feedingIndividuals }: Normalized,
  format: Formatter
): IndividualObject[] =>
  (input.config.entities.individual ?? []).map((field, index) =>
    field?.entity
      ? deviceNode(
          input,
          format,
          field,
          {
            state: totals.individuals[index] ?? 0,
            has: presence.individuals[index] ?? false,
            feeding: feedingIndividuals[index] ?? false,
            templateResult: input.templates.individual[index],
            secondaryPeriodValue: periodSecondaries(input)?.individuals[index] ?? null,
          },
          "Individual"
        )
      : unconfigured
  );

/** The display-only node under the grid; built like an individual device. */
export const auxiliaryNode = (
  input: CardStateInput,
  { presence, auxiliary }: Normalized,
  format: Formatter
): IndividualObject => {
  const field = input.config.entities.auxiliary;
  if (!field?.entity) {
    return unconfigured;
  }
  return deviceNode(
    input,
    format,
    field,
    {
      state: auxiliary.total,
      has: presence.auxiliary,
      feeding: auxiliary.feeding,
      templateResult: input.templates.auxiliarySecondary,
      secondaryPeriodValue: periodSecondaries(input)?.auxiliary ?? null,
    },
    "Auxiliary"
  );
};

const byStateThenEntity = (a: IndividualSlot, b: IndividualSlot) =>
  (b.node.state ?? 0) - (a.node.state ?? 0) || a.node.entity.localeCompare(b.node.entity);

/** Cards narrower than this show two individual devices unless `allow_layout_break` is set. */
const WIDTH_FOR_FOUR_INDIVIDUALS = 359;

type IndividualSlots = ReadyCardState["individualSlots"];
type SlotName = keyof IndividualSlots;

/** The order in which devices without a `position` fill the slots. */
const SLOT_ORDER: readonly SlotName[] = ["leftTop", "leftBottom", "rightTop", "rightBottom"];

const ROW_SLOTS: Record<IndividualPosition, readonly SlotName[]> = {
  top: ["leftTop", "rightTop"],
  bottom: ["leftBottom", "rightBottom"],
};

/** A `position` written by hand in YAML may be anything; only a known row pins the device. */
const rowOf = (device: IndividualSlot): IndividualPosition | undefined =>
  INDIVIDUAL_POSITIONS.find((row) => row === device.node.field?.position);

const pairUp = (slots: readonly SlotName[], devices: IndividualSlot[]) =>
  devices.slice(0, slots.length).map((device, index) => [slots[index], device] as const);

/**
 * Devices with a `position` take the free slots of their row in order; the others, and those
 * left over when their row is full, fill the remaining slots in order, so a position never hides
 * a device.
 */
const assignSlots = (visible: IndividualSlot[], open: readonly SlotName[]): IndividualSlots => {
  const pinned = INDIVIDUAL_POSITIONS.flatMap((position) =>
    pairUp(
      ROW_SLOTS[position].filter((slot) => open.includes(slot)),
      visible.filter((device) => rowOf(device) === position)
    )
  );
  const pinnedSlots = new Set(pinned.map(([slot]) => slot));
  const pinnedDevices = new Set(pinned.map(([, device]) => device));
  const placed = new Map([
    ...pinned,
    ...pairUp(
      open.filter((slot) => !pinnedSlots.has(slot)),
      visible.filter((device) => !pinnedDevices.has(device))
    ),
  ]);
  return {
    leftTop: placed.get("leftTop"),
    leftBottom: placed.get("leftBottom"),
    rightTop: placed.get("rightTop"),
    rightBottom: placed.get("rightBottom"),
  };
};

/** Sorts individual devices unless `sort_individual_devices` is false, then places the visible ones into the four slots. */
export const placeIndividuals = (input: CardStateInput, devices: IndividualSlot[]) => {
  const sorted =
    input.config.sort_individual_devices === false
      ? devices
      : sortedCopy(devices, byStateThenEntity);
  const open =
    input.config.allow_layout_break || input.width >= WIDTH_FOR_FOUR_INDIVIDUALS
      ? SLOT_ORDER
      : SLOT_ORDER.slice(0, 2);
  const visible = sorted.filter((device) => device.node.has).slice(0, open.length);
  return { visible, slots: assignSlots(visible, open) };
};
