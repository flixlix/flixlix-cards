import {
  columns,
  dropdown,
  entityPicker,
  type FormSchema,
  numberBox,
  plain,
  section,
  textBox,
  toggle,
} from "../form-schema";
import { actionSection, directionalColorsSection, numberFormatSection } from "./_schema-base";

export const stateOfChargeField = plain(entityPicker("state_of_charge"));

export const batterySchema: FormSchema = [
  section(
    "state_of_charge",
    "mdi:battery-70",
    columns([
      textBox("state_of_charge_unit"),
      numberBox("state_of_charge_decimals", { max: 4, step: 1 }),
      dropdown("color_state_of_charge_value", [
        "no_color",
        "color_dynamically",
        "production",
        "consumption",
      ]),
      toggle("show_state_of_charge", { default: true }),
      toggle("state_of_charge_unit_white_space", {
        translation_key: "label.unit_white_space",
        default: true,
      }),
    ])
  ),
  numberFormatSection(10),
  directionalColorsSection,
  actionSection,
];
