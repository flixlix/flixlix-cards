import { type ConfigEntities } from "../types";
import { type UnitFamily } from "./energy-dashboard-entities";
import { entitiesAround } from "./entities-by-name";
import { type EntitySuggestion } from "./register-custom-card";

/**
 * Home Assistant's suggestion preview takes `entities` for a list and calls `slice` on it unless
 * its `length` is small, so an object crashes the preview and nothing shows. Not enumerable, so
 * the length stays out of the saved config.
 */
const withPreviewLength = (entities: ConfigEntities): ConfigEntities =>
  Object.defineProperty({ ...entities }, "length", { value: 0 });

/** Suggests a flow card for a grid, solar, battery or whole-home sensor of its unit family. */
export const suggestFlowCard =
  (
    type: string,
    family: UnitFamily
  ): EntitySuggestion<{ type: string; entities: ConfigEntities }> =>
  (hass, entityId) => {
    const entities = entitiesAround(hass, family, entityId);
    return (
      entities && { config: { type: `custom:${type}`, entities: withPreviewLength(entities) } }
    );
  };
