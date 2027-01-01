import { type ActionConfig, type HomeAssistant } from "custom-card-helpers";
import { fireEvent } from "../../../common/dom/fire-event";

export type ActionConfigParams = {
  entity?: string | undefined;
  camera_image?: string;
  hold_action?: ActionConfig | undefined;
  tap_action?: ActionConfig | undefined;
  double_tap_action?: ActionConfig | undefined;
};

export const handleAction = async (
  node: HTMLElement,
  _hass: HomeAssistant,
  config: ActionConfigParams,
  action: string
): Promise<void> => {
  fireEvent(node, "hass-action", { config, action });
};

type ActionParams = { config: ActionConfigParams; action: string };

declare global {
  interface HASSDomEvents {
    "hass-action": ActionParams;
  }
}
