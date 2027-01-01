import { type LovelaceCardConfig } from "custom-card-helpers";

export type GaugeType = "autarky" | "self_consumption";

export type SeverityColor = "green" | "yellow" | "red" | "normal";

export type Severity = Partial<Record<SeverityColor, number>>;

export interface EnergyGaugeBundleCardConfig extends LovelaceCardConfig {
  title?: string;
  gauge_type?: GaugeType;
  entity?: string;
  clickable?: boolean;
  min?: number;
  max?: number;
  unit_of_measurement?: string;
  needle?: boolean;
  severity?: Severity;
  decimals?: number;
  name?: string;
  tooltip?: string;
  show?: { name?: boolean; tooltip?: boolean };
  collection_key?: string;
}
