import { solarSchema } from "@flixlix-cards/shared/ui-editor/schema/solar";

const [entity, mainOptions, ...rest] = solarSchema;

/** The shared solar page plus the second PV system, which only the power card draws. */
export const powerSolarSchema = [
  entity,
  mainOptions,
  { name: "solar_second_entity", selector: { entity: {} } },
  { name: "name_solar_first_entity", selector: { text: {} } },
  { name: "name_solar_second_entity", selector: { text: {} } },
  ...rest,
] as const;
