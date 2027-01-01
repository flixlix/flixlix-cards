import { css } from "lit";
import { conditionsPanelStyles } from "../components/conditions-panel";
import { sortableStyles } from "../utils/sortable-styles";
import { directionStyles } from "./direction";
import { guidedSetupStyles } from "./guided-setup";
import { nodeRowStyles } from "./node-row";

export const editorStyles = [
  sortableStyles,
  conditionsPanelStyles,
  nodeRowStyles,
  directionStyles,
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
      margin-top: 8px;
    }

    .remove-node {
      align-self: flex-start;
    }

    .sensor {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .buttons {
      display: block;
      margin-top: 24px;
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
