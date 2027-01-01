import {
  computeCardState,
  type CardState,
  energyReader,
  energyReadings,
  type EntityReader,
  powerReadings,
  type Readings,
  watchedEntities,
  wattsReader,
} from "@flixlix-cards/shared/card-state";
import { EntityActions } from "@flixlix-cards/shared/utils/entity-actions";
import { applyCardState, stopFlowDots } from "@flixlix-cards/shared/utils/apply-card-state";
import { EnergyPeriodController } from "@flixlix-cards/shared/utils/energy-period-controller";
import { getDefaultConfig } from "@flixlix-cards/shared/utils/get-default-config";
import { registerCustomCard } from "@flixlix-cards/shared/utils/register-custom-card";
import { cardShouldUpdate } from "@flixlix-cards/shared/utils/relevant-change";
import { SecondaryTemplates } from "@flixlix-cards/shared/utils/secondary-templates";
import { ServerConditionsController } from "@flixlix-cards/shared/utils/server-conditions";
import { WidthController } from "@flixlix-cards/shared/utils/width-controller";
import { type HomeAssistant, type LovelaceCardEditor } from "custom-card-helpers";
import { html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import NumberFlow, { canAnimate } from "number-flow";
import { version } from "../package.json";
import { HomeFlowCardEditor } from "./ui-editor/ui-editor";
import {
  isDarkMode,
  isEnergy,
  isPageHidden,
  prefersReducedMotion,
  statisticIds,
} from "./card-environment";
import { carEntities, carScene, type CarStatus, carStatus, houseConditions } from "./car-node";
import { drawHouse } from "./draw-house";
import { withDefaults } from "./flow-defaults";
import { heatPumpEntities } from "./heat-pump-node";
import { liveHouse } from "./live-house";
import { stageHtml } from "./render-stage";
import { keepPulsePhase } from "./render-wires";
import { type SceneLayout } from "./scene";
import { styles } from "./styles";
import {
  type FlowConfig,
  fromEntities,
  type HomeFlowCardConfig,
  toFlowConfig,
  toFlowViews,
} from "./types";
import { unitSlide } from "./unit-slide";
import { ViewController } from "./view-controller";
import { viewDropdownStyles } from "./view-dropdown";
import { viewSelectorStyles } from "./view-selector";
import { morphWord } from "./word-morph";

registerCustomCard({
  type: "home-flow-card",
  name: "Home Flow Card",
  description:
    "Power or energy flows drawn on an isometric house: solar on the roof, a battery on the wall and every wire running through the inverter.",
  version: version,
});

@customElement("home-flow-card")
export class HomeFlowCard extends LitElement {
  @property({ attribute: false }) public hass?: HomeAssistant;
  /** The config in the `entities` shape the shared pipeline reads, with defaults filled in. */
  @state() private _config?: FlowConfig;
  private readonly _views = new ViewController(this, (config) => {
    this._config = config;
    void this._energy.refresh();
  });
  private readonly _width = new WidthController(this, ".stage > svg");
  private readonly _energy = new EnergyPeriodController(this, () => {
    const config =
      this._views.views?.period ??
      (this._config && isEnergy(this._config) ? this._config : undefined);
    return config
      ? {
          hass: this.hass,
          collectionKey: config.collection_key,
          period: this._views.period,
          statisticIds: statisticIds(config),
        }
      : null;
  });
  @state() private _pageHidden = isPageHidden();
  private _cardState?: CardState;
  /** Reads the fixtures' entities as the nodes' are read: in W, or in Wh over the period. */
  private _read: EntityReader = () => null;
  private _carStatus: CarStatus = "hidden";
  private _appliedCardState?: CardState;
  private readonly _pulseDurations = new WeakMap<Element, number>();
  private _unitSlide?: ReturnType<typeof unitSlide>;
  private readonly _actions = new EntityActions(this, () => ({
    hass: this.hass,
    clickableEntities: this._config?.clickable_entities ?? false,
  }));
  private readonly _conditions = new ServerConditionsController(this, () => ({
    hass: this.hass,
    conditions: [this._config, this._views.views?.live].flatMap(houseConditions),
  }));
  private readonly _templates = new SecondaryTemplates(this, () => ({
    hass: this.hass,
    config: this._config,
  }));
  private _handleVisibilityChange = () => {
    this._pageHidden = isPageHidden();
  };

  setConfig(cardConfig: HomeFlowCardConfig): void {
    const views = toFlowViews(cardConfig);
    this._views.configure(
      views && { ...views, live: withDefaults(views.live), period: withDefaults(views.period) }
    );
    this._config = this._views.config ?? withDefaults(toFlowConfig(cardConfig));
  }

  public connectedCallback() {
    super.connectedCallback();
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this._handleVisibilityChange);
    }
    if (this._appliedCardState?.status === "ready") {
      applyCardState(this, this._appliedCardState);
    }
  }

  public disconnectedCallback() {
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this._handleVisibilityChange);
    }
    if (this.shadowRoot) {
      stopFlowDots(this.shadowRoot);
    }
    super.disconnectedCallback();
  }

  public static getConfigElement(): LovelaceCardEditor {
    return new HomeFlowCardEditor();
  }

  public static async getStubConfig(hass: HomeAssistant): Promise<object> {
    return fromEntities(await getDefaultConfig(hass, "power"));
  }

  public getCardSize(): number {
    return 6;
  }

  protected shouldUpdate(changedProps: PropertyValues<this>): boolean {
    this._energy.subscribe();
    return cardShouldUpdate(
      changedProps,
      this.hass,
      this._config
        ? [
            ...watchedEntities(this._config),
            ...carEntities(this._config.car),
            ...heatPumpEntities(this._config.heat_pump),
          ]
        : []
    );
  }

  protected willUpdate(changedProps: PropertyValues): void {
    super.willUpdate(changedProps);
    if (!this._config || !this.hass) {
      return;
    }
    // where each unit sits before this render, so it can slide to where it sits after
    this._unitSlide =
      this.shadowRoot && this._animatesNumbers() && !prefersReducedMotion()
        ? unitSlide(this.shadowRoot)
        : undefined;
    if (changedProps.has("_config")) {
      void this._energy.refresh();
    }
    this._read = this._reader(this.hass, this._config);
    this._conditions.sync();
    this._cardState = computeCardState({
      config: this._config,
      hass: this.hass,
      readings: this._readings(this.hass, this._config),
      templates: this._templates.templates(this._config),
      conditionContext: this._conditions.context,
      width: this._width.width,
      pageHidden: this._pageHidden,
    });
    this.toggleAttribute("dark", isDarkMode(this.hass));
    this._carStatus = this._carStatusNow(this.hass, this._config);
  }

  private _reader(hass: HomeAssistant, config: FlowConfig): EntityReader {
    return isEnergy(config)
      ? energyReader(hass, this._energy.growthMap ?? {}, true)
      : wattsReader(hass);
  }

  private _readings(hass: HomeAssistant, config: FlowConfig): Readings {
    return isEnergy(config)
      ? energyReadings(hass, { ...config, energy_date_selection: true }, this._energy.growthMap)
      : powerReadings(hass, config);
  }

  private _carStatusNow(hass: HomeAssistant, config: FlowConfig): CarStatus {
    const car = config.car;
    const family = isEnergy(config) ? "energy" : "power";
    return car ? carStatus(hass, car, this._read, family, this._conditions.context) : "hidden";
  }

  protected render(): TemplateResult | typeof nothing {
    if (!this._config || !this.hass) {
      return nothing;
    }
    const live = this._liveHouse(this.hass);
    const house = this._house(this.hass, this._config, live?.layout) ?? live;
    if (!house) {
      return isEnergy(this._config) ? this._energyPlaceholder(this.hass, this._config) : nothing;
    }
    return stageHtml({
      house,
      boxFor: live?.boxFor ?? house.boxFor,
      width: this._width.width,
      config: this._config,
      context: {
        actions: this._actions,
        clickable: this._config.clickable_entities,
        animateNumbers: this._animatesNumbers(),
        locale: this.hass.locale,
      },
      selector: this._views.render(this._language()),
    });
  }

  private _house(hass: HomeAssistant, config: FlowConfig, frame?: SceneLayout) {
    const cardState = this._cardState;
    if (cardState?.status !== "ready" || (isEnergy(config) && !this._energy.window)) {
      return undefined;
    }
    return drawHouse(
      config,
      cardState,
      hass,
      carScene(hass, config.car, this._carStatus, this._read),
      this._read,
      frame
    );
  }

  /** Home Assistant's own words while the period loads, or without a date picker to follow. */
  private _energyPlaceholder(hass: HomeAssistant, config: FlowConfig): TemplateResult {
    const key = this._energy.window ? "loading" : "no_data";
    return html`<ha-card .header=${config.title}>
      <div class="card-content ${this._views.views ? "with-views" : ""}">
        ${hass.localize(`ui.panel.lovelace.cards.energy.${key}`)}
        ${this._views.render(this._language())}
      </div>
    </ha-card>`;
  }

  private _liveHouse(hass: HomeAssistant) {
    const live = this._views.views?.live;
    return live && this._config !== live
      ? liveHouse({
          config: live,
          hass,
          templates: this._templates.templates(live),
          width: this._width.width,
          pageHidden: this._pageHidden,
          conditionContext: this._conditions.context,
        })
      : undefined;
  }

  private _language() {
    return this.hass?.locale?.language ?? "en";
  }

  protected updated(changedProps: PropertyValues): void {
    super.updated(changedProps);
    if (!this._config || !this.hass || !this.shadowRoot) {
      return;
    }
    const cardState = this._cardState;
    if (cardState?.status === "ready" && cardState !== this._appliedCardState) {
      applyCardState(this, cardState);
      this._appliedCardState = cardState;
    }
    const morph = this._config.animate_numbers !== false && !prefersReducedMotion();
    this.shadowRoot
      .querySelectorAll<HTMLElement>(".direction, .unit")
      .forEach((word) => morphWord(word, word.dataset.word ?? "", morph));
    keepPulsePhase(this.shadowRoot, this._pulseDurations);
    this.shadowRoot.querySelectorAll("number-flow").forEach((flow) => {
      if (flow instanceof NumberFlow) {
        flow.update(Number(flow.dataset.value));
      }
    });
    this._unitSlide?.slide();
  }

  private _animatesNumbers() {
    return this._config?.animate_numbers !== false && canAnimate;
  }

  static styles = [styles, viewSelectorStyles, viewDropdownStyles];
}

declare global {
  interface HTMLElementTagNameMap {
    "home-flow-card": HomeFlowCard;
  }
}
