import { type FlowCardPlusConfig } from "@flixlix-cards/shared/types";

/** Older option names with the one that replaced each; the first that is set wins. */
export type RenamedFields = readonly (readonly [legacy: string, current: string])[];

const fieldsOf = (config: FlowCardPlusConfig): Record<string, unknown> => ({ ...config });

export const hasRenamedFields = (config: FlowCardPlusConfig, renamed: RenamedFields): boolean => {
  const fields = fieldsOf(config);
  return renamed.some(([legacy]) => fields[legacy] !== undefined);
};

/** Moves each older option to its current name, unless that is already set. */
export const renameFields = <T extends FlowCardPlusConfig>(
  config: T,
  renamed: RenamedFields
): T => {
  const next = { ...config };
  const fields: Record<string, unknown> = next;
  for (const [legacy, current] of renamed) {
    if (typeof fields[legacy] === "number" && fields[current] === undefined) {
      fields[current] = fields[legacy];
    }
    delete fields[legacy];
  }
  return next;
};

export const hasLegacyDevices = ({ entities }: FlowCardPlusConfig): boolean =>
  entities.individual1 !== undefined || entities.individual2 !== undefined;

/** Appends the legacy slots to `individual`; each holds one device or a list, flatMap takes both. */
export const legacyDevicesToList = <T extends FlowCardPlusConfig>(config: T): T => {
  const { individual1, individual2, individual, ...entities } = config.entities;
  const legacy = [individual1, individual2].flatMap((devices) => devices ?? []);
  return { ...config, entities: { ...entities, individual: [...(individual ?? []), ...legacy] } };
};
