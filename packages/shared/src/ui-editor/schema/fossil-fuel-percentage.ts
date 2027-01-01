import localize from "@flixlix-cards/shared/i18n";
import { colorPicker, columns, dropdown, type FormSchema, plain, section } from "../form-schema";
import {
  actionSection,
  colorIcon,
  colorValue,
  secondaryInfoSection,
  unitWhiteSpace,
} from "./_schema-base";

export const nonFossilSchema: FormSchema = [
  section(
    "number_format",
    "mdi:decimal",
    columns([
      plain(
        dropdown("state_type", [
          { value: "power", label: localize("editor.mode_power") },
          { value: "percentage", label: "%" },
        ])
      ),
      unitWhiteSpace,
    ])
  ),
  section("custom_colors", "mdi:palette", columns([colorPicker("color"), colorValue, colorIcon])),
  secondaryInfoSection(),
  actionSection,
];
