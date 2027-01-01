import localize from "@flixlix-cards/shared/i18n";
import { type FlowCardPlusConfig } from "@flixlix-cards/shared/types";
import {
  computeFieldIcon,
  computeFieldName,
} from "@flixlix-cards/shared/utils/compute-field-attributes";
import { type UnitFamily } from "@flixlix-cards/shared/utils/energy-dashboard-entities";
import { nonEmpty } from "@flixlix-cards/shared/utils/utils";
import { mdiChevronDown, mdiChevronUp, mdiDrag } from "@mdi/js";
import { type HomeAssistant } from "custom-card-helpers";
import { css, html, nothing } from "lit";
import { entityIds, reading } from "../utils/sensors";
import { directionNow } from "./direction";
import { FLOW_LABELS } from "./node-form";
import { NODE_EDITORS, nodeConfig, nodeId, type NodeKind, type NodeRef } from "./nodes";

const entityName = (hass: HomeAssistant, id: string): string =>
  nonEmpty(hass.states[id]?.attributes.friendly_name) ?? id;

/** What a node is called before the config names it; the card calls non-fossil "Low-carbon". */
export const kindLabel = (hass: HomeAssistant, kind: NodeKind): string =>
  (kind === "fossil_fuel_percentage"
    ? nonEmpty(hass.localize("ui.panel.lovelace.cards.energy.energy_distribution.low_carbon"))
    : undefined) ?? localize(`editor.${kind}`);

export const nodeTitle = (
  hass: HomeAssistant,
  config: FlowCardPlusConfig,
  ref: NodeRef
): string => {
  const node = nodeConfig(config, ref);
  const [first] = entityIds(node?.entity);
  const fallback =
    ref.kind === "individual" && first !== undefined
      ? entityName(hass, first)
      : kindLabel(hass, ref.kind);
  return computeFieldName(hass, node, fallback);
};

/** The first sensor of a node that Home Assistant doesn't have, such as a renamed one. */
const missingSensor = (
  hass: HomeAssistant,
  config: FlowCardPlusConfig,
  ref: NodeRef
): string | undefined =>
  entityIds(nodeConfig(config, ref)?.entity).find((id) => hass.states[id] === undefined);

/** The sensors a node reads, by name or, where the title already is that name, by id; the home's own sensor counts only when it overrides. */
const sourceText = (hass: HomeAssistant, config: FlowCardPlusConfig, ref: NodeRef): string => {
  const ids = entityIds(nodeConfig(config, ref)?.entity);
  if (ref.kind === "home" && (ids.length === 0 || !config.entities.home?.override_state)) {
    return localize("editor.calculated");
  }
  if (ids.length === 0) {
    return localize("editor.needs_sensor");
  }
  const names = ids.map((id) => entityName(hass, id)).join(" / ");
  return names === nodeTitle(hass, config, ref) ? ids.join(" / ") : names;
};

/** Only a power sensor's state is what the card shows; a meter's is its lifetime total. */
const readingText = (
  hass: HomeAssistant,
  config: FlowCardPlusConfig,
  ref: NodeRef,
  family: UnitFamily
): string =>
  family === "energy" || (ref.kind === "home" && !config.entities.home?.override_state)
    ? ""
    : entityIds(nodeConfig(config, ref)?.entity)
        .flatMap((id) => reading(hass, id) ?? [])
        .join(" / ");

/** Which way the card takes a grid or battery sensor to flow, which its sign alone leaves open. */
const directionText = (
  hass: HomeAssistant,
  config: FlowCardPlusConfig,
  { kind }: NodeRef,
  family: UnitFamily
): string => {
  const now =
    family === "power" && (kind === "grid" || kind === "battery")
      ? directionNow(hass, config.entities[kind])
      : undefined;
  return now && (kind === "grid" || kind === "battery")
    ? localize(`editor.${FLOW_LABELS[kind][now]}`)
    : "";
};

export const nodeIcon = (hass: HomeAssistant, config: FlowCardPlusConfig, ref: NodeRef): string =>
  computeFieldIcon(hass, nodeConfig(config, ref), NODE_EDITORS[ref.kind].icon);

type NodeRow = {
  hass: HomeAssistant;
  config: FlowCardPlusConfig;
  family: UnitFamily;
  ref: NodeRef;
  open: boolean;
  onToggle: () => void;
  /** The node's form, drawn while the row is open. */
  form: () => unknown;
};

/** A node as a row that opens in place. */
export const nodeRowHtml = ({ hass, config, family, ref, open, onToggle, form }: NodeRow) => {
  const { color } = NODE_EDITORS[ref.kind];
  const missing = missingSensor(hass, config, ref);
  return html`<div class="node ${ref.kind} ${open ? "open" : ""}" data-place=${nodeId(ref)}>
    <div class="node-head">
      ${
        ref.kind === "individual"
          ? html`<div class="handle"><ha-svg-icon .path=${mdiDrag}></ha-svg-icon></div>`
          : nothing
      }
      <button
        type="button"
        class="node-toggle"
        aria-expanded=${open ? "true" : "false"}
        @click=${onToggle}
      >
        <ha-icon .icon=${nodeIcon(hass, config, ref)} style="color: ${color}"></ha-icon>
        <span class="node-text">
          <span class="node-name">${nodeTitle(hass, config, ref)}</span>
          ${
            missing === undefined
              ? html`<span class="node-source">${sourceText(hass, config, ref)}</span>`
              : html`<span class="node-source missing">
                  ${hass.localize("ui.card.common.entity_not_found")}: ${missing}
                </span>`
          }
        </span>
        <span class="node-now">
          <span class="node-reading">${readingText(hass, config, ref, family)}</span>
          <span class="node-direction">${directionText(hass, config, ref, family)}</span>
        </span>
        <ha-svg-icon .path=${open ? mdiChevronUp : mdiChevronDown}></ha-svg-icon>
      </button>
    </div>
    ${open ? html`<div class="node-form">${form()}</div>` : nothing}
  </div>`;
};

export const nodeRowStyles = css`
  .nodes {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .node {
    border: 1px solid var(--divider-color, #e0e0e0);
    border-radius: var(--ha-card-border-radius, 12px);
  }

  .node-head {
    display: flex;
    align-items: center;
    border-radius: calc(var(--ha-card-border-radius, 12px) - 1px);
  }

  .node-head:hover {
    background: var(--input-fill-color, rgba(127, 127, 127, 0.12));
  }

  .node.open .node-head {
    border-end-start-radius: 0;
    border-end-end-radius: 0;
  }

  .handle {
    padding-inline-start: 12px;
    color: var(--secondary-text-color);
    cursor: move;
  }

  .handle > * {
    pointer-events: none;
  }

  .node-toggle {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 12px;
    min-width: 0;
    min-height: 56px;
    padding: 8px 12px;
    border: none;
    border-radius: inherit;
    background: none;
    color: var(--primary-text-color);
    font: inherit;
    text-align: start;
    cursor: pointer;
  }

  .node-text {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }

  .node-name {
    font-weight: 500;
  }

  .node-name,
  .node-source {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .node-source {
    color: var(--secondary-text-color);
    font-size: 12px;
  }

  .node-source.missing {
    color: var(--error-color, #db4437);
  }

  .node-now {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    white-space: nowrap;
  }

  .node-direction {
    color: var(--secondary-text-color);
    font-size: 12px;
  }

  .node-toggle:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
  }

  .node-form {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 8px 12px;
  }
`;
