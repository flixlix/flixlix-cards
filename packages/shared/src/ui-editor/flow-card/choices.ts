import { css, html } from "lit";

type Choice<T extends string> = { value: T; label: string };

type Choices<T extends string> = {
  /** Names the group for screen readers. */
  label: string;
  /** Shown before the choices, where the label would say something new. */
  legend?: string;
  choices: readonly Choice<T>[];
  chosen: T;
  onChoose: (value: T) => void;
};

/** Two or three short answers side by side, one of them chosen. */
export const choicesHtml = <T extends string>({
  label,
  legend,
  choices,
  chosen,
  onChoose,
}: Choices<T>) =>
  html`<div class="choices" role="group" aria-label=${label}>
    ${legend ? html`<span class="legend" aria-hidden="true">${legend}</span>` : ""}
    <div class="choice-buttons">
      ${choices.map(
        ({ value, label: text }) =>
          html`<button
            type="button"
            class=${value}
            aria-pressed=${value === chosen ? "true" : "false"}
            @click=${() => value !== chosen && onChoose(value)}
          >
            ${text}
          </button>`
      )}
    </div>
  </div>`;

export const choicesStyles = css`
  .legend {
    display: block;
    margin-bottom: 4px;
  }

  .choice-buttons {
    display: flex;
    gap: 4px;
    padding: 4px;
    border-radius: 12px;
    background: var(--input-fill-color, rgba(127, 127, 127, 0.12));
  }

  .choice-buttons button {
    flex: 1;
    min-height: 40px;
    padding: 4px 8px;
    border: none;
    border-radius: 8px;
    background: none;
    color: var(--secondary-text-color);
    font: inherit;
    cursor: pointer;
  }

  .choice-buttons button[aria-pressed="true"] {
    background: var(--card-background-color, #fff);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.24);
    color: var(--primary-text-color);
    font-weight: 500;
  }

  .choice-buttons button:focus-visible {
    outline: 2px solid var(--primary-color);
  }
`;
