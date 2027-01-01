import { type UnitFamily } from "./energy-dashboard-entities";
import { entitiesAround } from "./entities-by-name";
import { type EntitySuggestion } from "./register-custom-card";

/** Suggests a flow card for a grid, solar, battery or whole-home sensor of its unit family. */
export const suggestFlowCard =
  (type: string, family: UnitFamily): EntitySuggestion =>
  (hass, entityId) => {
    const entities = entitiesAround(hass, family, entityId);
    return entities && { config: { type: `custom:${type}`, entities } };
  };
