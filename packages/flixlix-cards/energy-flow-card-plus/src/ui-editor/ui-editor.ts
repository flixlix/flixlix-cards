import { type PowerFlowCardPlusConfig } from "@flixlix-cards/shared/types";
import { FlowCardEditor } from "@flixlix-cards/shared/ui-editor/flow-card/flow-card-editor";
import { type RenamedFields } from "@flixlix-cards/shared/ui-editor/flow-card/legacy-fields";
import { customElement } from "lit/decorators.js";
import { assert } from "superstruct";
import { cardConfigStruct } from "./config-struct";

@customElement("energy-flow-card-plus-editor")
export class EnergyFlowCardPlusEditor extends FlowCardEditor<PowerFlowCardPlusConfig> {
  protected readonly family = "energy";
  protected readonly renamedFields: RenamedFields = [
    ["wh_kwh_threshold", "kilo_threshold"],
    ["wh_threshold", "kilo_threshold"],
    ["wh_decimals", "base_decimals"],
    ["kwh_decimals", "kilo_decimals"],
    ["mwh_decimals", "mega_decimals"],
  ];
  protected readonly renamedFieldsNotice =
    "Legacy config fields detected. Field names changed: wh_decimals -> base_decimals, kwh_decimals -> kilo_decimals, mwh_decimals -> mega_decimals, wh_kwh_threshold -> kilo_threshold. More info: https://github.com/flixlix/energy-flow-card-plus/releases/tag/v0.2.1";

  protected assertConfig(config: PowerFlowCardPlusConfig): void {
    assert(config, cardConfigStruct);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "energy-flow-card-plus-editor": EnergyFlowCardPlusEditor;
  }
}
