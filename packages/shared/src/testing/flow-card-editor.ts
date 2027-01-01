import { type FlowCardPlusConfig } from "@flixlix-cards/shared/types";
import { type HomeAssistant } from "custom-card-helpers";
import { LitElement } from "lit";

/** Drives a flow card's visual editor the way Home Assistant and its ha-form do. */

type Editor = LitElement & { hass: HomeAssistant; setConfig: (config: never) => void };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function query(root: Element, selector: string): HTMLElement {
  const element = (root.shadowRoot ?? root).querySelector<HTMLElement>(selector);
  if (!element) {
    throw new Error(`${selector} not rendered`);
  }
  return element;
}

export async function rendered(root: Element, selector: string): Promise<HTMLElement> {
  const element = query(root, selector);
  if (element instanceof LitElement) {
    await element.updateComplete;
  }
  return element;
}

/** Field names of a form by their path, e.g. `secondary_info.decimals`. */
export function fieldPaths(schema: unknown, prefix = ""): string[] {
  if (!Array.isArray(schema)) {
    return [];
  }
  return schema.filter(isRecord).flatMap((entry) => {
    const name = typeof entry.name === "string" ? entry.name : "";
    const path = [prefix, name].filter(Boolean).join(".");
    return "schema" in entry ? fieldPaths(entry.schema, path) : [path];
  });
}

const property = (element: Element, name: string): unknown => Reflect.get(element, name);

export const formData = (form: Element): Record<string, unknown> => {
  const data = property(form, "data");
  return isRecord(data) ? data : {};
};

/** Every option shown under a part of the editor. */
export const shownOptions = (editor: Element, scope: string): string[] =>
  [...query(editor, scope).querySelectorAll<HTMLElement>(".field")].flatMap(
    ({ dataset }) => dataset.option ?? []
  );

/** The form under a part of the editor that holds an option. */
export function formWith(editor: Element, scope: string, option: string): Element {
  const form = [...(editor.shadowRoot?.querySelectorAll(`${scope} ha-form`.trim()) ?? [])].find(
    (candidate) => fieldPaths(property(candidate, "schema")).includes(option)
  );
  if (!form) {
    throw new Error(`no form with ${option} in ${scope}`);
  }
  return form;
}

/** Reports a change as ha-form does: with the whole value it was given, changes applied. */
export const change = (form: Element, changes: Record<string, unknown>): void => {
  form.dispatchEvent(
    new CustomEvent("value-changed", { detail: { value: { ...formData(form), ...changes } } })
  );
};

/** jsdom draws nothing, so it has nothing to scroll. */
const ignoreScrolling = (): void => {
  if (!("scrollIntoView" in Element.prototype)) {
    Object.defineProperty(Element.prototype, "scrollIntoView", { value: () => undefined });
  }
};

/** Mounts an editor and, like Home Assistant, feeds every config it writes back in. */
export async function mountFlowCardEditor<T extends FlowCardPlusConfig>(
  editor: Editor & { setConfig: (config: T) => void },
  hass: HomeAssistant,
  config: T
) {
  ignoreScrolling();
  let written: T | undefined;
  editor.hass = hass;
  editor.setConfig(config);
  editor.addEventListener("config-changed", (ev: Event) => {
    if (ev instanceof CustomEvent) {
      const { config: next } = ev.detail as { config: T };
      written = next;
      editor.setConfig(next);
    }
  });
  document.body.append(editor);
  await editor.updateComplete;
  const click = async (selector: string) => {
    query(editor, selector).click();
    await editor.updateComplete;
  };
  const search = async (text: string) => {
    change(formWith(editor, "", "find_option"), { find_option: text });
    await editor.updateComplete;
  };
  return { editor, click, search, lastConfig: () => written };
}
