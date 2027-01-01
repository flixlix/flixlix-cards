import localize from "@flixlix-cards/shared/i18n";
import { type FlowCardPlusConfig, FLOW_RATE_MODELS, TOPOLOGIES } from "@flixlix-cards/shared/types";
import { type UnitFamily } from "@flixlix-cards/shared/utils/energy-dashboard-entities";
import { defaultValues } from "@flixlix-cards/shared/utils/get-default-config";
import {
  columns,
  dropdown,
  type FormField,
  type FormGroup,
  type FormSchema,
  numberBox,
  plain,
  section,
  textBox,
  toggle,
} from "../form-schema";
import { displayZeroLinesSchema } from "./display-zero-lines";

const UNITS = {
  power: { base: "W", kilo: "kW", mega: "MW" },
  energy: { base: "Wh", kilo: "kWh", mega: "MWh" },
};

const layoutSection = (displayZeroLinesMode: string): FormGroup =>
  section("layout", "mdi:vector-polyline", [
    plain(
      dropdown(
        "topology",
        TOPOLOGIES.map((topology) => ({
          value: topology,
          label: localize(`editor.topology_${topology}`),
        })),
        { help: "topology", default: "standard" }
      )
    ),
    displayZeroLinesSchema(displayZeroLinesMode),
    ...columns([
      plain(toggle("clickable_entities", { default: true })),
      plain(toggle("no_labels")),
      plain(toggle("sort_individual_devices", { default: true })),
      plain(toggle("allow_layout_break", { help: "allow_layout_break" })),
    ]),
  ]);

const decimals = (name: string, unit: string, byDefault?: number): FormField =>
  numberBox(
    name,
    { max: 5, step: 1 },
    { translation_key: "decimals", label_suffix: `(${unit})`, default: byDefault }
  );

const numberFormat = (family: UnitFamily): FormGroup => {
  const { base, kilo, mega } = UNITS[family];
  return section(
    "number_format",
    "mdi:decimal",
    columns([
      decimals("base_decimals", base, defaultValues.baseDecimals),
      decimals("kilo_decimals", kilo, defaultValues.kiloDecimals),
      decimals("mega_decimals", mega),
      numberBox(
        "kilo_threshold",
        { max: 1000000, step: 1, unit: base },
        {
          translation_key: "label.threshold",
          label_suffix: `(${base} → ${kilo})`,
          default: defaultValues.kiloThreshold,
        }
      ),
      numberBox(
        "mega_threshold",
        { max: 10000000, step: 1, unit: base },
        {
          translation_key: "label.threshold",
          label_suffix: `(${kilo} → ${mega})`,
          default: defaultValues.megaThreshold,
        }
      ),
      toggle("keep_trailing_zeros"),
    ])
  );
};

const powerFlowRateFields = (): FormSchema => [
  plain(
    dropdown(
      "flow_rate_model",
      FLOW_RATE_MODELS.map((model) => ({
        value: model,
        label: localize(`editor.flow_rate_model_${model}`),
      })),
      { default: "duration" }
    )
  ),
  plain(
    numberBox(
      "max_expected_power",
      { max: 1000000, step: 0.01, unit: "W" },
      { default: defaultValues.maxExpectedPower }
    )
  ),
  plain(
    numberBox(
      "min_expected_power",
      { max: 1000000, step: 0.01, unit: "W" },
      { default: defaultValues.minExpectedPower }
    )
  ),
];

const movingDotsSection = (family: UnitFamily): FormGroup =>
  section(
    "moving_dots",
    "mdi:dots-horizontal",
    columns([
      ...(family === "power" ? powerFlowRateFields() : []),
      plain(
        numberBox(
          "min_flow_rate",
          { max: 1000000, step: 0.01, unit: "s" },
          { default: defaultValues.minFlowRate }
        )
      ),
      plain(
        numberBox(
          "max_flow_rate",
          { max: 1000000, step: 0.01, unit: "s" },
          { default: defaultValues.maxFlowRate }
        )
      ),
      plain(toggle("disable_dots")),
    ])
  );

const dateSelectionSection = (): FormGroup =>
  section("date_selection", "mdi:calendar", [
    plain(toggle("energy_date_selection", { default: true })),
    textBox("collection_key", { help: "collection_key" }),
  ]);

/** The options of the card as a whole. */
export const cardSchema = (family: UnitFamily, config: FlowCardPlusConfig): FormSchema => [
  textBox("title"),
  layoutSection(config.display_zero_lines?.mode ?? defaultValues.displayZeroLines.mode),
  numberFormat(family),
  movingDotsSection(family),
  ...(family === "energy" ? [dateSelectionSection()] : []),
];
