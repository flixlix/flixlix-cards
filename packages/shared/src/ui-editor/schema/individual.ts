import localize from "@flixlix-cards/shared/i18n";
import {
  colorPicker,
  columns,
  type FormGroup,
  type FormSchema,
  plain,
  section,
  toggle,
} from "../form-schema";
import {
  actionSection,
  colorIcon,
  colorValue,
  numberFormatSection,
  secondaryInfoSection,
} from "./_schema-base";

export const individualSchema: FormSchema = [
  section(
    "flow",
    "mdi:transit-connection-variant",
    columns([
      plain(toggle("accept_negative")),
      plain(toggle("show_direction")),
      plain(toggle("inverted_animation")),
      plain(toggle("calculate_flow_rate", { default: true })),
    ])
  ),
  numberFormatSection(4),
  section(
    "custom_colors",
    "mdi:palette",
    columns([
      colorPicker("color"),
      colorPicker("color_idle"),
      colorValue,
      { ...colorIcon, default: true },
    ])
  ),
  secondaryInfoSection([toggle("sum_total", { translation_key: "sum_total_individual" })]),
  actionSection,
];

/**
 * The device's visibility conditions as YAML, should Home Assistant's own conditions editor not
 * be there: it is defined while a dashboard is being edited, but it is not a public API.
 */
export const individualVisibilityAsYaml: FormGroup = {
  title: localize("editor.visibility"),
  name: "",
  icon: "mdi:eye-outline",
  type: "expandable",
  schema: [{ name: "visibility", selector: { object: {} } }],
};
