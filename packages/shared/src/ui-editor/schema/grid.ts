import {
  colorPicker,
  columns,
  entityPicker,
  type FormSchema,
  section,
  textBox,
} from "../form-schema";
import { actionSection, directionalColorsSection, secondaryInfoSection } from "./_schema-base";

const DIRECTIONS = { consumption: "buying_from_grid", production: "selling_to_grid" };

export const gridSchema: FormSchema = [
  directionalColorsSection({ colors: DIRECTIONS, follow: DIRECTIONS }),
  secondaryInfoSection(),
  section(
    "power_outage",
    "mdi:transmission-tower-off",
    columns([
      entityPicker("entity"),
      entityPicker("entity_generator"),
      textBox("label_alert"),
      { name: "icon_alert", selector: { icon: {} } },
      colorPicker("color_alert"),
      textBox("state_alert", { default: "on" }),
    ]),
    "power_outage"
  ),
  actionSection,
];
