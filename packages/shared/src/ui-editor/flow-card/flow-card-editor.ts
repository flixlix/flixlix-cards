import localize from "@flixlix-cards/shared/i18n";
import { fireEvent } from "@flixlix-cards/shared/ha/common/dom/fire-event";
import { type FlowCardPlusConfig } from "@flixlix-cards/shared/types";
import { type UnitFamily } from "@flixlix-cards/shared/utils/energy-dashboard-entities";
import { defaultValues } from "@flixlix-cards/shared/utils/get-default-config";
import { mdiClose, mdiDelete, mdiEyeOutline, mdiGestureTapButton, mdiPlus } from "@mdi/js";
import { type HomeAssistant, type LovelaceCardEditor } from "custom-card-helpers";
import { html, LitElement, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { conditionsEditorAvailable, conditionsPanelHtml } from "../components/conditions-panel";
import { defineEditorElements } from "../components/define-editor-elements";
import { type FormSchema, looseFields, SENSOR_DOMAINS } from "../form-schema";
import { type ValueChangedEvent } from "../ha-form";
import { cardSchema } from "../schema/card";
import { individualVisibilityAsYaml } from "../schema/individual";
import { dashboardLinksToButtons, hasDashboardLinks } from "../utils/dashboard-links";
import { loadHaForm } from "../utils/load-ha-form";
import { moved, SortableRows } from "../utils/sortable-rows";
import { choicesHtml } from "./choices";
import { type Direction, directionNow, turnAround } from "./direction";
import { editorStyles } from "./editor-styles";
import { fieldsHtml } from "./fields";
import { type GuidedSetup, guidedSetupHtml, isSource, startSetup } from "./guided-setup";
import {
  hasLegacyDevices,
  hasRenamedFields,
  legacyDevicesToList,
  type RenamedFields,
  renameFields,
} from "./legacy-fields";
import {
  FLOW_LABELS,
  fromNodeForm,
  optionsSchema,
  type SensorCount,
  sensorSchema,
  toNodeForm,
} from "./node-form";
import { kindLabel, nodeIcon, nodeRowHtml, nodeTitle } from "./node-row";
import {
  devicesOf,
  hasSensors,
  MAIN_NODES,
  type MainNode,
  NODE_EDITORS,
  nodeConfig,
  nodeId,
  type NodeRef,
  removeNode,
  setDevices,
  setNode,
} from "./nodes";
import { found, hitsHtml, type Place, searchOptions, type Spot } from "./search";

defineEditorElements();

type FormValue = Record<string, unknown>;

/** The card options the first setup asks about; the editor has the rest. */
const LOOK_FIELDS = new Set(["title", "mode", "kilo_decimals", "disable_dots"]);

const SEARCH_SCHEMA: FormSchema = [{ name: "find_option", selector: { text: {} } }];

/** The places that are no node. */
const CARD = "card";
const BUTTONS = "buttons";

/**
 * The visual editor of both flow cards: one page where every node opens in place and a search
 * finds any option. A card without sensors starts with a few questions instead.
 */
export abstract class FlowCardEditor<T extends FlowCardPlusConfig = FlowCardPlusConfig>
  extends LitElement
  implements LovelaceCardEditor
{
  @property({ attribute: false }) public hass!: HomeAssistant;
  @state() private _config?: T;
  @state() private _openNode?: string;
  /** Nodes added here that have no options in the config yet. */
  @state() private _added: readonly MainNode[] = [];
  @state() private _query = "";
  /** The sections that are open, each by its place and titles. */
  @state() private _openSections: ReadonlySet<string> = new Set();
  @state() private _setup?: GuidedSetup;

  protected abstract readonly family: UnitFamily;
  protected abstract readonly renamedFields: RenamedFields;
  protected abstract readonly renamedFieldsNotice: string;

  constructor() {
    super();
    // the controller registers itself with the editor
    void new SortableRows(this, ".devices", (from, to) => this._moveDevice(from, to));
  }

  public setConfig(config: T): void {
    this.assertConfig(config);
    if (!this._config && !hasSensors(config)) {
      this._setup = startSetup();
    }
    this._config = config;
  }

  connectedCallback(): void {
    super.connectedCallback();
    void loadHaForm();
  }

  /** Throws for a config the editor cannot show, so Home Assistant falls back to YAML. */
  protected abstract assertConfig(config: T): void;

  /** What the card form shows for options the config leaves to their defaults. */
  protected cardFormData(config: T): FormValue {
    const { mode, transparency, grey_color } = defaultValues.displayZeroLines;
    return {
      ...config,
      display_zero_lines: {
        mode,
        transparency,
        grey_color,
        grey_out_circles: false,
        ...config.display_zero_lines,
      },
    };
  }

  /** The config from what the card form returned, without the defaults it was shown. */
  protected fromCardForm(config: T, value: FormValue): FormValue {
    const { display_zero_lines: lines, ...rest } = value;
    const untouched =
      config.display_zero_lines === undefined &&
      JSON.stringify(lines) === JSON.stringify(this.cardFormData(config).display_zero_lines);
    return lines === undefined || untouched ? rest : value;
  }

  private _write(config: object): void {
    fireEvent(this, "config-changed", { config });
  }

  /** Writes a migrated config and shows it at once, so its alert goes away. */
  private _migrate(config: T): void {
    this._config = config;
    this._write(config);
  }

  protected render() {
    const { hass, _config: config } = this;
    if (!hass || !config) {
      return nothing;
    }
    return html`
      ${this._alerts(hass, config)}
      ${this._setup ? this._guidedSetup(hass, config, this._setup) : this._page(hass, config)}
    `;
  }

  private _page(hass: HomeAssistant, config: T) {
    return html`
      <div class="search">
        ${this._fields({
          place: "search",
          data: { find_option: this._query },
          schema: SEARCH_SCHEMA,
          onChange: ({ find_option }) => {
            this._query = typeof find_option === "string" ? find_option : "";
          },
        })}
        ${
          this._query
            ? html`<ha-icon-button
                class="clear-search"
                .label=${hass.localize("ui.common.clear")}
                .path=${mdiClose}
                @click=${() => (this._query = "")}
              ></ha-icon-button>`
            : nothing
        }
      </div>
      ${this._query.trim() ? this._results(hass, config) : this._sections(hass, config)}
    `;
  }

  private _sections(hass: HomeAssistant, config: T) {
    const shown = MAIN_NODES.filter((kind) => this._isShown(config, kind));
    const missing = MAIN_NODES.filter((kind) => !shown.includes(kind));
    return html`
      <h3>${localize("editor.circles")}</h3>
      <div class="nodes main-nodes">
        ${shown.map((kind) => this._nodeRow(hass, config, { kind }))}
      </div>
      <div class="add-nodes">
        ${missing.map(
          (kind) =>
            html`<ha-button
              class="add-node ${kind}"
              appearance="filled"
              size="small"
              @click=${() => this._addNode(kind)}
            >
              <ha-svg-icon slot="start" .path=${mdiPlus}></ha-svg-icon>
              ${kindLabel(hass, kind)}
            </ha-button>`
        )}
      </div>
      <h3>${localize("editor.devices")}</h3>
      ${this._devices(hass, config)}
      <h3>${localize("editor.card")}</h3>
      <div class="card-options" data-place=${CARD}>
        ${this._cardForm(config, cardSchema(this.family, config))} ${this._buttons(hass, config)}
      </div>
    `;
  }

  private _isShown(config: T, kind: MainNode): boolean {
    return kind === "home" || config.entities[kind] !== undefined || this._added.includes(kind);
  }

  private _addNode(kind: MainNode): void {
    this._added = [...this._added, kind];
    this._openNode = kind;
  }

  private _nodeRow(hass: HomeAssistant, config: T, ref: NodeRef) {
    const id = nodeId(ref);
    const open = this._openNode === id;
    return nodeRowHtml({
      hass,
      config,
      family: this.family,
      ref,
      open,
      onToggle: () => void this._toggleNode(id, open),
      form: () => html`
        ${this._sensor(hass, config, ref)}
        ${this._nodeForm(config, ref, this._optionsOf(config, ref))}
        ${this._visibility(hass, config, ref)}
        ${
          ref.kind === "home"
            ? nothing
            : html`<ha-button
                class="remove-node"
                appearance="plain"
                variant="danger"
                size="small"
                @click=${() => this._removeNode(config, ref)}
              >
                <ha-svg-icon slot="start" .path=${mdiDelete}></ha-svg-icon>
                ${localize("editor.remove_from_card")}
              </ha-button>`
        }
      `,
    });
  }

  /** Opens a node alone; closing the one above it must not carry the opened row out of sight. */
  private async _toggleNode(id: string, open: boolean): Promise<void> {
    this._openNode = open ? undefined : id;
    if (open) {
      return;
    }
    await this.updateComplete;
    this._place(id)?.scrollIntoView({ block: "nearest" });
  }

  private _place(id: string): HTMLElement | null | undefined {
    return this.shadowRoot?.querySelector<HTMLElement>(`[data-place="${id}"]`);
  }

  private _optionsOf(config: T, ref: NodeRef): FormSchema {
    const schema = optionsSchema(ref.kind, { ...nodeConfig(config, ref) });
    return ref.kind === "individual" && !conditionsEditorAvailable()
      ? [...schema, individualVisibilityAsYaml]
      : schema;
  }

  private _sensor(hass: HomeAssistant, config: T, ref: NodeRef, more: FormSchema = []) {
    const form = toNodeForm(ref.kind, this.family, { ...nodeConfig(config, ref) });
    const direction = this._direction(hass, config, ref);
    // the question about the direction answers `invert_state`
    const schema = sensorSchema(ref.kind, form).filter(
      ({ name }) => name !== "invert_state" || direction === nothing
    );
    return html`<div class="sensor">
      ${this._sensorCount(config, ref, form)} ${this._nodeForm(config, ref, schema)} ${direction}
      ${more.length > 0 ? this._nodeForm(config, ref, more) : nothing}
    </div>`;
  }

  private _sensorCount(config: T, ref: NodeRef, form: FormValue) {
    const count = form.sensor_count;
    if (count !== "one" && count !== "two") {
      return nothing;
    }
    return html`<div class="sensor-count">
      ${choicesHtml<SensorCount>({
        label: localize("editor.sensor_count"),
        choices: [
          { value: "one", label: localize("editor.one_sensor") },
          { value: "two", label: localize("editor.two_sensors") },
        ],
        chosen: count,
        onChoose: (sensor_count) =>
          this._write(
            setNode(config, ref, fromNodeForm(ref.kind, form, { ...form, sensor_count }))
          ),
      })}
    </div>`;
  }

  /** Names what the card takes the node to be doing now, so a wrong sign shows and is one tap. */
  private _direction(hass: HomeAssistant, config: T, ref: NodeRef) {
    const { kind } = ref;
    if (this.family !== "power" || (kind !== "grid" && kind !== "battery")) {
      return nothing;
    }
    const now = directionNow(hass, config.entities[kind]);
    if (!now) {
      return nothing;
    }
    const label = localize("editor.direction_now");
    return html`<div class="direction">
      ${choicesHtml<Direction>({
        label,
        legend: label,
        choices: (["consumption", "production"] as const).map((value) => ({
          value,
          label: localize(`editor.${FLOW_LABELS[kind][value]}`),
        })),
        chosen: now,
        onChoose: () => this._write(turnAround(config, ref)),
      })}
      <span class="hint">${localize("editor.help.direction_now")}</span>
    </div>`;
  }

  private _nodeForm(config: T, ref: NodeRef, schema: FormSchema) {
    const node = { ...nodeConfig(config, ref) };
    const form = toNodeForm(ref.kind, this.family, node);
    return this._fields({
      place: nodeId(ref),
      data: form,
      config: node,
      schema,
      onChange: (value) => this._write(setNode(config, ref, fromNodeForm(ref.kind, form, value))),
    });
  }

  private _visibility(hass: HomeAssistant, config: T, ref: NodeRef) {
    if (ref.kind !== "individual" || !conditionsEditorAvailable()) {
      return nothing;
    }
    const { visibility = [], ...device } = { ...devicesOf(config)[ref.index] };
    return conditionsPanelHtml(hass, {
      key: "visibility",
      listed: true,
      header: localize("editor.visibility"),
      hint: localize("editor.individual_visibility_hint"),
      icon: mdiEyeOutline,
      conditions: visibility,
      // an empty list is left out, so the device always shows again
      onChange: (conditions) =>
        this._write(
          setNode(
            config,
            ref,
            Array.isArray(conditions) && conditions.length > 0
              ? { ...device, visibility: conditions }
              : device
          )
        ),
    });
  }

  private _removeNode(config: T, ref: NodeRef): void {
    this._openNode = undefined;
    this._added = this._added.filter((kind) => kind !== ref.kind);
    this._write(removeNode(config, ref));
  }

  private _devices(hass: HomeAssistant, config: T) {
    return html`
      <div class="nodes devices">
        ${devicesOf(config).map((_, index) =>
          this._nodeRow(hass, config, { kind: "individual", index })
        )}
      </div>
      <ha-entity-picker
        class="add-device"
        .hass=${hass}
        .label=${localize("editor.add_device")}
        .includeDomains=${SENSOR_DOMAINS}
        @value-changed=${this._addDevice}
      ></ha-entity-picker>
    `;
  }

  private _addDevice = (ev: ValueChangedEvent<string | undefined>): void => {
    ev.stopPropagation();
    const entity = ev.detail.value;
    if (!entity || !this._config) {
      return;
    }
    const picker = ev.target;
    if (picker instanceof HTMLElement && "value" in picker) {
      picker.value = "";
    }
    this._write(
      setDevices(this._config, [...devicesOf(this._config), { entity, use_metadata: true }])
    );
  };

  private _moveDevice(from: number, to: number): void {
    if (this._config) {
      this._openNode = undefined;
      this._write(setDevices(this._config, moved(devicesOf(this._config), from, to)));
    }
  }

  private _cardForm(config: T, schema: FormSchema) {
    return this._fields({
      place: CARD,
      data: this.cardFormData(config),
      config: { ...config },
      schema,
      onChange: (value) => this._write(this.fromCardForm(config, value)),
    });
  }

  private _buttons(hass: HomeAssistant, config: T) {
    return html`<ha-expansion-panel
      class="section buttons"
      .header=${localize("editor.buttons")}
      .expanded=${this._openSections.has(BUTTONS)}
      @expanded-changed=${(ev: CustomEvent<{ expanded: boolean }>) =>
        this._openSection(BUTTONS, ev.detail.expanded)}
    >
      <ha-svg-icon slot="leading-icon" .path=${mdiGestureTapButton}></ha-svg-icon>
      <buttons-editor .hass=${hass} .config=${config}></buttons-editor>
    </ha-expansion-panel>`;
  }

  /** What the query finds: whole nodes by their name, then every option once with its places. */
  private _results(hass: HomeAssistant, config: T) {
    const query = this._query;
    const card: Place = { id: CARD, title: localize("editor.card"), icon: "mdi:card-outline" };
    const nodes: NodeRef[] = [
      ...MAIN_NODES.filter((kind) => this._isShown(config, kind)).map((kind) => ({ kind })),
      ...devicesOf(config).map((_, index) => ({ kind: "individual" as const, index })),
    ];
    const places = nodes.map((ref) => ({
      ref,
      place: {
        id: nodeId(ref),
        title: nodeTitle(hass, config, ref),
        icon: nodeIcon(hass, config, ref),
        color: NODE_EDITORS[ref.kind].color,
      },
    }));
    const named = places.filter(({ place }) => found(query, place.title));
    const hits = searchOptions(hass, query, [
      { place: card, schema: cardSchema(this.family, config) },
      ...places.map(({ ref, place }) => ({
        place,
        schema: [
          ...sensorSchema(
            ref.kind,
            toNodeForm(ref.kind, this.family, { ...nodeConfig(config, ref) })
          ),
          ...this._optionsOf(config, ref),
        ],
      })),
    ]);
    const panels = [
      {
        label: localize("editor.visibility"),
        name: "visibility",
        spots: conditionsEditorAvailable()
          ? places
              .filter(({ ref }) => ref.kind === "individual")
              .map(({ place }) => ({ place, sections: [], option: "visibility" }))
          : [],
      },
      {
        label: localize("editor.buttons"),
        name: "buttons",
        spots: [{ place: card, sections: [], option: BUTTONS }],
      },
    ].filter(({ label, name, spots }) => spots.length > 0 && found(query, label, name));
    const results = [...hits, ...panels];
    if (named.length + results.length === 0) {
      return html`<p class="hint">${localize("editor.no_option_found")}</p>`;
    }
    return html`<div class="results">
      ${
        named.length > 0
          ? html`<div class="nodes">
              ${named.map(({ ref }) => this._nodeRow(hass, config, ref))}
            </div>`
          : nothing
      }
      ${hitsHtml(results, (spot) => void this._reveal(spot))}
    </div>`;
  }

  private _openSection(key: string, open: boolean): void {
    if (this._openSections.has(key) === open) {
      return;
    }
    const sections = new Set(this._openSections);
    if (open) {
      sections.add(key);
    } else {
      sections.delete(key);
    }
    this._openSections = sections;
  }

  /** Leaves the search for where a found option is edited, and points at it. */
  private async _reveal({ place, sections, option }: Spot): Promise<void> {
    this._query = "";
    if (place.id !== CARD) {
      this._openNode = place.id;
    }
    for (const section of sections) {
      this._openSection(`${place.id}/${section}`, true);
    }
    if (option === BUTTONS) {
      this._openSection(BUTTONS, true);
    }
    await this.updateComplete;
    const scope = this._place(place.id);
    const target =
      scope?.querySelector<HTMLElement>(`[data-option="${option}"]`) ??
      scope?.querySelector<HTMLElement>(`ha-expansion-panel.${option}`);
    target?.scrollIntoView({ block: "center" });
    target?.focus({ preventScroll: true });
    target?.classList.add("revealed");
    target?.addEventListener("animationend", () => target.classList.remove("revealed"), {
      once: true,
    });
  }

  private _guidedSetup(hass: HomeAssistant, config: T, setup: GuidedSetup) {
    return guidedSetupHtml({
      hass,
      setup,
      fields: this._setupFields(hass, config, setup),
      onSetup: (next) => {
        this._setup = next;
        this._added = setup.sources;
        this._openNode = undefined;
      },
      onSourceRemoved: (kind) => this._write(removeNode(config, { kind })),
    });
  }

  private _setupFields(hass: HomeAssistant, config: T, { step }: GuidedSetup) {
    if (isSource(step)) {
      return this._sensor(
        hass,
        config,
        { kind: step },
        looseFields(optionsSchema(step, {}), ({ name }) => name === "state_of_charge")
      );
    }
    return step === "devices"
      ? this._devices(hass, config)
      : this._cardForm(
          config,
          looseFields(cardSchema(this.family, config), ({ name }) => LOOK_FIELDS.has(name))
        );
  }

  private _alerts(hass: HomeAssistant, config: T) {
    return html`
      ${
        hasRenamedFields(config, this.renamedFields)
          ? this._alert({
              type: "warning",
              message: this.renamedFieldsNotice,
              action: "Convert automatically",
              onConvert: () => this._migrate(renameFields(config, this.renamedFields)),
            })
          : nothing
      }
      ${
        hasLegacyDevices(config)
          ? this._alert({
              type: "warning",
              message:
                "Legacy individual fields detected. Field names changed: entities.individual1/individual2 -> entities.individual[].",
              action: "Convert automatically",
              onConvert: () => this._migrate(legacyDevicesToList(config)),
            })
          : nothing
      }
      ${
        hasDashboardLinks(config)
          ? this._alert({
              type: "info",
              message:
                "Dashboard links are no longer edited here. Convert them to buttons to edit them.",
              action: "Convert to buttons",
              onConvert: () =>
                this._migrate(
                  dashboardLinksToButtons(
                    config,
                    hass.localize(
                      "ui.panel.lovelace.cards.energy.energy_distribution.go_to_energy_dashboard"
                    )
                  )
                ),
            })
          : nothing
      }
    `;
  }

  private _alert({
    type,
    message,
    action,
    onConvert,
  }: {
    type: "warning" | "info";
    message: string;
    action: string;
    onConvert: () => void;
  }) {
    return html`<ha-alert
      class="legacy-fields-alert ${type === "info" ? "dashboard-links-alert" : ""}"
      alert-type=${type}
    >
      ${message}
      <button class="legacy-fields-alert-button" slot="action" @click=${onConvert}>
        ${action}
      </button>
    </ha-alert>`;
  }

  private _fields({
    place,
    config = {},
    ...fields
  }: {
    place: string;
    data: FormValue;
    config?: FormValue;
    schema: FormSchema;
    onChange: (value: FormValue) => void;
  }) {
    return fieldsHtml({
      hass: this.hass,
      config,
      ...fields,
      isOpen: (section) => this._openSections.has(`${place}/${section}`),
      onOpen: (section, open) => this._openSection(`${place}/${section}`, open),
    });
  }

  static styles = editorStyles;
}
