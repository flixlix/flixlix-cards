import {
  colorPicker,
  columns,
  entityPicker,
  type FormSchema,
  section,
  textBox,
} from "../form-schema";
import {
  actionSection,
  directionalColorsSection,
  numberFormatSection,
  secondaryInfoSection,
} from "./_schema-base";

export const gridSchema: FormSchema = [
  numberFormatSection(10),
  directionalColorsSection,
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
      textBox("state_alert"),
    ]),
    "power_outage"
  ),
  actionSection,
];
