import localize from "@flixlix-cards/shared/i18n";
import { columns, dropdown, type FormSchema, plain, section, toggle } from "../form-schema";
import { actionSection, secondaryInfoSection } from "./_schema-base";

const colorOptions = [
  { value: true, label: localize("editor.color_dynamically") },
  { value: false, label: localize("editor.no_color") },
  "solar",
  "grid",
  "battery",
];

export const homeSchema: FormSchema = [
  plain(toggle("subtract_individual")),
  plain(toggle("hide")),
  section(
    "custom_colors",
    "mdi:palette",
    columns([
      plain(dropdown("color_value", colorOptions)),
      plain(dropdown("color_icon", colorOptions)),
      plain(toggle("circle_animation", { default: true })),
    ])
  ),
  secondaryInfoSection(),
  actionSection,
];
