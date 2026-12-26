import { type IndividualSlot } from "@flixlix-cards/shared/card-state";
import {
  type CardMainContext,
  type FlowCardPlusConfig,
  type IndividualObject,
} from "@flixlix-cards/shared/types";
import { html, nothing, type TemplateResult } from "lit";
import { type FlowLine } from "./flows/geometry";
import { flowDot } from "./flow-dot";
import { spacer } from "./spacer";
import { type IndividualKey, individualSecondarySpan } from "./spans/individual-secondary-span";

const stateShown = (node: IndividualObject): boolean =>
  node.field?.display_zero_state !== false || (node.state ?? 0) > (node.displayZeroTolerance ?? 0);

export const isFlowing = (node: IndividualObject): boolean =>
  !!node.state && node.state >= (node.displayZeroTolerance ?? 0);

/** Icons for a dot running towards the device and away from it. */
export type DirectionArrows = { inflow: string; outflow: string };

const directionArrow = (node: IndividualObject, arrows: DirectionArrows) => {
  if (!node.showDirection) {
    return nothing;
  }
  return html`<ha-icon
    class="small"
    .icon=${node.invertAnimation ? arrows.outflow : arrows.inflow}
  ></ha-icon>`;
};

export type DeviceCircleOptions = {
  iconId: string;
  /** Classes of the value span, which pick its colour. */
  valueClass: string;
  /** Class of the secondary info span, which picks its colour. */
  secondaryClass: string;
  arrows: DirectionArrows;
};

/** An individual device's circle: secondary info, icon and value, opening its entity on click. */
export const deviceCircle = (
  main: CardMainContext,
  config: FlowCardPlusConfig,
  node: IndividualObject,
  { iconId, valueClass, secondaryClass, arrows }: DeviceCircleOptions
) => {
  const disableEntityClick = !config.clickable_entities;
  return html`<div
    class="circle ${disableEntityClick ? "pointer-events-none" : ""}"
    tabindex=${disableEntityClick ? nothing : 0}
    role=${disableEntityClick ? nothing : "button"}
    @click=${(e: MouseEvent) => {
      main.onEntityClick(e, node.field, node.entity);
    }}
    @dblclick=${(e: MouseEvent) => {
      main.onEntityDoubleClick(e, node.field, node.entity);
    }}
    @pointerdown=${(e: PointerEvent) => {
      main.onEntityPointerDown(e, node.field, node.entity);
    }}
    @pointerup=${(e: PointerEvent) => {
      main.onEntityPointerUp(e);
    }}
    @pointercancel=${(e: PointerEvent) => {
      main.onEntityPointerUp(e);
    }}
    @keydown=${(e: { key: string; stopPropagation: () => void; target: HTMLElement }) => {
      if (e.key === "Enter") {
        main.openDetails(e, node.field, node.entity, "tap");
      }
    }}
  >
    <ha-ripple .disabled=${disableEntityClick}></ha-ripple>
    ${individualSecondarySpan(main, node, secondaryClass)}
    ${node.icon !== " " ? html` <ha-icon id=${iconId} .icon=${node.icon}></ha-icon>` : nothing}
    ${
      stateShown(node)
        ? html` <span class=${valueClass}>
            ${directionArrow(node, arrows)}${node.displayState}
          </span>`
        : nothing
    }
  </div>`;
};

const INFLOW_UP: DirectionArrows = { inflow: "mdi:arrow-up", outflow: "mdi:arrow-down" };
const INFLOW_DOWN: DirectionArrows = { inflow: "mdi:arrow-down", outflow: "mdi:arrow-up" };

/** Lines into the home run down from the top slots and up from the bottom slots. */
const individualCircle = (
  main: CardMainContext,
  config: FlowCardPlusConfig,
  node: IndividualObject,
  key: IndividualKey
) => {
  const vertical = key.endsWith("top") ? "top" : "bottom";
  return deviceCircle(main, config, node, {
    iconId: `individual-${key}-icon`,
    valueClass: `individual-${vertical} individual-${key}`,
    secondaryClass: key,
    arrows: vertical === "top" ? INFLOW_UP : INFLOW_DOWN,
  });
};

const dotPaths: Record<IndividualKey, string> = {
  "left-top": "individual-top",
  "left-bottom": "individual-bottom",
  "right-top": "individual-top-right-home",
  "right-bottom": "individual-bottom-right-home",
};

/** Lines are drawn from the device to the home, so a dot flowing to the device runs in reverse. */
const individualDot = (
  slot: IndividualSlot,
  key: IndividualKey,
  animate: boolean,
  radius: number
) => {
  if (!animate || !isFlowing(slot.node)) {
    return nothing;
  }
  return flowDot({
    path: dotPaths[key],
    className: `individual-${key.endsWith("top") ? "top" : "bottom"}`,
    hostClass: key.startsWith("right") ? `individual-${key}` : "",
    durationSeconds: slot.flow.durationSeconds,
    radius,
    reverse: !slot.node.invertAnimation,
  });
};

/** Room for the line between the circle and the home; the line itself is in the flow overlay. */
const lineRoom = html`<div class="flow-line-box"></div>`;

type Parts = { label: TemplateResult; circle: TemplateResult; lineShown: boolean };

/** Where label and circle sit for each slot around the home. */
const layouts: Record<IndividualKey, (parts: Parts) => TemplateResult> = {
  "left-top": ({ label, circle, lineShown }) =>
    html`<div class="circle-container individual-top">
      ${label} ${circle} ${lineShown ? lineRoom : nothing}
    </div>`,
  "left-bottom": ({ label, circle }) =>
    html`<div class="circle-container individual-bottom bottom">
      ${lineRoom} ${circle} ${label}
    </div>`,
  "right-top": ({ label, circle }) =>
    html`<div class="circle-container individual-top individual-right individual-right-top">
      ${label} ${circle}
    </div>`,
  "right-bottom": ({ label, circle }) =>
    html`<div class="circle-container individual-bottom individual-right individual-right-bottom">
      ${circle} ${label}
    </div>`,
};

/** The class that colours a slot's line and dot. */
const lineClasses: Record<IndividualKey, string> = {
  "left-top": "individual-top",
  "left-bottom": "individual-bottom",
  "right-top": "individual-right-top",
  "right-bottom": "individual-right-bottom",
};

/**
 * The line from an individual device into the home, drawn in the card's flow overlay. Dots on the
 * left slots keep the radius they had in their own line box.
 */
export const individualFlow = (
  slot: IndividualSlot | undefined,
  key: IndividualKey,
  line: FlowLine | undefined,
  { animate, scale, viewBox }: { animate: boolean; scale: number; viewBox: string }
) => {
  if (!slot?.flow.visible || !line) {
    return nothing;
  }
  const id = dotPaths[key];
  return html`<svg class="flow ${lineClasses[key]}" id="${id}-flow" viewBox=${viewBox}>
      <path
        id=${id}
        class="${slot.flow.lineClass}"
        d=${line.d}
        vector-effect="non-scaling-stroke"
      />
    </svg>
    ${individualDot(slot, key, animate, key.startsWith("left") ? 1.75 : scale)}`;
};

/** An individual device in one of the four slots around the home; its line is in the flow overlay. */
export const individualElement = (
  main: CardMainContext,
  config: FlowCardPlusConfig,
  key: IndividualKey,
  { slot }: { slot: IndividualSlot | undefined }
) => {
  if (!slot) {
    return spacer;
  }
  return layouts[key]({
    label: html`<span class="label">${slot.node.name}</span>`,
    circle: individualCircle(main, config, slot.node, key),
    lineShown: slot.flow.visible,
  });
};
