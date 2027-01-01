import {
  type CardMainContext,
  type FlowCardPlusConfig,
  type SolarString,
} from "@flixlix-cards/shared/types";
import { html, nothing, svg } from "lit";
import { flowDot } from "./flow-dot";

/** From under each value down into the middle, above the solar node. */
const LINES = ["M25,0 v8 C25,30 70,18 70,40", "M115,0 v8 C115,30 70,18 70,40"];

const stringValue = (main: CardMainContext, config: FlowCardPlusConfig, system: SolarString) => {
  const disableEntityClick = !config.clickable_entities;
  return html`<div
    class="solar-string ${disableEntityClick ? "pointer-events-none" : ""}"
    tabindex=${disableEntityClick ? nothing : 0}
    role=${disableEntityClick ? nothing : "button"}
    @click=${(e: MouseEvent) => {
      main.onEntityClick(e, undefined, system.entity);
    }}
    @keydown=${(e: { key: string; stopPropagation: () => void; target: HTMLElement }) => {
      if (e.key === "Enter") {
        main.openDetails(e, undefined, system.entity);
      }
    }}
  >
    <span class="label">${system.name}</span>
    <span class="solar-string-value">${system.display}</span>
  </div>`;
};

/** The two PV systems and their lines into the solar node, in a slot as wide as a node. */
export const solarStringsElement = (
  main: CardMainContext,
  config: FlowCardPlusConfig,
  strings: SolarString[],
  animate: boolean
) =>
  html`<div class="solar-strings">
    <div class="solar-string-values">
      ${strings.map((system) => stringValue(main, config, system))}
    </div>
    <div class="solar-string-lines">
      <svg width="140" height="40" aria-hidden="true">
        ${strings.map((system, index) =>
          system.visible
            ? svg`<path id="solar-string-${index + 1}" class="solar ${system.lineClass}" d=${LINES[index]} />`
            : nothing
        )}
      </svg>
      ${strings.map((system, index) =>
        animate && system.visible && system.flowing
          ? flowDot({
              path: `solar-string-${index + 1}`,
              className: "solar",
              durationSeconds: system.durationSeconds,
              radius: 1.75,
            })
          : nothing
      )}
    </div>
  </div>`;
