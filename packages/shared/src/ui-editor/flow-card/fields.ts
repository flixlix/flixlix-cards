import { type HomeAssistant } from "custom-card-helpers";
import { css, html, nothing } from "lit";
import {
  type Ancestors,
  type FormField,
  type FormGroup,
  type FormSchema,
  isColor,
  isGroup,
  isToggle,
  optionPath,
  sectionPath,
} from "../form-schema";
import { computeEditorHelper, computeEditorLabel, type ValueChangedEvent } from "../ha-form";
import { colorFieldHtml } from "./color-field";

/**
 * Draws a form schema with one ha-form per option. The layout around the options is ours, since
 * ha-form keeps its own, uneven gaps between fields and has no way to open one of its sections.
 */

type FormValue = Record<string, unknown>;

const isRecord = (value: unknown): value is FormValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export type Fields = {
  hass: HomeAssistant;
  /** What the options are shown with. */
  data: FormValue;
  /** What the config holds itself, which the closed sections sum up. */
  config: FormValue;
  schema: FormSchema;
  onChange: (value: FormValue) => void;
  isOpen: (section: string) => boolean;
  onOpen: (section: string, open: boolean) => void;
};

const valueAt = (data: unknown, path: readonly string[]): unknown =>
  path.reduce<unknown>((value, key) => (isRecord(value) ? value[key] : undefined), data);

/** The value with one option set, or dropped along with a group it leaves empty. */
const withValueAt = (data: FormValue, [key = "", ...rest]: string[], value: unknown): FormValue => {
  const inner = data[key];
  const next = rest.length > 0 ? withValueAt(isRecord(inner) ? inner : {}, rest, value) : value;
  const { [key]: _previous, ...others } = data;
  const empty = next === undefined || (rest.length > 0 && Object.keys(next ?? {}).length === 0);
  return empty ? others : { ...data, [key]: next };
};

const isSet = (config: FormValue, field: FormField, ancestors: Ancestors): boolean => {
  const path = optionPath(field, ancestors);
  return (field.writes?.map((name) => [name]) ?? [path]).some((option) => {
    const value = valueAt(config, option);
    return value !== undefined && value !== "";
  });
};

/** A dropdown has no placeholder, so its default is shown as its value, with nothing to clear. */
const shownDefault = (field: FormField, { data, config }: Fields, path: string[]) =>
  "select" in field.selector && field.default !== undefined && valueAt(config, path) === undefined
    ? {
        field: { ...field, required: true },
        data: valueAt(data, path) === undefined ? withValueAt(data, path, field.default) : data,
      }
    : { field, data };

const fieldHtml = (fields: Fields, field: FormField, ancestors: Ancestors) => {
  const { hass, data, onChange } = fields;
  const path = optionPath(field, ancestors);
  if (isColor(field)) {
    return html`<div class="field wide color" data-option=${path.join(".")} tabindex="-1">
      ${colorFieldHtml({
        hass,
        label: computeEditorLabel(hass, field),
        color: valueAt(data, path),
        onChange: (color) => onChange(withValueAt(data, path, color)),
      })}
    </div>`;
  }
  const shown = shownDefault(field, fields, path);
  const schema = ancestors.reduceRight<FormSchema>(
    (inner, { name }) => (name ? [{ type: "grid", name, schema: inner }] : inner),
    [shown.field]
  );
  return html`<div
    class="field ${isToggle(field) ? "wide toggle" : ""} ${field.help ? "helped" : ""}"
    data-option=${path.join(".")}
    tabindex="-1"
  >
    <ha-form
      .hass=${hass}
      .data=${shown.data}
      .schema=${schema}
      .computeLabel=${(entry: FormField) => computeEditorLabel(hass, entry)}
      .computeHelper=${computeEditorHelper}
      @value-changed=${(ev: ValueChangedEvent<FormValue>) => {
        ev.stopPropagation();
        onChange(ev.detail.value);
      }}
    ></ha-form>
  </div>`;
};

