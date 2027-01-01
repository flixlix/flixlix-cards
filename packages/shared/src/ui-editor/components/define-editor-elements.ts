import { ButtonsEditor } from "./buttons-editor";
import { LinkSubpage } from "./link-subpage";
import { SubpageHeader } from "./subpage-header";

const editorElements: Record<string, CustomElementConstructor> = {
  "buttons-editor": ButtonsEditor,
  "link-subpage": LinkSubpage,
  // releases before it took `header` defined `subpage-header`, which translates its own title
  "flixlix-subpage-header": SubpageHeader,
};

/** Both flow cards ship these elements, so whichever card loads second must skip them. */
export function defineEditorElements(): void {
  for (const [tag, element] of Object.entries(editorElements)) {
    if (!customElements.get(tag)) {
      customElements.define(tag, element);
    }
  }
}
