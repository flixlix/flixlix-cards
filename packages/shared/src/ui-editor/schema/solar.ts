import { colorPicker, columns, type FormSchema, section, toggle } from "../form-schema";
import {
  actionSection,
  colorIcon,
  colorValue,
  numberFormatSection,
  secondaryInfoSection,
} from "./_schema-base";

export const solarSchema: FormSchema = [
  numberFormatSection(10),
  section("custom_colors", "mdi:palette", columns([colorPicker("color"), colorValue, colorIcon])),
  secondaryInfoSection([toggle("sum_total", { translation_key: "sum_total" })]),
  actionSection,
];
