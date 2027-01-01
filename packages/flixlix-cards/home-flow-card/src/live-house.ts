import {
  computeCardState,
  type ConditionContext,
  powerReadings,
  wattsReader,
} from "@flixlix-cards/shared/card-state";
import { type TemplateResults } from "@flixlix-cards/shared/types";
import { type HomeAssistant } from "custom-card-helpers";
import { carScene, carStatus } from "./car-node";
import { drawHouse } from "./draw-house";
import { type FlowConfig } from "./types";

export type LiveHouseInput = {
  config: FlowConfig;
  hass: HomeAssistant;
  templates: TemplateResults;
  width: number;
  pageHidden: boolean;
  conditionContext: ConditionContext;
};

export const liveHouse = ({
  config,
  hass,
  templates,
  width,
  pageHidden,
  conditionContext,
}: LiveHouseInput) => {
  const read = wattsReader(hass);
  const cardState = computeCardState({
    config,
    hass,
    readings: powerReadings(hass, config),
    templates,
    conditionContext,
    width,
    pageHidden,
  });
  if (cardState.status !== "ready") {
    return undefined;
  }
  const status = config.car
    ? carStatus(hass, config.car, read, "power", conditionContext)
    : "hidden";
  return drawHouse(config, cardState, hass, carScene(hass, config.car, status, read), read);
};
