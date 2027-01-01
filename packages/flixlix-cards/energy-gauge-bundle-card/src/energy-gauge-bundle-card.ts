import { findEnergyCollection } from "@flixlix-cards/shared/states/utils/energy-period";
import { createHaCard } from "@flixlix-cards/shared/utils/create-ha-card";
import { fetchEnergyPreferences } from "@flixlix-cards/shared/utils/energy-dashboard-entities";
import { EnergyPeriodController } from "@flixlix-cards/shared/utils/energy-period-controller";
import { formatNumber, fractionDigitsFor } from "@flixlix-cards/shared/utils/format-number";
import { registerCustomCard } from "@flixlix-cards/shared/utils/register-custom-card";
import { cardShouldUpdate } from "@flixlix-cards/shared/utils/relevant-change";
import { nonEmpty } from "@flixlix-cards/shared/utils/utils";
import { mdiInformation } from "@mdi/js";
import {
  fireEvent,
  type HomeAssistant,
  type LovelaceCard,
  type LovelaceCardEditor,
} from "custom-card-helpers";
import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { styleMap } from "lit/directives/style-map.js";
import { version } from "../package.json";
import {
  DEFAULT_SEVERITY,
  type EnergyMeters,
  energyMeters,
  gaugeValue,
  severityColor,
  severityLevels,
} from "./gauge";
import { localize } from "./i18n";
import { EnergyGaugeBundleCardEditor } from "./ui-editor/ui-editor";
import { type EnergyGaugeBundleCardConfig, type GaugeType } from "./types";

registerCustomCard({
  type: "energy-gauge-bundle-card",
  name: "Energy Gauge Bundle Card",
  description: "A gauge of your home's autarky or solar self-consumption over the energy period.",
  version: version,
});

const REFRESH_INTERVAL_MS = 10 * 60 * 1000;

