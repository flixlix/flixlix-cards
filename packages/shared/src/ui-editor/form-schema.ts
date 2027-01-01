import localize from "@flixlix-cards/shared/i18n";

type Selector = Readonly<Record<string, unknown>>;

/** One option, drawn by ha-form as the input its selector names. */
export type FormField = {
  name: string;
  selector: Selector;
  /** Our `editor.*` translation key, when the option's own name is not the one to label it by. */
  translation_key?: string;
  /** Follows the translated label, for what reads the same in every language, e.g. "(kW)". */
  label_suffix?: string;
  /** The `editor.help.*` key of the sentence under the field. */
  help?: string;
  /** What the card does while the option is unset. */
  default?: unknown;
  required?: boolean;
};

/** Fields under a closable title or in a grid; a `name` nests their values under that key. */
export type FormGroup = {
  type: "expandable" | "grid";
  name: string;
  title?: string;
  icon?: string;
  expanded?: boolean;
  column_min_width?: string;
  schema: FormSchema;
};

export type FormSchema = readonly (FormField | FormGroup)[];

export const isGroup = (entry: FormField | FormGroup): entry is FormGroup => "schema" in entry;

const label = (name: string) => ({ translation_key: `label.${name}` });

/** A field labelled in plain words (`editor.label.*`) rather than by its option's name. */
export const plain = (field: FormField): FormField => ({ ...label(field.name), ...field });

export const toggle = (name: string, more: Partial<FormField> = {}): FormField => ({
  name,
  selector: { boolean: {} },
  ...more,
});

export const numberBox = (
  name: string,
  limits: { max: number; step: number; unit?: string },
  more: Partial<FormField> = {}
): FormField => ({
  name,
  selector: {
    number: {
      mode: "box",
      min: 0,
      max: limits.max,
      step: limits.step,
      ...(limits.unit === undefined ? {} : { unit_of_measurement: limits.unit }),
    },
  },
  ...more,
});

export const textBox = (name: string, more: Partial<FormField> = {}): FormField => ({
  name,
  selector: { text: {} },
  ...more,
});

export const entityPicker = (name: string, more: Partial<FormField> = {}): FormField => ({
  name,
  selector: { entity: {} },
  ...more,
});

export const colorPicker = (name: string, more: Partial<FormField> = {}): FormField => ({
  name,
  selector: { color_rgb: {} },
  ...more,
});

/** A dropdown; an option given as a plain string is labelled by its `editor.*` translation. */
export const dropdown = (
  name: string,
  options: readonly (string | { value: unknown; label: string })[],
  more: Partial<FormField> = {}
): FormField => ({
  name,
  selector: {
    select: {
      mode: "dropdown",
      options: options.map((option) =>
        typeof option === "string" ? { value: option, label: localize(`editor.${option}`) } : option
      ),
    },
  },
  ...more,
});

const grid = (schema: FormSchema): FormGroup[] =>
  schema.length > 0 ? [{ type: "grid", name: "", column_min_width: "200px", schema }] : [];

const isToggle = (entry: FormField | FormGroup) => !isGroup(entry) && "boolean" in entry.selector;

/**
 * Lays fields out in two columns where there is room, inputs before toggles: ha-form aligns a
 * row's cells at the top, so a toggle beside a taller input would sit off-centre.
 */
export const columns = (fields: FormSchema): FormGroup[] => [
  ...grid(fields.filter((field) => !isToggle(field))),
  ...grid(fields.filter(isToggle)),
];

/** A closed section; with a `name`, its fields are nested under that key. */
export const section = (title: string, icon: string, schema: FormSchema, name = ""): FormGroup => ({
  type: "expandable",
  name,
  title: localize(`editor.${title}`),
  icon,
  schema,
});

/** The groups a field sits in, outermost first. */
export type Ancestors = readonly FormGroup[];

/** The schema with only the fields that match, keeping the groups around them, opened. */
export const filterSchema = (
  schema: FormSchema,
  matches: (field: FormField, ancestors: Ancestors) => boolean,
  ancestors: Ancestors = []
): FormSchema =>
  schema.flatMap((entry): FormSchema => {
    if (!isGroup(entry)) {
      return matches(entry, ancestors) ? [entry] : [];
    }
    const inner = filterSchema(entry.schema, matches, [...ancestors, entry]);
    return inner.length > 0 ? [{ ...entry, expanded: true, schema: inner }] : [];
  });
