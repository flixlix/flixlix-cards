import {
  type EnergyPreferences,
  type EnergySource,
} from "@flixlix-cards/shared/utils/energy-dashboard-entities";
import { nonEmpty, sortedCopy } from "@flixlix-cards/shared/utils/utils";
import { type GaugeType, type Severity } from "./types";

export type EnergyMeters = {
  gridImport: string[];
  gridExport: string[];
  solar: string[];
  batteryDischarge: string[];
  batteryCharge: string[];
};

const SEVERITY_COLORS = {
  green: "var(--success-color)",
  yellow: "var(--warning-color)",
  red: "var(--error-color)",
  normal: "var(--info-color)",
} as const;

export const DEFAULT_SEVERITY = { green: 70, yellow: 30, red: 0 } as const satisfies Severity;

const configured = (ids: (string | null | undefined)[]): string[] =>
  ids.flatMap((id) => nonEmpty(id) ?? []);

const metersOut = (sources: EnergySource[]) =>
  configured(
    sources.flatMap((source) => [
      source.stat_energy_from,
      ...(source.flow_from ?? []).map((flow) => flow.stat_energy_from),
    ])
  );

const metersIn = (sources: EnergySource[]) =>
  configured(
    sources.flatMap((source) => [
      source.stat_energy_to,
      ...(source.flow_to ?? []).map((flow) => flow.stat_energy_to),
    ])
  );

export const energyMeters = ({ energy_sources }: EnergyPreferences): EnergyMeters | null => {
  const ofType = (type: string) => energy_sources.filter((source) => source.type === type);
  const grid = ofType("grid");
  const solar = ofType("solar");
  const battery = ofType("battery");
  if (grid.length === 0 || (solar.length === 0 && battery.length === 0)) {
    return null;
  }
  return {
    gridImport: metersOut(grid),
    gridExport: metersIn(grid),
    solar: metersOut(solar),
    batteryDischarge: metersOut(battery),
    batteryCharge: metersIn(battery),
  };
};

const percentage = (part: number, total: number) =>
  total > 0 ? (Math.min(Math.max(part, 0), total) / total) * 100 : 0;

export const gaugeValue = (
  type: GaugeType,
  meters: EnergyMeters,
  growth: Record<string, number>
): number => {
  const total = (ids: string[]) => ids.reduce((sum, id) => sum + (growth[id] ?? 0), 0);
  const solar = total(meters.solar);
  const gridExport = total(meters.gridExport);
  if (type === "self_consumption") {
    return percentage(solar - gridExport, solar);
  }
  const gridImport = total(meters.gridImport);
  const home =
    gridImport + solar + total(meters.batteryDischarge) - gridExport - total(meters.batteryCharge);
  return percentage(home - gridImport, home);
};

export type GaugeLevel = { level: number; stroke: string };

export const severityLevels = (severity: Severity): GaugeLevel[] => {
  const levels = (["normal", "red", "yellow", "green"] as const).flatMap((color) => {
    const level = severity[color];
    return typeof level === "number" ? [{ level, stroke: SEVERITY_COLORS[color] }] : [];
  });
  return sortedCopy(levels, (a, b) => a.level - b.level);
};

export const severityColor = (value: number, severity: Severity): string =>
  sortedCopy(severityLevels(severity), (a, b) => b.level - a.level).find(
    ({ level }) => value >= level
  )?.stroke ?? SEVERITY_COLORS.normal;
