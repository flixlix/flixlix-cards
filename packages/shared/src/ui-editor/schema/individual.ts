import localize from "@flixlix-cards/shared/i18n";
import { INDIVIDUAL_POSITIONS } from "@flixlix-cards/shared/types";
import { actionSchema, getBaseMainConfigSchema, secondaryInfoSchema } from "./_schema-base";

const mainSchema = {
  ...getBaseMainConfigSchema(),
  schema: [
    ...getBaseMainConfigSchema().schema,
    {
      name: "position",
      selector: {
        select: {
          mode: "dropdown",
          options: INDIVIDUAL_POSITIONS.map((position) => ({
            value: position,
            label: localize(`editor.position_${position}`),
          })),
        },
      },
    },
    {
      name: "color_value",
      label: "Color Value",
      selector: { boolean: {} },
      default: true,
    },
    {
      name: "color_icon",
      label: "Color Icon",
      selector: { boolean: {} },
      default: true,
    },
    {
      name: "display_zero",
      label: "Display Zero",
      selector: { boolean: {} },
    },
    {
      name: "display_zero_tolerance",
      label: "Display Zero Tolerance",
      selector: { number: { mode: "box", min: 0, max: 1000000, step: 0.1 } },
    },
    {
      name: "display_zero_state",
      label: "Display Zero State",
      selector: { boolean: {} },
      default: true,
    },
    {
      name: "unit_of_measurement",
      label: "Unit of Measurement",
      selector: { text: {} },
    },
    {
      name: "calculate_flow_rate",
      label: "Calculate Flow Rate",
      selector: { boolean: {} },
    },
    {
      name: "decimals",
      label: "Decimals",
      selector: { number: { mode: "box", min: 0, max: 4, step: 1 } },
    },
    {
      name: "inverted_animation",
      label: "Invert Animation",
      selector: { boolean: {} },
    },
    {
      name: "accept_negative",
      label: "Accept Negative",
      selector: { boolean: {} },
    },
    {
      name: "show_direction",
      label: "Show Direction",
      selector: { boolean: {} },
    },
    {
      name: "unit_white_space",
      label: "Unit White Space",
      default: true,
      selector: { boolean: {} },
    },
    {
      name: "use_metadata",
      label: "Use Metadata",
      selector: { boolean: {} },
    },
  ],
};

export const individualSchema = [
  {
    name: "entity",
    selector: { entity: {} },
  },
  mainSchema,
  {
    name: "",
    type: "grid",
    column_min_width: "200px",
    schema: [
      {
        name: "color",
        label: "Color",
        selector: { color_rgb: {} },
      },
      {
        name: "color_idle",
        label: "Idle Color",
        selector: { color_rgb: {} },
      },
    ],
  },
  {
    title: localize("editor.secondary_info"),
    name: "secondary_info",
    type: "expandable",
    schema: [
      ...secondaryInfoSchema,
      {
        name: "sum_total",
        label: "Sum Total",
        translation_key: "sum_total_individual",
        selector: { boolean: {} },
      },
    ],
  },
  {
    title: localize("editor.action"),
    name: "",
    type: "expandable",
    schema: actionSchema,
  },
] as const;

/**
 * The device's visibility conditions as YAML, should Home Assistant's own conditions editor not
 * be there: it is defined while a dashboard is being edited, but it is not a public API.
 */
export const individualVisibilityAsYaml = {
  title: localize("editor.advanced"),
  name: "",
  type: "expandable",
  schema: [{ name: "visibility", selector: { object: {} } }],
} as const;
