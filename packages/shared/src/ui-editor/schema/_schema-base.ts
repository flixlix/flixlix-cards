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

/** How a node writes its number and what it does at zero; its own unit keeps the value unscaled. */
export const readingSection = (
  maxDecimals: number | undefined,
  more: readonly FormField[] = []
): FormGroup =>
  section(
    "reading",
    "mdi:decimal",
    columns([
      ...more,
      ...(maxDecimals === undefined
        ? []
        : [unitOfMeasurement, numberBox("decimals", { max: maxDecimals, step: 1 })]),
      unitWhiteSpace,
    ])
  );

export const actionSection = section("interaction", "mdi:gesture-tap", actionSchema);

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

/** The `editor.*` translation keys of what the two directions mean for a node. */
type DirectionLabels = { consumption: string; production: string };

const followed = ({ consumption, production }: DirectionLabels) => [
  { value: "consumption", label: localize(`editor.${consumption}`) },
  { value: "production", label: localize(`editor.${production}`) },
];

/** A dropdown for what a part of the node takes its color from. */
export const colorFollows = (name: string, labels: DirectionLabels): FormField =>
  dropdown(name, ["no_color", "color_dynamically", ...followed(labels)], { default: "no_color" });

/**
 * What grid and battery color by the direction that flows. `colors` names the two colors, `follow`
 * the two answers of the dropdowns: for a battery the card takes them the other way round.
 */
export const directionalColorsSection = ({
  colors,
  follow,
}: {
  colors: DirectionLabels;
  follow: DirectionLabels;
}): FormGroup =>
  section("colors", "mdi:palette", [
    {
      type: "grid",
      name: "color",
      schema: [
        colorPicker("consumption", { translation_key: colors.consumption }),
        colorPicker("production", { translation_key: colors.production }),
        colorPicker("idle"),
      ],
    },
    ...columns([
      plain(colorFollows("color_icon", follow)),
      plain(
        dropdown("color_circle", ["color_dynamically", ...followed(follow)], {
          default: "consumption",
        })
      ),
      { ...colorValue, default: true },
    ]),
  ]);
