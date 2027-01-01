import { loadHaForm } from "@flixlix-cards/shared/ui-editor/utils/load-ha-form";
import { fireEvent, type HomeAssistant, type LovelaceCardEditor } from "custom-card-helpers";
import { css, html, LitElement, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { DEFAULT_SEVERITY } from "../gauge";
import { type GaugeStrings, localize } from "../i18n";
import { type EnergyGaugeBundleCardConfig } from "../types";

type SchemaField = {
  name: string;
  label?: string;
  selector?: object;
  type?: "grid";
  schema?: SchemaField[];
};

type ValueChangedEvent<T> = CustomEvent<{ value: T }>;

type FormData = EnergyGaugeBundleCardConfig & { define_severity?: boolean };

const numberBox = { number: { mode: "box", step: "any" } };

const buildSchema = (hass: HomeAssistant, definesSeverity: boolean): SchemaField[] => {
  const own = (key: keyof GaugeStrings) => localize(key, hass.locale.language);
  return [
    {
      name: "gauge_type",
      label: own("gauge_type"),
      selector: {
        select: {
          mode: "dropdown",
          options: (["autarky", "self_consumption"] as const).map((value) => ({
            value,
            label: own(value),
          })),
        },
      },
    },
    {
      name: "",
      type: "grid",
      schema: [
        {
          name: "title",
          label: hass.localize("ui.panel.lovelace.editor.card.generic.title"),
          selector: { text: {} },
        },
        {
          name: "name",
          label: hass.localize("ui.panel.lovelace.editor.card.generic.name"),
          selector: { text: {} },
        },
      ],
    },
    { name: "tooltip", label: own("tooltip"), selector: { text: {} } },
    {
      name: "show",
      type: "grid",
      schema: [
        { name: "name", label: own("show_name"), selector: { boolean: {} } },
        { name: "tooltip", label: own("show_tooltip"), selector: { boolean: {} } },
      ],
    },
    {
      name: "",
      type: "grid",
      schema: [
        {
          name: "min",
          label: hass.localize("ui.panel.lovelace.editor.card.generic.minimum"),
          selector: numberBox,
        },
        {
          name: "max",
          label: hass.localize("ui.panel.lovelace.editor.card.generic.maximum"),
          selector: numberBox,
        },
        {
          name: "decimals",
          label: own("decimals"),
          selector: { number: { mode: "box", min: 0, max: 6 } },
        },
        {
          name: "unit_of_measurement",
          label: hass.localize("ui.panel.lovelace.editor.card.generic.unit"),
          selector: { text: {} },
        },
        {
          name: "needle",
          label: hass.localize("ui.panel.lovelace.editor.card.gauge.needle_gauge"),
          selector: { boolean: {} },
        },
        { name: "define_severity", label: own("define_severity"), selector: { boolean: {} } },
      ],
    },
    ...(definesSeverity ? [severityGrid(hass)] : []),
    {
      name: "entity",
      label: hass.localize("ui.panel.lovelace.editor.card.generic.entity"),
      selector: { entity: {} },
    },
    { name: "clickable", label: own("clickable"), selector: { boolean: {} } },
    { name: "collection_key", label: own("collection_key"), selector: { text: {} } },
  ];
};

const severityGrid = (hass: HomeAssistant): SchemaField => ({
  name: "severity",
  type: "grid",
  schema: [
    {
      name: "green",
      label: hass.localize("ui.panel.lovelace.editor.card.gauge.severity.green"),
      selector: numberBox,
    },
    {
      name: "yellow",
      label: hass.localize("ui.panel.lovelace.editor.card.gauge.severity.yellow"),
      selector: numberBox,
    },
    {
      name: "red",
      label: hass.localize("ui.panel.lovelace.editor.card.gauge.severity.red"),
      selector: numberBox,
    },
  ],
});

const computeLabel = (schema: SchemaField): string => schema.label ?? schema.name;

const defaultsFor = (config: EnergyGaugeBundleCardConfig) => ({
  gauge_type: "autarky" as const,
  min: 0,
  max: 100,
  decimals: 1,
  unit_of_measurement: "%",
  needle: config.gauge_type !== "self_consumption",
  clickable: false,
  show: { name: true, tooltip: true },
});

const withoutDefaults = (
  form: Record<string, unknown>,
  defaults: Record<string, unknown>,
  configured: Record<string, unknown>
): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(form).filter(([key, value]) => key in configured || value !== defaults[key])
  );

@customElement("energy-gauge-bundle-card-editor")
export class EnergyGaugeBundleCardEditor extends LitElement implements LovelaceCardEditor {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @state() private _config?: EnergyGaugeBundleCardConfig;

  public setConfig(config: EnergyGaugeBundleCardConfig): void {
    this._config = config;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    void loadHaForm();
  }

  protected override render() {
    if (!this.hass || !this._config) {
      return nothing;
    }
    const definesSeverity = this._config.severity !== undefined;
    const defaults = defaultsFor(this._config);
    const data: FormData = {
      ...defaults,
      ...this._config,
      show: { ...defaults.show, ...this._config.show },
      define_severity: definesSeverity,
    };
    return html`<ha-form
      .hass=${this.hass}
      .data=${data}
      .schema=${buildSchema(this.hass, definesSeverity)}
      .computeLabel=${computeLabel}
      @value-changed=${this._valueChanged}
    ></ha-form>`;
  }

  private _valueChanged = (event: ValueChangedEvent<FormData>): void => {
    event.stopPropagation();
    if (!this._config) {
      return;
    }
    const { define_severity: definesSeverity, severity, show, ...form } = event.detail.value;
    const defaults = defaultsFor(this._config);
    const changedShow = withoutDefaults(show ?? {}, defaults.show, this._config.show ?? {});
    const config = {
      ...withoutDefaults(form, defaults, this._config),
      ...(Object.keys(changedShow).length > 0 && { show: changedShow }),
      ...(definesSeverity && { severity: severity ?? DEFAULT_SEVERITY }),
    };
    fireEvent(this, "config-changed", { config });
  };

  static override styles = css`
    ha-form {
      width: 100%;
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "energy-gauge-bundle-card-editor": EnergyGaugeBundleCardEditor;
  }
}
