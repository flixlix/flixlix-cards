import localize from "@flixlix-cards/shared/i18n";
import { type FlowCardPlusConfig } from "@flixlix-cards/shared/types";
import { html } from "lit";

/** What a flow card shows while it has no sensor to draw from, as at the start of its setup. */
export const needsSensorCard = ({ title }: FlowCardPlusConfig) =>
  html`<ha-card .header=${title}>
    <div class="needs-sensor">
      <div class="needs-sensor-icons">
        ${["mdi:transmission-tower", "mdi:solar-power", "mdi:battery-high", "mdi:home"].map(
          (icon) => html`<ha-icon .icon=${icon}></ha-icon>`
        )}
      </div>
      ${localize("editor.needs_sensor")}
    </div>
  </ha-card>`;
