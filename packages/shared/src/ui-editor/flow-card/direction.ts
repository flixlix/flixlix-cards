import { getEntityStateWatts } from "@flixlix-cards/shared/states/utils/get-entity-state-watts";
import { type ComboEntity, type FlowCardPlusConfig } from "@flixlix-cards/shared/types";
import { adjustZeroTolerance } from "../../card-state/tolerance";
import localize from "@flixlix-cards/shared/i18n";
import { type HomeAssistant } from "custom-card-helpers";
import { css, html } from "lit";
import { nodeConfig, type NodeRef, setNode } from "./nodes";

const DIRECTIONS = ["consumption", "production"] as const;
type Direction = (typeof DIRECTIONS)[number];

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

type DirectionQuestion = {
  /** The `editor.*` translation key of what each direction means for this node. */
  labels: Record<Direction, string>;
  now: Direction;
  onTurnAround: () => void;
};

export const directionQuestionHtml = ({ labels, now, onTurnAround }: DirectionQuestion) =>
  html`<fieldset class="direction">
    <legend>${localize("editor.direction_now")}</legend>
    <div class="direction-choices">
      ${DIRECTIONS.map(
        (direction) =>
          html`<button
            type="button"
            class=${direction}
            aria-pressed=${direction === now ? "true" : "false"}
            @click=${() => direction !== now && onTurnAround()}
          >
            ${localize(`editor.${labels[direction]}`)}
          </button>`
      )}
    </div>
    <span class="hint">${localize("editor.help.direction_now")}</span>
  </fieldset>`;

export const directionStyles = css`
  .direction {
    min-width: 0;
    margin: 0;
    padding: 0;
    border: none;
  }

  .direction-choices {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 8px 0;
  }

  .direction-choices button {
    padding: 8px 16px;
    border: 1px solid var(--divider-color, #e0e0e0);
    border-radius: 99px;
    background: none;
    color: var(--primary-text-color);
    font: inherit;
    cursor: pointer;
  }

  .direction-choices button[aria-pressed="true"] {
    border-color: var(--primary-color);
    background: var(--primary-color);
    color: var(--text-primary-color);
  }
`;
