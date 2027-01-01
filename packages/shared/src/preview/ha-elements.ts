import * as mdi from "@mdi/js";
import { css, html, LitElement, nothing, svg } from "lit";
import { property } from "lit/decorators.js";
import { styleMap } from "lit/directives/style-map.js";
import { sortedCopy } from "../utils/utils";
import { haThemeDark, haThemeLight } from "./ha-theme";

// ponytail: the full @mdi/js namespace (~3 MB) is bundled; load this module lazily, as the docs do.
const mdiPaths: Record<string, string> = mdi;

/** `mdi:solar-power` → the `mdiSolarPower` path from @mdi/js. */
const mdiPath = (icon: string | undefined): string | undefined => {
  const [prefix, name] = icon?.split(":") ?? [];
  if (prefix !== "mdi" || !name) {
    return undefined;
  }
  const pascal = name.replace(/(^|-)([a-z0-9])/g, (_, _dash, char: string) => char.toUpperCase());
  return mdiPaths[`mdi${pascal}`];
};

// Styles of the elements below are copied from the Home Assistant frontend (Apache-2.0),
// as served by Home Assistant 2026.11.

class HaCard extends LitElement {
  @property() header?: string;

  @property({ type: Boolean, reflect: true }) raised = false;

  override render() {
    return html`${this.header ? html`<h1 class="card-header">${this.header}</h1>` : nothing}<slot
      ></slot>`;
  }

  static override styles = css`
    :host {
      background: var(--ha-card-background, var(--card-background-color, white));
      backdrop-filter: var(--ha-card-backdrop-filter, none);
      box-shadow: var(--ha-card-box-shadow, none);
      box-sizing: border-box;
      border-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg));
      border-width: var(--ha-card-border-width, 1px);
      border-style: solid;
      border-color: var(--ha-card-border-color, var(--divider-color, #e0e0e0));
      color: var(--primary-text-color);
      transition: all 0.3s ease-out;
      position: relative;
      display: block;
    }
    :host([raised]) {
      border: none;
      box-shadow: var(
        --ha-card-box-shadow,
        0px 2px 1px -1px rgba(0, 0, 0, 0.2),
        0px 1px 1px 0px rgba(0, 0, 0, 0.14),
        0px 1px 3px 0px rgba(0, 0, 0, 0.12)
      );
    }
    .card-header,
    :host ::slotted(.card-header) {
      color: var(--ha-card-header-color, var(--primary-text-color));
      font-family: var(--ha-card-header-font-family, inherit);
      font-size: var(--ha-card-header-font-size, var(--ha-font-size-2xl));
      letter-spacing: -0.012em;
      line-height: var(--ha-line-height-condensed);
      padding: var(--ha-space-5) var(--ha-space-4) var(--ha-space-6);
      display: block;
      margin-block: 0;
      font-weight: var(--ha-font-weight-normal);
    }
    :host ::slotted(.card-content:not(:nth-child(1 of .card-content, .card-header))),
    slot:not(:first-child)::slotted(.card-content) {
      padding-top: 0;
      margin-top: calc(var(--ha-space-2) * -1);
    }
    :host ::slotted(.card-content) {
      padding: var(--ha-space-4);
    }
    :host ::slotted(.card-actions) {
      border-top: 1px solid var(--divider-color, #e8e8e8);
      padding: var(--ha-space-2);
    }
  `;
}

class HaSvgIcon extends LitElement {
  @property() path?: string;

  override render() {
    return html`<svg
      viewBox="0 0 24 24"
      preserveAspectRatio="xMidYMid meet"
      focusable="false"
      role="img"
      aria-hidden="true"
    >
      <g>${this.path ? svg`<path class="primary-path" d=${this.path}></path>` : nothing}</g>
    </svg>`;
  }

  static override styles = css`
    :host {
      display: var(--ha-icon-display, inline-flex);
      align-items: center;
      justify-content: center;
      position: relative;
      vertical-align: middle;
      fill: var(--icon-primary-color, currentcolor);
      width: var(--mdc-icon-size, 24px);
      height: var(--mdc-icon-size, 24px);
    }
    svg {
      width: 100%;
      height: 100%;
      pointer-events: none;
      display: block;
    }
    path.primary-path {
      opacity: var(--icon-primary-opactity, 1);
    }
  `;
}

