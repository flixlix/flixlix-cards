import localize from "@flixlix-cards/shared/i18n";
import { nonEmpty } from "@flixlix-cards/shared/utils/utils";
import { type HomeAssistant } from "custom-card-helpers";

/** The part of an ha-form schema entry that ha-form hands to `computeLabel` and `computeHelper`. */
export interface HaFormLabelSchema {
  name: string;
  /** Our `editor.*` translation key, for a field its name alone would label wrongly. */
  translation_key?: string;
  /** Follows the label, for what reads the same in every language, e.g. "(kW)". */
  label_suffix?: string;
  /** The `editor.help.*` key of the sentence under the field. */
  help?: string;
}

/** `value-changed` as fired by ha-form and ha-entity-picker. */
export type ValueChangedEvent<T> = CustomEvent<{ value: T }>;

const haGenericLabel = (hass: HomeAssistant | undefined, name: string) =>
  nonEmpty(hass?.localize(`ui.panel.lovelace.editor.card.generic.${name}`));

/**
 * The field's own translation key when it names one; else HA's generic card-editor translation
 * when it has one (it returns `""` otherwise), else ours.
 */
export const computeEditorLabel = (
  hass: HomeAssistant | undefined,
  schema: HaFormLabelSchema
): string => {
  const label = schema.translation_key
    ? localize(`editor.${schema.translation_key}`)
    : (haGenericLabel(hass, schema.name) ?? localize(`editor.${schema.name}`));
  return schema.label_suffix ? `${label} ${schema.label_suffix}` : label;
};

export const computeEditorHelper = (schema: HaFormLabelSchema): string | undefined =>
  schema.help ? localize(`editor.help.${schema.help}`) : undefined;