/** The options a closed section has set, by their labels. */
const summary = (
  { hass, config }: Pick<Fields, "hass" | "config">,
  schema: FormSchema,
  ancestors: Ancestors
): string => {
  const labels = schema.flatMap((entry): string[] => {
    if (isGroup(entry)) {
      return [summary({ hass, config }, entry.schema, [...ancestors, entry])];
    }
    return isSet(config, entry, ancestors) ? [computeEditorLabel(hass, entry)] : [];
  });
  return labels.filter(Boolean).join(", ");
};

const sectionHtml = (fields: Fields, group: FormGroup, ancestors: Ancestors) => {
  const inner = [...ancestors, group];
  const path = sectionPath(inner);
  const open = fields.isOpen(path);
  return html`<ha-expansion-panel
    class="section"
    data-section=${path}
    .header=${group.title}
    .secondary=${open ? "" : summary(fields, group.schema, inner)}
    .expanded=${open}
    @expanded-changed=${(ev: CustomEvent<{ expanded: boolean }>) => {
      ev.stopPropagation();
      fields.onOpen(path, ev.detail.expanded);
    }}
  >
    <ha-icon slot="leading-icon" .icon=${group.icon}></ha-icon>
    <div class="section-fields">${entriesHtml(fields, group.schema, inner)}</div>
  </ha-expansion-panel>`;
};

const entriesHtml = (fields: Fields, schema: FormSchema, ancestors: Ancestors): unknown[] =>
  schema.map((entry) => {
    if (!isGroup(entry)) {
      return fieldHtml(fields, entry, ancestors);
    }
    return entry.type === "expandable"
      ? sectionHtml(fields, entry, ancestors)
      : html`<div class="columns">
          ${entriesHtml(fields, entry.schema, [...ancestors, entry])}
        </div>`;
  });

const isSection = (entry: FormField | FormGroup): boolean =>
  isGroup(entry) && entry.type === "expandable";

/** The loose options of a schema, then its sections as a list. */
export const fieldsHtml = (fields: Fields) => {
  const loose = fields.schema.filter((entry) => !isSection(entry));
  const sections = fields.schema.filter(isSection);
  return html`
    ${loose.length > 0 ? html`<div class="fields">${entriesHtml(fields, loose, [])}</div>` : nothing}
    ${
      sections.length > 0
        ? html`<div class="sections">${entriesHtml(fields, sections, [])}</div>`
        : nothing
    }
  `;
};

export const fieldsStyles = css`
  .fields,
  .section-fields {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .section-fields {
    padding: 8px 4px 16px;
  }

  .columns {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr));
    gap: 16px 8px;
  }

  .field {
    min-width: 0;
    border-radius: 8px;
    outline: none;
  }

  .field.wide {
    grid-column: 1 / -1;
  }

  /* toggles and colors are rows already, with their own height */
  .field.wide + .field.wide {
    margin-top: -16px;
  }

  /* Home Assistant leaves the room of a toggle's row below it */
  .field.toggle {
    padding-top: 10px;
  }

  .field.toggle ha-form {
    margin-bottom: -20px;
  }

  .field.toggle.helped ha-form {
    margin-bottom: 0;
  }

  .field.revealed {
    animation: revealed 1.6s ease-out;
  }

  @keyframes revealed {
    0%,
    40% {
      box-shadow:
        0 0 0 4px var(--card-background-color, #fff),
        0 0 0 6px var(--primary-color);
    }
    100% {
      box-shadow: 0 0 0 4px transparent;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .field.revealed {
      animation-timing-function: step-end;
    }
  }

  .section {
    display: block;
    border-top: 1px solid var(--divider-color, #e0e0e0);
    --expansion-panel-summary-padding: 0 4px;
    --expansion-panel-content-padding: 0;
    --ha-card-border-radius: 0;
  }

  .section > [slot="leading-icon"] {
    color: var(--secondary-text-color);
  }
`;