class HaIcon extends LitElement {
  @property() icon?: string;

  override render() {
    return html`<ha-svg-icon .path=${mdiPath(this.icon)}></ha-svg-icon>`;
  }

  static override styles = css`
    :host {
      fill: currentcolor;
    }
  `;
}

class HaIconButton extends LitElement {
  @property({ type: Boolean }) disabled = false;
  @property() label?: string;

  override render() {
    return html`<button ?disabled=${this.disabled} aria-label=${this.label ?? nothing}>
      <slot></slot>
    </button>`;
  }
}

class HaButton extends LitElement {
  @property() href?: string;

  override render() {
    return html`<a href=${this.href ?? nothing}><slot name="start"></slot><slot></slot></a>`;
  }
}

class HaRipple extends LitElement {
  @property({ type: Boolean, reflect: true }) disabled = false;

  override connectedCallback() {
    super.connectedCallback();
    this.setAttribute("aria-hidden", "true");
  }

  override render() {
    return html`<div class="surface">
      <div class="hover"></div>
      <div class="press"></div>
    </div>`;
  }

  static override styles = css`
    :host {
      pointer-events: none;
      margin: auto;
      display: flex;
    }
    :host([disabled]) {
      display: none;
    }
    @media (forced-colors: active) {
      :host {
        display: none;
      }
    }
    :host,
    .surface {
      border-radius: inherit;
      position: absolute;
      inset: 0;
      overflow: hidden;
    }
    .surface {
      -webkit-tap-highlight-color: transparent;
    }
    .hover,
    .press {
      opacity: 0;
      position: absolute;
    }
    .hover {
      background-color: var(
        --ha-ripple-hover-color,
        var(--ha-ripple-color, var(--secondary-text-color))
      );
      transition:
        opacity 15ms linear,
        background-color 15ms linear;
      inset: 0;
    }
    .press {
      transform-origin: center center;
      background: radial-gradient(
        closest-side,
        var(--ha-ripple-pressed-color, var(--ha-ripple-color, var(--secondary-text-color)))
          max(100% - 70px, 65%),
        transparent 100%
      );
      transition-property: opacity, transform;
      transition-duration: 0.375s, 0.45s;
      transition-timing-function: linear, cubic-bezier(0.2, 0, 0, 1);
      top: 0;
      left: 0;
    }
  `;
}

const GAUGE_RADIUS = 40;
const GAUGE_ARC = "M -40 0 A 40 40 0 0 1 40 0";

type GaugeLevel = { level: number; stroke: string };

class HaGauge extends LitElement {
  @property({ type: Number }) min = 0;
  @property({ type: Number }) max = 100;
  @property({ type: Number }) value = 0;
  @property() valueText?: string;
  @property({ attribute: false }) locale?: unknown;
  @property({ type: Boolean }) needle = false;
  @property({ type: Array }) levels?: GaugeLevel[];
  @property() label = "";

  private _angle(value: number) {
    const share = (value - this.min) / (this.max - this.min);
    return 180 * Math.min(Math.max(share, 0), 1);
  }

  private _level({ level, stroke }: GaugeLevel) {
    const angle = (this._angle(level) * Math.PI) / 180;
    const x = -GAUGE_RADIUS * Math.cos(angle);
    const y = -GAUGE_RADIUS * Math.sin(angle);
    return svg`<path class="level" stroke=${stroke} d="M ${x} ${y} A 40 40 0 0 1 40 0"></path>`;
  }

  private _needle() {
    return svg`<path
      class="needle"
      d="M -34,-3 L -40,-1 A 1,1,0,0,0,-40,1 L -34,3 A 2,2,0,0,0,-34,-3 Z"
      style=${styleMap({ transform: `rotate(${this._angle(this.value)}deg)` })}
    ></path>`;
  }

