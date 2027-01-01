import localize from "@flixlix-cards/shared/i18n";
import {
  colorPicker,
  columns,
  dropdown,
  entityPicker,
  type FormField,
  type FormGroup,
  numberBox,
  plain,
  section,
  textBox,
  toggle,
} from "../form-schema";

export function getEntitySeparatedSelectionSchema() {
  return {
    type: "expandable",
    title: localize("editor.separated"),
    name: "entity",
    schema: [
      {
        name: "consumption",
        label: "Consumption Entity",
        selector: { entity: {} },
      },
      {
        name: "production",
        label: "Production Entity",
        selector: { entity: {} },
      },
    ],
  } as const;
}

export const customColorsSchema = {
  name: "color",
  title: localize("editor.custom_colors"),
  type: "expandable",
  schema: [
    {
      type: "grid",
      column_min_width: "200px",
      schema: [
        {
          name: "consumption",
          label: "Consumption",
          selector: { color_rgb: {} },
        },
        {
          name: "production",
          label: "Production",
          selector: { color_rgb: {} },
        },
      ],
    },
  ],
} as const;

export const actionSchema = [
  {
    name: "tap_action",
    selector: {
      ui_action: {},
    },
  },
  {
    name: "hold_action",
    selector: {
      ui_action: {},
    },
  },
  {
    name: "double_tap_action",
    selector: {
      ui_action: {},
    },
  },
] as const;

export const nameAndIcon = columns([
  { name: "name", selector: { text: {} } },
  { name: "icon", selector: { icon: {} } },
]);

export const useMetadata = plain(toggle("use_metadata"));
export const invertState = plain(toggle("invert_state", { help: "invert_state" }));
export const colorValue = plain(toggle("color_value"));
export const colorIcon = plain(toggle("color_icon"));
export const unitWhiteSpace = plain(toggle("unit_white_space", { default: true }));
export const tolerance = plain(
  numberBox(
    "display_zero_tolerance",
    { max: 1000000, step: 0.1 },
    { help: "display_zero_tolerance" }
  )
);

const unitOfMeasurement = textBox("unit_of_measurement", { help: "unit_of_measurement" });

/** A node's own unit, unit white space and decimals; a unit keeps the value unscaled. */
export const numberFormatSection = (maxDecimals: number): FormGroup =>
  section(
    "number_format",
    "mdi:decimal",
    columns([
      unitOfMeasurement,
      numberBox("decimals", { max: maxDecimals, step: 1 }),
      unitWhiteSpace,
    ])
  );

export const actionSection = section("action", "mdi:gesture-tap", actionSchema);

export const secondaryInfoSection = (more: readonly FormField[] = []): FormGroup =>
  section(
    "secondary_info",
    "mdi:text-short",
    [
      entityPicker("entity", { translation_key: "label.secondary_entity" }),
      { name: "template", selector: { template: {} } },
      ...columns([
        { name: "icon", selector: { icon: {} } },
        textBox("unit_of_measurement"),
        numberBox("decimals", { max: 10, step: 1 }),
        tolerance,
        colorValue,
        unitWhiteSpace,
        plain(toggle("display_zero")),
        plain(toggle("accept_negative")),
        ...more,
      ]),
      actionSection,
    ],
    "secondary_info"
  );

/** What grid and battery colour by the direction that flows. */
export const directionalColorsSection = section("custom_colors", "mdi:palette", [
  ...columns([
    plain(dropdown("color_icon", ["no_color", "color_dynamically", "production", "consumption"])),
    plain(dropdown("color_circle", ["color_dynamically", "consumption", "production"])),
    { ...colorValue, default: true },
  ]),
  {
    type: "grid",
    name: "color",
    column_min_width: "200px",
    schema: [colorPicker("consumption"), colorPicker("production"), colorPicker("idle")],
  },
]);
