import { flowRateModel } from "@flixlix-cards/shared/card-state";
import { type PowerFlowCardPlusConfig } from "@flixlix-cards/shared/types";
import { FlowCardEditor } from "@flixlix-cards/shared/ui-editor/flow-card/flow-card-editor";
import { type RenamedFields } from "@flixlix-cards/shared/ui-editor/flow-card/legacy-fields";
import { customElement } from "lit/decorators.js";
import { assert } from "superstruct";
import { cardConfigStruct } from "./config-struct";

@customElement("power-flow-card-plus-editor")
export class PowerFlowCardPlusEditor extends FlowCardEditor<PowerFlowCardPlusConfig> {
  protected readonly family = "power";
  protected readonly renamedFields: RenamedFields = [
    ["watt_threshold", "kilo_threshold"],
    ["w_decimals", "base_decimals"],
    ["kw_decimals", "kilo_decimals"],
  ];
  protected readonly renamedFieldsNotice =
    "Legacy config fields detected. Field names changed: w_decimals -> base_decimals, kw_decimals -> kilo_decimals, watt_threshold -> kilo_threshold. More info: https://github.com/flixlix/power-flow-card-plus/releases/tag/v0.3.5";

  /** The form always carries `flow_rate_model`, which supersedes the older alias. */
  protected cardFormData(config: PowerFlowCardPlusConfig) {
    return { ...super.cardFormData(config), flow_rate_model: flowRateModel(config) };
  }

  protected fromCardForm(config: PowerFlowCardPlusConfig, value: Record<string, unknown>) {
    const {
      use_new_flow_rate_model: alias,
      flow_rate_model: model,
      ...rest
    } = super.fromCardForm(config, value);
    const untouched =
      config.flow_rate_model === undefined &&
      alias === undefined &&
      model === flowRateModel(config);
    return model === undefined || untouched ? rest : { ...rest, flow_rate_model: model };
  }

  protected assertConfig(config: PowerFlowCardPlusConfig): void {
    assert(config, cardConfigStruct);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "power-flow-card-plus-editor": PowerFlowCardPlusEditor;
  }
}