@customElement("energy-gauge-bundle-card")
export class EnergyGaugeBundleCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @state() private _config?: EnergyGaugeBundleCardConfig;
  @state() private _meters?: EnergyMeters | null;
  @state() private _error?: string | undefined;

  private _loadingMeters = false;
  private _refreshTimer?: ReturnType<typeof setInterval>;

  private readonly _energy = new EnergyPeriodController(this, () =>
    this._meters
      ? {
          hass: this.hass,
          collectionKey: this._config?.collection_key,
          statisticIds: Object.values(this._meters).flat(),
        }
      : null
  );

  public static getConfigElement(): LovelaceCardEditor {
    return new EnergyGaugeBundleCardEditor();
  }

  public static getStubConfig(): EnergyGaugeBundleCardConfig {
    return { type: "custom:energy-gauge-bundle-card", gauge_type: "autarky" };
  }

  public getCardSize(): number {
    return 4;
  }

  public setConfig(config: EnergyGaugeBundleCardConfig): void {
    if (!config) {
      throw new Error("Invalid configuration");
    }
    const keyChanged = config.collection_key !== this._config?.collection_key;
    this._config = config;
    if (keyChanged) {
      void this._energy.refresh();
    }
  }

  public override connectedCallback(): void {
    super.connectedCallback();
    void loadHaGauge();
    void this._loadMeters();
    this._refreshTimer = setInterval(() => this._refresh(), REFRESH_INTERVAL_MS);
  }

  public override disconnectedCallback(): void {
    clearInterval(this._refreshTimer);
    super.disconnectedCallback();
  }

  protected override shouldUpdate(changed: PropertyValues<this>): boolean {
    this._energy.subscribe();
    return cardShouldUpdate(changed, this.hass, []);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("hass") && !changed.get("hass")) {
      void this._loadMeters();
    }
  }

  protected override render(): TemplateResult | typeof nothing {
    if (!this._config || !this.hass) {
      return nothing;
    }
    const growth = this._energy.growthMap;
    if (this._meters && growth) {
      return this._renderGauge(this._config, this._meters, growth);
    }
    return html`<ha-card .header=${this._config.title}>
      <div class="message">${this._message()}</div>
    </ha-card>`;
  }

  private _message(): string {
    if (this._error) {
      return this._error;
    }
    return this._meters === null
      ? this.hass.localize("ui.panel.lovelace.cards.energy.no_data")
      : this.hass.localize("ui.panel.lovelace.cards.energy.loading");
  }

  private _renderGauge(
    config: EnergyGaugeBundleCardConfig,
    meters: EnergyMeters,
    growth: Record<string, number>
  ): TemplateResult {
    const type = config.gauge_type === "self_consumption" ? "self_consumption" : "autarky";
    const value = gaugeValue(type, meters, growth);
    const severity = config.severity ?? DEFAULT_SEVERITY;
    const needle = config.needle ?? type === "autarky";
    return html`<ha-card .header=${config.title}>
      ${config.show?.tooltip === false ? nothing : this._renderTooltip(config, type)}
      <ha-gauge
        class=${classMap({ clickable: this._moreInfoEntity !== undefined })}
        .locale=${this.hass.locale}
        .min=${config.min ?? 0}
        .max=${config.max ?? 100}
        .value=${value}
        .valueText=${formatNumber(
          value,
          this.hass.locale,
          fractionDigitsFor(config.decimals ?? 1, false)
        )}
        .label=${config.unit_of_measurement ?? "%"}
        .needle=${needle}
        .levels=${needle ? severityLevels(severity) : undefined}
        style=${styleMap({ "--gauge-color": severityColor(value, severity) })}
        @click=${this._openMoreInfo}
      ></ha-gauge>
      ${
        config.show?.name === false
          ? nothing
          : html`<div class="name">
              ${nonEmpty(config.name) ?? localize(type, this.hass.locale.language)}
            </div>`
      }
    </ha-card>`;
  }

  private _renderTooltip(config: EnergyGaugeBundleCardConfig, type: GaugeType): TemplateResult {
    return html`<ha-svg-icon id="info" .path=${mdiInformation}></ha-svg-icon>
      <ha-tooltip for="info" placement="left">
        ${nonEmpty(config.tooltip) ?? this._defaultTooltip(type)}
      </ha-tooltip>`;
  }

  private _defaultTooltip(type: GaugeType): string {
    return type === "self_consumption"
      ? this.hass.localize(
          "ui.panel.lovelace.cards.energy.solar_consumed_gauge.card_indicates_solar_energy_used"
        )
      : this.hass.localize(
          "ui.panel.lovelace.cards.energy.self_sufficiency_gauge.card_indicates_self_sufficiency_quota"
        );
  }

  private get _moreInfoEntity(): string | undefined {
    return this._config?.clickable ? nonEmpty(this._config.entity) : undefined;
  }

  private _openMoreInfo = (): void => {
    const entityId = this._moreInfoEntity;
    if (entityId) {
      fireEvent(this, "hass-more-info", { entityId });
    }
  };

  private async _loadMeters(): Promise<void> {
    if (!this.hass || this._loadingMeters) {
      return;
    }
    this._loadingMeters = true;
    try {
      const preferences = await fetchEnergyPreferences(this.hass);
      this._meters = preferences && energyMeters(preferences);
      this._error = undefined;
    } catch (error) {
      this._error = errorText(error);
    } finally {
      this._loadingMeters = false;
    }
    this._energy.subscribe();
    await this._energy.refresh();
  }

  private _refresh(): void {
    if (!this.hass) {
      return;
    }
    if (!this._meters) {
      void this._loadMeters();
    } else if (!findEnergyCollection(this.hass, this._config?.collection_key)) {
      void this._energy.refresh();
    }
  }

  static override styles = css`
    ha-card {
      height: 100%;
      overflow: hidden;
      padding: 1rem;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-direction: column;
      box-sizing: border-box;
    }
    ha-gauge {
      width: 100%;
      max-width: 250px;
      direction: ltr;
    }
    ha-gauge.clickable {
      cursor: pointer;
    }
    .name {
      text-align: center;
      line-height: initial;
      color: var(--primary-text-color);
      width: 100%;
      font-size: 15px;
      margin-top: 8px;
    }
    ha-svg-icon {
      position: absolute;
      right: 1rem;
      top: 1rem;
      color: var(--secondary-text-color);
    }
  `;
}

const loadHaGauge = async (): Promise<void> => {
  if (!customElements.get("ha-gauge") || !customElements.get("ha-tooltip")) {
    await createHaCard({ type: "energy-self-sufficiency-gauge" });
  }
};

const errorText = (error: unknown): string =>
  typeof error === "object" && error && "message" in error ? String(error.message) : String(error);

declare global {
  interface HTMLElementTagNameMap {
    "energy-gauge-bundle-card": EnergyGaugeBundleCard;
  }
}
