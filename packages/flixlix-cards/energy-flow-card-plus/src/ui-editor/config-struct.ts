import { FLOW_RATE_MODELS, TOPOLOGIES } from "@flixlix-cards/shared/types";
import {
  any,
  array,
  assign,
  boolean,
  enums,
  integer,
  number,
  object,
  optional,
  string,
} from "superstruct";

const baseLovelaceCardConfig = object({
  type: string(),
  view_layout: any(),
  layout_options: any(),
  grid_options: any(),
  visibility: any(),
  disabled: optional(boolean()),
});

export const cardConfigStruct = assign(
  baseLovelaceCardConfig,
  object({
    title: optional(string()),
    theme: optional(string()),
    // Legacy: no longer in the editor, which offers to convert them to `buttons`.
    dashboard_link: optional(string()),
    dashboard_link_label: optional(string()),
    second_dashboard_link: optional(string()),
    second_dashboard_link_label: optional(string()),
    buttons: optional(
      array(
        object({
          name: optional(string()),
          icon: optional(string()),
          entity: optional(string()),
          tap_action: optional(any()),
          hold_action: optional(any()),
          double_tap_action: optional(any()),
        })
      )
    ),
    inverted_entities: optional(any()),
    base_decimals: optional(integer()),
    kilo_decimals: optional(integer()),
    mega_decimals: optional(integer()),
    mega_threshold: optional(number()),
    min_flow_rate: optional(number()),
    max_flow_rate: optional(number()),
    min_expected_power: optional(number()),
    max_expected_power: optional(number()),
    kilo_threshold: optional(number()),
    clickable_entities: optional(boolean()),
    transparency_zero_lines: optional(number()),
    greyout_zero_lines: optional(boolean()),
    display_zero_lines: optional(any()),
    flow_rate_model: optional(enums([...FLOW_RATE_MODELS])),
    use_new_flow_rate_model: optional(boolean()),
    full_size: optional(boolean()),
    style_ha_card: optional(any()),
    style_card_content: optional(any()),
    disable_dots: optional(boolean()),
    no_labels: optional(boolean()),
    keep_trailing_zeros: optional(boolean()),
    energy_date_selection: optional(boolean()),
    collection_key: optional(string()),
    entities: object({
      battery: optional(any()),
      grid: optional(any()),
      solar: optional(any()),
      home: optional(any()),
      fossil_fuel_percentage: optional(any()),
      individual: optional(any()),
      auxiliary: optional(any()),
      individual1: optional(any()),
      individual2: optional(any()),
    }),
    sort_individual_devices: optional(boolean()),
    allow_layout_break: optional(boolean()),
    topology: optional(enums([...TOPOLOGIES])),

    /* LEGACY - JUST TO AVOID ERRORS */
    wh_threshold: optional(number()),
    wh_kwh_threshold: optional(number()),
    wh_decimals: optional(number()),
    kwh_decimals: optional(number()),
    mwh_decimals: optional(number()),
  })
);
