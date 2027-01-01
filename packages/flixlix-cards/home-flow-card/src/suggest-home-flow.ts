import { entitiesAround } from "@flixlix-cards/shared/utils/entities-by-name";
import { type EntitySuggestion } from "@flixlix-cards/shared/utils/register-custom-card";
import { fromEntities } from "./types";

const type = "custom:home-flow-card";

/** Suggests live power for a power sensor and the selected period for an energy sensor. */
export const suggestHomeFlow: EntitySuggestion = (hass, entityId) => {
  const power = entitiesAround(hass, "power", entityId);
  if (power) {
    return { config: { type, ...fromEntities({ entities: power }) } };
  }
  const energy = entitiesAround(hass, "energy", entityId);
  return energy && { config: { type, mode: "energy", ...fromEntities({ entities: energy }) } };
};
