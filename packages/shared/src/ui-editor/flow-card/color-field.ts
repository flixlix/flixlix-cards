import localize from "@flixlix-cards/shared/i18n";
import { convertColorListToHex } from "@flixlix-cards/shared/utils/convert-color";
import { mdiClose } from "@mdi/js";
import { type HomeAssistant } from "custom-card-helpers";
import { css, html, nothing } from "lit";

/**
 * A color, or the card's default while it is unset. Home Assistant's own color field shows an
 * unset color as black and cannot go back to unset.
 */
type ColorField = {
  hass: HomeAssistant;
  label: string;
  color: unknown;
  onChange: (color: number[] | undefined) => void;
};

const NEUTRAL = "#9e9e9e";

const hexOf = (color: unknown): string | undefined => {
  const hex = Array.isArray(color) ? convertColorListToHex(color.map(Number)) : color;
  return typeof hex === "string" && /^#[\da-f]{6}$/i.test(hex) ? hex : undefined;
};

const channels = (hex: string): number[] =>
  [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));

export const colorFieldHtml = ({ hass, label, color, onChange }: ColorField) => {
  const isSet = color !== undefined && color !== "";
  return html`<div class="color-field">
    <label>
      <span class="color-label">${label}</span>
      ${isSet ? nothing : html`<span class="color-default">${localize("editor.default")}</span>`}
      <input
        type="color"
        class=${isSet ? "" : "unset"}
        .value=${hexOf(color) ?? NEUTRAL}
        @change=${(ev: Event) => {
          ev.stopPropagation();
          if (ev.target instanceof HTMLInputElement) {
            onChange(channels(ev.target.value));
          }
        }}
      />
    </label>
    ${
      isSet
        ? html`<ha-icon-button
            class="clear-color"
            .label=${hass.localize("ui.common.clear")}
            .path=${mdiClose}
            @click=${() => onChange(undefined)}
          ></ha-icon-button>`
        : nothing
    }
  </div>`;
};

export const colorFieldStyles = css`
  .color-field,
  .color-field label {
    display: flex;
    align-items: center;
  }

  .color-field label {
    flex: 1;
    gap: 12px;
    min-height: 48px;
    cursor: pointer;
  }

  .color-label {
    flex: 1;
  }

  .color-default {
    color: var(--secondary-text-color);
  }

  .color-field input {
    width: 48px;
    height: 32px;
    padding: 0;
    border: 1px solid var(--divider-color, #e0e0e0);
    border-radius: 8px;
    background: none;
    cursor: pointer;
  }

  .color-field input::-webkit-color-swatch-wrapper {
    padding: 0;
  }

  .color-field input::-webkit-color-swatch {
    border: none;
    border-radius: 7px;
  }

  .color-field input.unset {
    border: 1px dashed var(--secondary-text-color);
  }

  .color-field input.unset::-webkit-color-swatch {
    opacity: 0;
  }

  .clear-color {
    --mdc-icon-button-size: 40px;
    color: var(--secondary-text-color);
  }
`;
