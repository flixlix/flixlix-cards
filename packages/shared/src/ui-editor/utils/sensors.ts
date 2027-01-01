import { type ComboEntity } from "@flixlix-cards/shared/types";
import { formatNumber } from "@flixlix-cards/shared/utils/format-number";
import { isNumberValue } from "@flixlix-cards/shared/utils/utils";
import { type HomeAssistant } from "custom-card-helpers";

/** The entity ids a node reads: one, or one per direction. */
export const entityIds = (entity: string | Partial<ComboEntity> | undefined): string[] => {
  if (typeof entity === "string") {
    return entity === "" ? [] : [entity];
  }
  return [entity?.consumption, entity?.production].filter(
    (id): id is string => typeof id === "string" && id !== ""
  );
};

/** An entity's state as it reads, localized, with its unit. */
export const reading = (hass: HomeAssistant, entityId: string | undefined): string | undefined => {
  const stateObj = entityId ? hass.states[entityId] : undefined;
  if (!stateObj) {
    return undefined;
  }
  const unit = stateObj.attributes.unit_of_measurement;
  const value = isNumberValue(stateObj.state)
    ? formatNumber(Number(stateObj.state), hass.locale)
    : stateObj.state;
  return typeof unit === "string" ? `${value} ${unit}` : value;
};
