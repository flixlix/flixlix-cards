import { type ReactiveController, type ReactiveControllerHost } from "lit";
// The default sortablejs build mounts the AutoScroll and OnSpill plugins.
import SortableJs, { type SortableEvent } from "sortablejs";

type Host = ReactiveControllerHost & { shadowRoot: ShadowRoot | null };

/** Moves one entry of a list, leaving the rest in order. */
export const moved = <T>(list: readonly T[], from: number, to: number): T[] => {
  const rest = list.filter((_, index) => index !== from);
  return [...rest.slice(0, to), ...list.slice(from, from + 1), ...rest.slice(to)];
};

/** Lets the rows of a list in the host's shadow root be dragged by their `.handle`. */
export class SortableRows implements ReactiveController {
  private _sortable?: SortableJs;

  /** Keeps the dragged row's DOM slot, so lit finds every row where it rendered it. */
  private _dragPlaceholder?: Comment;

  constructor(
    private readonly _host: Host,
    private readonly _listSelector: string,
    private readonly _onMove: (from: number, to: number) => void
  ) {
    _host.addController(this);
  }

  /** The list element is re-created whenever the host leaves the list and comes back to it. */
  hostUpdated(): void {
    const list = this._host.shadowRoot?.querySelector<HTMLElement>(this._listSelector) ?? undefined;
    if (this._sortable?.el === list) {
      return;
    }
    this._sortable?.destroy();
    this._sortable = list ? this._sortableOn(list) : undefined;
  }

  hostDisconnected(): void {
    this._sortable?.destroy();
    this._sortable = undefined;
  }

  private _sortableOn(list: HTMLElement): SortableJs {
    return new SortableJs(list, {
      animation: 150,
      fallbackClass: "sortable-fallback",
      handle: ".handle",
      onChoose: (evt: SortableEvent) => {
        this._dragPlaceholder = document.createComment("sort-placeholder");
        evt.item.after(this._dragPlaceholder);
      },
      onEnd: (evt: SortableEvent) => {
        this._dragPlaceholder?.replaceWith(evt.item);
        this._dragPlaceholder = undefined;
        if (
          evt.oldIndex !== undefined &&
          evt.newIndex !== undefined &&
          evt.oldIndex !== evt.newIndex
        ) {
          this._onMove(evt.oldIndex, evt.newIndex);
        }
      },
    });
  }
}
