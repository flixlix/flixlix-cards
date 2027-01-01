import { columns, dropdown, type FormSchema, plain, section, toggle } from "../form-schema";
import { actionSection, secondaryInfoSection } from "./_schema-base";

const colorOptions = ["color_dynamically", "no_color", "solar", "grid", "battery"];

export const homeSchema: FormSchema = [
  plain(toggle("subtract_individual")),
  plain(toggle("hide")),
  section(
    "colors",
    "mdi:palette",
    columns([
      plain(dropdown("color_value", colorOptions, { default: "no_color" })),
      plain(dropdown("color_icon", colorOptions, { default: "no_color" })),
      plain(toggle("circle_animation", { default: true })),
    ])
  ),
  secondaryInfoSection(),
  actionSection,
];
