import localize from "@flixlix-cards/shared/i18n";
import { colorPicker, columns, dropdown, type FormSchema, plain, section } from "../form-schema";
import { actionSection, colorIcon, colorValue, secondaryInfoSection } from "./_schema-base";

export const stateTypeField = plain(
  dropdown(
    "state_type",
    [
      { value: "power", label: localize("editor.mode_power") },
      { value: "percentage", label: "%" },
    ],
    { default: "power" }
  )
);

export const nonFossilSchema: FormSchema = [
  section("colors", "mdi:palette", columns([colorPicker("color"), colorValue, colorIcon])),
  secondaryInfoSection(),
  actionSection,
];
