import {
  columns,
  type FormSchema,
  numberBox,
  plain,
  section,
  sensorPicker,
  textBox,
  toggle,
} from "../form-schema";
import { actionSection, colorFollows, directionalColorsSection } from "./_schema-base";

const FOLLOWED = { consumption: "charging", production: "discharging" };

export const stateOfChargeField = plain(sensorPicker("state_of_charge"));

/** How the battery level is written; there is nothing to write without its sensor. */
export const stateOfChargeSection = section(
  "battery_level",
  "mdi:battery-70",
  columns([
    textBox("state_of_charge_unit"),
    numberBox("state_of_charge_decimals", { max: 4, step: 1 }),
    colorFollows("color_state_of_charge_value", FOLLOWED),
    toggle("show_state_of_charge", { default: true }),
    toggle("state_of_charge_unit_white_space", {
      translation_key: "label.unit_white_space",
      default: true,
    }),
  ])
);

export const batterySchema: FormSchema = [
  directionalColorsSection({
    colors: { consumption: "discharging", production: "charging" },
    follow: FOLLOWED,
  }),
  actionSection,
];
