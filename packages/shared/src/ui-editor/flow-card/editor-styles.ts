import { css } from "lit";
import { conditionsPanelStyles } from "../components/conditions-panel";
import { sortableStyles } from "../utils/sortable-styles";
import { choicesStyles } from "./choices";
import { colorFieldStyles } from "./color-field";
import { fieldsStyles } from "./fields";
import { guidedSetupStyles } from "./guided-setup";
import { nodeRowStyles } from "./node-row";
import { searchStyles } from "./search";

export const editorStyles = [
  sortableStyles,
  conditionsPanelStyles,
  nodeRowStyles,
  choicesStyles,
  colorFieldStyles,
  fieldsStyles,
  searchStyles,
  guidedSetupStyles,
  css`
    ha-form {
      display: block;
      width: 100%;
    }

    h3 {
      margin: 24px 0 8px;
      font-size: 16px;
      font-weight: 500;
    }

    .hint {
      color: var(--secondary-text-color);
      font-size: 12px;
    }

    .add-nodes {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 8px;
    }

    .add-device {
      display: block;
      margin-top: 16px;
    }

    .remove-node {
      align-self: flex-start;
      margin-inline-start: -8px;
    }

    .card-options {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    /* the sections Home Assistant's own editors fill continue the list of ours */
    .sections + .section,
    .sections + ha-expansion-panel.conditions {
      margin-top: -16px;
    }

    .direction .hint {
      display: block;
      margin-top: 4px;
    }

    .sensor {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .legacy-fields-alert {
      display: block;
      margin-bottom: 8px;
    }

    .legacy-fields-alert-button {
      border: none;
      background: var(--warning-color);
      border-radius: 99px;
      color: var(--card-background-color);
      cursor: pointer;
      font: inherit;
      padding: 4px 8px;
    }

    .dashboard-links-alert .legacy-fields-alert-button {
      background: var(--info-color);
      white-space: nowrap;
    }
  `,
];
