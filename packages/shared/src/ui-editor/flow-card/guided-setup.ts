import localize from "@flixlix-cards/shared/i18n";
import { type HomeAssistant } from "custom-card-helpers";
import { css, html, type TemplateResult } from "lit";
import { kindLabel } from "./node-row";
import { type MainNode, NODE_EDITORS } from "./nodes";

/** The questions a card without sensors starts with, before its editor opens. */

const SOURCES = ["grid", "solar", "battery", "fossil_fuel_percentage"] as const;
export type Source = (typeof SOURCES)[number];

export type SetupStep = "sources" | Source | "devices" | "look";
export type GuidedSetup = { step: SetupStep; sources: readonly Source[] };

export const startSetup = (): GuidedSetup => ({ step: "sources", sources: [] });

const stepsOf = ({ sources }: GuidedSetup): SetupStep[] => [
  "sources",
  ...SOURCES.filter((source) => sources.includes(source)),
  "devices",
  "look",
];

export const isSource = (step: SetupStep): step is Source =>
  SOURCES.some((source) => source === step);

/** The card draws nothing without one of these. */
const hasFlowSource = ({ sources }: GuidedSetup) =>
  sources.some((source) => source !== "fossil_fuel_percentage");

type SetupView = {
  hass: HomeAssistant;
  setup: GuidedSetup;
  /** The current step's fields; the first step draws its own. */
  fields: unknown;
  /** Called with the setup to go on with, or without one once it is done. */
  onSetup: (setup: GuidedSetup | undefined) => void;
  onSourceRemoved: (source: MainNode) => void;
};

const sourcesHtml = ({ hass, setup, onSetup, onSourceRemoved }: SetupView) => {
  const { sources } = setup;
  const choose = (source: Source) => {
    const chosen = sources.includes(source);
    if (chosen) {
      onSourceRemoved(source);
    }
    onSetup({
      ...setup,
      sources: chosen ? sources.filter((other) => other !== source) : [...sources, source],
    });
  };
  return html`<div class="sources">
    ${SOURCES.map(
      (source) =>
        html`<button
          type="button"
          class="source ${source}"
          aria-pressed=${sources.includes(source) ? "true" : "false"}
          @click=${() => choose(source)}
        >
          <ha-icon
            .icon=${NODE_EDITORS[source].icon}
            style="color: ${NODE_EDITORS[source].color}"
          ></ha-icon>
          <b>${kindLabel(hass, source)}</b>
          <span>${localize(`editor.setup.about_${source}`)}</span>
        </button>`
    )}
  </div>`;
};

export const guidedSetupHtml = (view: SetupView): TemplateResult => {
  const { setup, fields, onSetup } = view;
  const steps = stepsOf(setup);
  const at = steps.indexOf(setup.step);
  const goTo = (step: SetupStep | undefined) => onSetup(step ? { ...setup, step } : undefined);
  const first = setup.step === "sources";
  return html`
    <div class="setup">
      <div class="progress" aria-hidden="true">
        ${steps.map((_, index) => html`<i class=${index <= at ? "done" : ""}></i>`)}
      </div>
      <h3>${localize(`editor.setup.${setup.step}`)}</h3>
      ${first ? sourcesHtml(view) : fields}
      <div class="setup-buttons">
        ${
          first
            ? html`<ha-button class="skip" appearance="plain" @click=${() => goTo(undefined)}>
                ${localize("editor.setup.skip")}
              </ha-button>`
            : html`<ha-button class="back" appearance="plain" @click=${() => goTo(steps[at - 1])}>
                ${localize("editor.setup.back")}
              </ha-button>`
        }
        <ha-button
          class="next"
          ?disabled=${first && !hasFlowSource(setup)}
          @click=${() => goTo(steps[at + 1])}
        >
          ${localize(at === steps.length - 1 ? "editor.setup.finish" : "editor.setup.next")}
        </ha-button>
      </div>
    </div>
  `;
};

export const guidedSetupStyles = css`
  .setup {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .setup h3 {
    margin: 0;
  }

  .progress {
    display: flex;
    gap: 4px;
  }

  .progress i {
    flex: 1;
    height: 4px;
    border-radius: 2px;
    background: var(--divider-color, #e0e0e0);
  }

  .progress i.done {
    background: var(--primary-color);
  }

  .sources {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 8px;
  }

  .source {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 12px;
    border: 1px solid var(--divider-color, #e0e0e0);
    border-radius: var(--ha-card-border-radius, 12px);
    background: none;
    color: var(--primary-text-color);
    font: inherit;
    text-align: start;
    cursor: pointer;
  }

  .source[aria-pressed="true"] {
    border-color: var(--primary-color);
    box-shadow: inset 0 0 0 1px var(--primary-color);
  }

  .source span {
    color: var(--secondary-text-color);
    font-size: 12px;
  }

  .setup-buttons {
    display: flex;
    justify-content: space-between;
  }
`;
