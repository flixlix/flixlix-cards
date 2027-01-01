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
import { NODE_EDITORS, nodeConfig, type NodeKind, type NodeRef } from "./nodes";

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
  const { icon, color } = NODE_EDITORS[ref.kind];
  return html`<div class="node ${ref.kind}">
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
        <ha-icon
          .icon=${computeFieldIcon(hass, nodeConfig(config, ref), icon)}
          style="color: ${color}"
        ></ha-icon>
        <span class="node-text">
          <span class="node-name">${nodeTitle(hass, config, ref)}</span>
          <span class="node-source">${sourceText(hass, config, ref)}</span>
        </span>
        <span class="node-reading">${readingText(hass, config, ref, family)}</span>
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

  .node-reading {
    white-space: nowrap;
  }

  .node-form {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 8px 12px 16px;
  }
`;