  private _value() {
    const length = Math.PI * GAUGE_RADIUS;
    return svg`<path
      class="value"
      d=${GAUGE_ARC}
      stroke-dasharray=${length}
      style=${styleMap({ strokeDashoffset: `${length * (1 - this._angle(this.value) / 180)}` })}
    ></path>`;
  }

  override render() {
    const levels = sortedCopy(this.levels ?? [], (a, b) => a.level - b.level);
    const first = levels[0];
    if (first && first.level !== this.min) {
      levels.unshift({ level: this.min, stroke: "var(--info-color)" });
    }
    const unit = this.label === "%" ? "%" : ` ${this.label}`;
    return html`<svg viewBox="-50 -50 100 55" class="gauge">
        <path class="levels-base" d=${GAUGE_ARC}></path>
        ${levels.map((level) => this._level(level))} ${this.needle ? this._needle() : this._value()}
      </svg>
      <svg class="text">
        <text class="value-text" x="0" y="-5" dominant-baseline="middle" text-anchor="middle">
          ${this.valueText ?? this.value}${unit}
        </text>
      </svg>`;
  }

  protected override updated() {
    const box = this.renderRoot.querySelector<SVGTextElement>(".value-text")?.getBBox();
    if (box) {
      this.renderRoot
        .querySelector(".text")
        ?.setAttribute("viewBox", `${box.x} ${box.y} ${box.width} ${box.height}`);
    }
  }

  static override styles = css`
    :host {
      display: block;
      position: relative;
    }
    .levels-base {
      fill: none;
      stroke: var(--primary-background-color);
      stroke-width: 12px;
    }
    .level {
      fill: none;
      stroke-width: 12px;
    }
    .value {
      fill: none;
      stroke-width: 12px;
      stroke: var(--gauge-color);
      transition: stroke-dashoffset 1s;
    }
    .needle {
      fill: var(--primary-text-color);
      stroke: var(--card-background-color);
      color: var(--primary-text-color);
      stroke-width: 1px;
      stroke-linecap: round;
      transform-origin: 0 0;
      transition: all 1s;
    }
    .text {
      max-width: 55%;
      max-height: 40%;
      position: absolute;
      bottom: 10%;
      left: 50%;
      transform: translate(-50%);
    }
    .value-text {
      font-size: var(--ha-font-size-l);
      fill: var(--primary-text-color);
      direction: ltr;
    }
  `;
}

class HaTooltip extends LitElement {
  @property() for?: string;
  @property() placement = "top";

  static override styles = css`
    :host {
      display: none;
    }
  `;
}

const elements: [tag: string, element: CustomElementConstructor][] = [
  ["ha-card", HaCard],
  ["ha-svg-icon", HaSvgIcon],
  ["ha-icon", HaIcon],
  ["ha-icon-button", HaIconButton],
  ["ha-button", HaButton],
  ["ha-ripple", HaRipple],
  ["ha-gauge", HaGauge],
  ["ha-tooltip", HaTooltip],
];

/**
 * The Home Assistant frontend elements the cards render: `ha-card`, the icons and the ripple at
 * rest look as in Home Assistant; buttons are bare stand-ins, the ripple never reacts and the
 * tooltip never opens.
 */
export const defineHaElements = (): void => {
  for (const [tag, element] of elements) {
    if (!customElements.get(tag)) {
      customElements.define(tag, element);
    }
  }
};

/**
 * Inline style for the element a card is mounted in: Home Assistant's default theme and the text
 * styles a dashboard passes down to its cards.
 */
export const haDashboardStyle = (scheme: "light" | "dark" = "light"): string =>
  `${haThemeLight}${scheme === "dark" ? haThemeDark : ""}
  font-family: var(--ha-font-family-body);
  font-size: var(--ha-font-size-m);
  line-height: var(--ha-line-height-normal);
  font-weight: var(--ha-font-weight-normal);
  -webkit-font-smoothing: var(--ha-font-smoothing);
  -moz-osx-font-smoothing: var(--ha-moz-osx-font-smoothing);
  color: var(--primary-text-color);
  background: var(--primary-background-color);`;
