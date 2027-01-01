import { getEntityStateWatts } from "@flixlix-cards/shared/states/utils/get-entity-state-watts";
import { type ComboEntity, type FlowCardPlusConfig } from "@flixlix-cards/shared/types";
import { adjustZeroTolerance } from "../../card-state/tolerance";
import { type HomeAssistant } from "custom-card-helpers";
import { nodeConfig, type NodeRef, setNode } from "./nodes";

export type Direction = "consumption" | "production";

type TwoWayNode = {
  entity?: string | Partial<ComboEntity>;
  invert_state?: boolean;
  display_zero_tolerance?: number;
};

/**
 * What the card takes a grid or battery with one power sensor to be doing now. Nothing flowing
 * says nothing about the sign, nor do sensors that each count one direction.
 */
export const directionNow = (
  hass: HomeAssistant,
  node: TwoWayNode | undefined
): Direction | undefined => {
  if (typeof node?.entity !== "string" || !hass.states[node.entity]) {
    return undefined;
  }
  const watts = adjustZeroTolerance(
    getEntityStateWatts(hass, node.entity),
    node.display_zero_tolerance
  );
  if (watts === 0) {
    return undefined;
  }
  return watts > 0 === !node.invert_state ? "consumption" : "production";
};

export const turnAround = <T extends FlowCardPlusConfig>(config: T, ref: NodeRef): T => {
  const node: Record<string, unknown> = { ...nodeConfig(config, ref) };
  const { invert_state: inverted, ...rest } = node;
  return setNode(config, ref, inverted ? rest : { ...rest, invert_state: true });
};
