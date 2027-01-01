import { registerCustomCard } from "@flixlix-cards/shared/utils/register-custom-card";
import { cardShouldUpdate } from "@flixlix-cards/shared/utils/relevant-change";
import {
  type HomeAssistant,
  type LovelaceCard,
  type LovelaceCardEditor,
} from "custom-card-helpers";
import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { repeat } from "lit/directives/repeat.js";
import { version } from "../package.json";
import { SortableListCardEditor } from "./ui-editor/ui-editor";
import { type ResolvedItem, type SortableListCardConfig } from "./types";
import {
  buildSaveCall,
  configKeys,
  formatOrder,
  reconcileOrder,
  resolveItems,
  resolveOrder,
} from "./utils";

registerCustomCard({
  type: "sortable-list-card",
  name: "Sortable List Card",
  description: "A drag-and-drop reorderable list that saves the order via any service.",
  version: version,
});

const PENDING_TIMEOUT = 3000;
const FLIP_DURATION = 180;

@customElement("sortable-list-card")
export class SortableListCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @state() private _config?: SortableListCardConfig;
  @state() private _order: string[] = [];
  @state() private _dragging = false;
  @state() private _dropPos: number | null = null;
  @state() private _animating = false;

  private _dragKey: string | null = null;
  private _pending: string | null = null;
  private _pendingTimer?: ReturnType<typeof setTimeout> | undefined;
  private _flipPrev: Map<string, number> | null = null;
  private _flipAnims: Animation[] = [];
  private _animTimer?: ReturnType<typeof setTimeout> | undefined;

  public static getConfigElement(): LovelaceCardEditor {
    return new SortableListCardEditor();
  }

  public static getStubConfig(hass: HomeAssistant): SortableListCardConfig {
    const inputTextEntity = Object.keys(hass?.states ?? {}).find((id) =>
      id.startsWith("input_text.")
    );
    return {
      type: "custom:sortable-list-card",
      title: "Priority",
      entity: inputTextEntity ?? "input_text.priority_order",
      items: [
        { key: "first", name: "First", icon: "mdi:numeric-1-box" },
        { key: "second", name: "Second", icon: "mdi:numeric-2-box" },
        { key: "third", name: "Third", icon: "mdi:numeric-3-box" },
      ],
    };
  }

  public setConfig(config: SortableListCardConfig): void {
    if (!config) {
      throw new Error("Invalid configuration");
    }
    if (!Array.isArray(config.items)) {
      throw new Error("`items` must be a list");
    }
    this._config = {
      show_handle: true,
      show_arrows: true,
      show_rank: true,
      show_state: false,
      ...config,
    };
    this._order = reconcileOrder(configKeys(this._config), this._order);
  }

  public getCardSize(): number {
    return (this._config?.items?.length ?? 3) + 1;
  }

  public override disconnectedCallback(): void {
    if (this._pendingTimer) {
      clearTimeout(this._pendingTimer);
    }
    if (this._animTimer) {
      clearTimeout(this._animTimer);
    }
    this._cancelFlip();
    super.disconnectedCallback();
  }

  protected override shouldUpdate(changed: PropertyValues<this>): boolean {
    const { entity, items = [] } = this._config ?? {};
    const entityIds = [entity, ...items.map((item) => item.entity)].filter(
      (id): id is string => id !== undefined
    );
    return cardShouldUpdate(changed, this.hass, entityIds);
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate?.(changed);
    if (!this._config || !this.hass) {
      return;
    }
    if (changed.has("hass") || changed.has("_config")) {
      this._syncFromState();
    }
  }

  private _syncFromState(): void {
    if (!this._config) {
      return;
    }
    if (this._dragging) {
      return;
    }
    const entity = this._config.entity;
    if (!entity) {
      return;
    }
    const stateObj = this.hass.states[entity];
    const cur = stateObj ? stateObj.state : "";
    if (this._pending !== null) {
      if (cur === this._pending) {
        this._clearPending();
      }
      return;
    }
    const next = resolveOrder(this._config, cur);
    if (JSON.stringify(next) !== JSON.stringify(this._order)) {
      this._snapshotPositions();
      this._order = next;
    }
  }

  private _clearPending(): void {
    this._pending = null;
    if (this._pendingTimer) {
      clearTimeout(this._pendingTimer);
      this._pendingTimer = undefined;
    }
  }

  private _cancelFlip(): void {
    this._flipAnims.forEach((anim) => anim.cancel());
    this._flipAnims = [];
  }

  private _snapshotPositions(): void {
    if (!this.hasUpdated) {
      return;
    }
    // Settle any in-flight slide first so we measure true layout positions,
    // not transformed ones — keeps rapid successive moves from compounding.
    this._cancelFlip();
    const map = new Map<string, number>();
    this.renderRoot.querySelectorAll<HTMLElement>(".row").forEach((row) => {
      const key = row.dataset.key;
      if (key) {
        map.set(key, row.getBoundingClientRect().top);
      }
    });
    this._flipPrev = map;
    this._animating = true;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has("_order") && this._flipPrev) {
      const animated = this._playFlip(this._flipPrev);
      this._flipPrev = null;
      if (animated) {
        this._scheduleAnimationEnd();
      } else {
        this._animating = false;
      }
    }
  }

  private _playFlip(prev: Map<string, number>): boolean {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return false;
    }
    let animated = false;
    this.renderRoot.querySelectorAll<HTMLElement>(".row").forEach((row) => {
      const key = row.dataset.key;
      if (!key) {
        return;
      }
      const prevTop = prev.get(key);
      if (prevTop === undefined) {
        return;
      }
      const delta = prevTop - row.getBoundingClientRect().top;
      if (!delta) {
        return;
      }
      animated = true;
      const anim = row.animate(
        [{ transform: `translateY(${delta}px)` }, { transform: "translateY(0)" }],
        { duration: FLIP_DURATION, easing: "cubic-bezier(0.2, 0, 0, 1)" }
      );
      this._flipAnims.push(anim);
    });
    return animated;
  }

  private _scheduleAnimationEnd(): void {
    if (this._animTimer) {
      clearTimeout(this._animTimer);
    }
    this._animTimer = setTimeout(() => {
      this._animating = false;
      this._animTimer = undefined;
    }, FLIP_DURATION);
  }

  private _move(from: number, to: number): void {
    if (to < 0 || to >= this._order.length || from === to) {
      return;
    }
    const arr = this._order.slice();
    const [moved] = arr.splice(from, 1);
    if (moved === undefined) {
      return;
    }
    arr.splice(to, 0, moved);
    this._snapshotPositions();
    this._order = arr;
    this._commit();
  }

  private _moveTo(from: number, pos: number): void {
    const arr = this._order.slice();
    const [moved] = arr.splice(from, 1);
    if (moved === undefined) {
      return;
    }
    let insert = pos > from ? pos - 1 : pos;
    insert = Math.max(0, Math.min(insert, arr.length));
    if (insert === from) {
      arr.splice(from, 0, moved);
      this._order = arr;
      return;
    }
    arr.splice(insert, 0, moved);
    this._snapshotPositions();
    this._order = arr;
    this._commit();
  }

  private _commit(): void {
    if (!this._config || !this.hass) {
      return;
    }
    if (this._config.entity) {
      this._pending = formatOrder(this._order, this._config.value_format ?? "csv");
      if (this._pendingTimer) {
        clearTimeout(this._pendingTimer);
      }
      this._pendingTimer = setTimeout(() => {
        this._pending = null;
        this._pendingTimer = undefined;
      }, PENDING_TIMEOUT);
    }
    const call = buildSaveCall(this._config, this._order);
    if (call) {
      // Fire-and-forget: a failed call surfaces as an unhandled rejection, and the optimistic
      // order falls back to the entity state on the first update after PENDING_TIMEOUT.
      void this.hass.callService(call.domain, call.service, call.serviceData, call.target);
    }
  }

  private _onDragStart(event: DragEvent, key: string, index: number): void {
    this._dragging = true;
    this._dragKey = key;
    this._dropPos = index;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", key);
    }
  }

  private _onDragOver(event: DragEvent, index: number): void {
    if (!this._dragging) {
      return;
    }
    event.preventDefault();
    if (!(event.currentTarget instanceof Element)) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const after = event.clientY - rect.top > rect.height / 2;
    this._dropPos = after ? index + 1 : index;
  }

  private _onDragEnd = (): void => {
    if (this._dragKey !== null && this._dropPos !== null) {
      const from = this._order.indexOf(this._dragKey);
      if (from !== -1) {
        this._moveTo(from, this._dropPos);
      }
    }
    this._dragging = false;
    this._dragKey = null;
    this._dropPos = null;
  };

  protected override render(): TemplateResult | typeof nothing {
    if (!this._config || !this.hass) {
      return nothing;
    }
    const title = this._config.title;
    const resolved = resolveItems(this.hass, this._config);
    if (!resolved.length) {
      return html`<ha-card .header=${title}>
        <div class="empty">No items configured. Add some in the card editor.</div>
      </ha-card>`;
    }
    const byKey = new Map(resolved.map((item) => [item.key, item]));
    const missingEntity =
      this._config.entity && !this.hass.states[this._config.entity] ? this._config.entity : null;
    const n = this._order.length;
    return html`
      <ha-card .header=${title}>
        ${
          missingEntity
            ? html`<div class="warning">Entity <code>${missingEntity}</code> not found.</div>`
            : nothing
        }
        <div
          class=${classMap({ list: true, dragging: this._dragging, animating: this._animating })}
        >
          ${repeat(
            this._order,
            (key) => key,
            (key, index) => this._renderRow(byKey.get(key), key, index, n)
          )}
        </div>
      </ha-card>
    `;
  }

  private _renderRow(
    item: ResolvedItem | undefined,
    key: string,
    index: number,
    total: number
  ): TemplateResult {
    const name = item?.name ?? key;
    const icon = item?.icon;
    const showHandle = this._config?.show_handle !== false;
    const showArrows = this._config?.show_arrows !== false;
    const showRank = this._config?.show_rank !== false;
    const showState = this._config?.show_state === true && item?.entity;
    const { dropBefore, dropAfter } = this._dropIndicator(index, total);
    return html`
      <div
        class=${classMap({
          row: true,
          drag: this._dragging && this._dragKey === key,
          "drop-before": dropBefore,
          "drop-after": dropAfter,
        })}
        draggable="true"
        data-key=${key}
        @dragstart=${(e: DragEvent) => this._onDragStart(e, key, index)}
        @dragover=${(e: DragEvent) => this._onDragOver(e, index)}
        @dragend=${this._onDragEnd}
        @drop=${(e: DragEvent) => e.preventDefault()}
      >
        ${showHandle ? html`<ha-icon class="handle" icon="mdi:drag-vertical"></ha-icon>` : nothing}
        ${icon ? html`<ha-icon class="ico" .icon=${icon}></ha-icon>` : nothing}
        <div class="text">
          <span class="name">${name}</span>
          ${showState ? html`<span class="secondary">${item?.state ?? ""}</span>` : nothing}
        </div>
        ${showRank ? html`<span class="rank">${index + 1}</span>` : nothing}
        ${showArrows ? this._renderArrows(index, total) : nothing}
      </div>
    `;
  }

  /** Where the drop line shows while dragging; dropping a row back onto its own place shows none. */
  private _dropIndicator(index: number, total: number) {
    const dropPos = this._dropPos;
    const dragIndex = this._dragKey !== null ? this._order.indexOf(this._dragKey) : -1;
    const noopDrop = dragIndex !== -1 && (dropPos === dragIndex || dropPos === dragIndex + 1);
    if (noopDrop || dropPos === null) {
      return { dropBefore: false, dropAfter: false };
    }
    return {
      dropBefore: dropPos < total && dropPos === index,
      dropAfter: dropPos >= total && index === total - 1,
    };
  }

  private _renderArrows(index: number, total: number): TemplateResult {
    return html`<span class="arrows">
      <ha-icon-button
        class="up"
        .disabled=${index === 0}
        label="Move up"
        @click=${() => this._move(index, index - 1)}
      >
        <ha-icon icon="mdi:chevron-up"></ha-icon>
      </ha-icon-button>
      <ha-icon-button
        class="down"
        .disabled=${index === total - 1}
        label="Move down"
        @click=${() => this._move(index, index + 1)}
      >
        <ha-icon icon="mdi:chevron-down"></ha-icon>
      </ha-icon-button>
    </span>`;
  }

  static override styles = css`
    ha-card {
      overflow: hidden;
    }

    .row {
      position: relative;
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 16px;
      cursor: grab;
      transition:
        background-color 0.1s ease,
        opacity 0.15s ease;
    }

    .row + .row {
      border-top: 1px solid var(--divider-color);
    }

    .row:hover {
      background: var(--secondary-background-color);
    }

    .list.dragging .row:hover,
    .list.animating .row:hover {
      background: transparent;
    }

    .row:active {
      cursor: grabbing;
    }

    .row.drag {
      opacity: 0.5;
    }

    .row.drop-before::before,
    .row.drop-after::after {
      content: "";
      position: absolute;
      left: 16px;
      right: 16px;
      height: 2px;
      border-radius: 2px;
      background: var(--primary-color);
    }

    .row.drop-before::before {
      top: -1px;
    }

    .row.drop-after::after {
      bottom: -1px;
    }

    .handle {
      color: var(--secondary-text-color);
      cursor: grab;
    }

    .ico {
      color: var(--state-icon-color, var(--primary-color));
      --mdc-icon-size: 24px;
    }

    .text {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }

    .name {
      color: var(--primary-text-color);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .secondary {
      color: var(--secondary-text-color);
      font-size: 0.8rem;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .rank {
      color: var(--secondary-text-color);
      font-size: 14px;
      min-width: 18px;
      text-align: center;
      font-variant-numeric: tabular-nums;
    }

    .arrows {
      display: flex;
    }

    ha-icon-button {
      --mdc-icon-button-size: 36px;
      --mdc-icon-size: 20px;
      color: var(--secondary-text-color);
    }

    .empty,
    .warning {
      padding: 16px;
      color: var(--secondary-text-color);
      font-size: 0.9rem;
    }

    .warning {
      color: var(--error-color, #f44336);
    }

    .warning code {
      font-family: var(--code-font-family, monospace);
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "sortable-list-card": SortableListCard;
  }
}

export { type SortableListItemConfig } from "./types";
export type { SortableListCardConfig };
