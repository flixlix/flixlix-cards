/** YAML dashboards of `.hass_dev/lovelace.yaml`, one per card. */
export const CARD_DASHBOARDS = {
  "power-flow-card-plus": "power-flow",
  "home-flow-card": "home-flow",
  "energy-flow-card-plus": "energy-flow",
  "energy-breakdown-card": "energy-breakdown",
  "energy-gauge-bundle-card": "energy-gauge",
  "sortable-list-card": "sortable-list",
} as const;

export type CardType = keyof typeof CARD_DASHBOARDS;

/** Storage dashboard created by the bootstrap; the editor tests overwrite its config. */
export const EDITOR_DASHBOARD = "card-editors";

/**
 * Storage dashboard the bootstrap seeds once with a Home Flow Card, for trying its visual
 * editor by hand; no test touches it.
 */
export const HOUSE_EDITOR_DASHBOARD = "home-flow-editor";

/**
 * Storage dashboard the bootstrap seeds once with Energy Period Selector Plus configs (billing
 * cycles, quarters, rolling windows), for trying its visual editor by hand; no test touches it.
 */
export const PERIOD_EDITOR_DASHBOARD = "period-selector-editor";
