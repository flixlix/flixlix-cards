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
  /** The options a field that lives in the form only writes, also found by their names. */
  writes?: readonly string[];
  required?: boolean;
};

/** Fields under a closable title or in a grid; a `name` nests their values under that key. */
export type FormGroup = {
  type: "expandable" | "grid";
  name: string;
  title?: string;
  icon?: string;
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

/** What can hold a number to read, so a picker does not list every light and automation. */
export const SENSOR_DOMAINS = ["sensor", "input_number", "number", "counter"];

export const entityPicker = (name: string, more: Partial<FormField> = {}): FormField => ({
  name,
  selector: { entity: {} },
  ...more,
});

/** A picker for what a node reads. */
export const sensorPicker = (name: string, more: Partial<FormField> = {}): FormField => ({
  name,
  selector: { entity: { filter: { domain: SENSOR_DOMAINS } } },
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
  schema.length > 0 ? [{ type: "grid", name: "", schema }] : [];

export const isToggle = (entry: FormField | FormGroup): boolean =>
  !isGroup(entry) && "boolean" in entry.selector;

export const isColor = ({ selector }: FormField): boolean => "color_rgb" in selector;

const isRow = (entry: FormField | FormGroup): boolean =>
  !isGroup(entry) && (isColor(entry) || isToggle(entry));

/** Lays fields out in two columns where there is room, colors and toggles in rows at the end. */
export const columns = (fields: FormSchema): FormGroup[] =>
  grid([...fields.filter((field) => !isRow(field)), ...fields.filter(isRow)]);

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

/** Where an option is in the config: the groups with a name, then its own. */
export const optionPath = ({ name }: FormField, ancestors: Ancestors): string[] => [
  ...ancestors.map((group) => group.name).filter(Boolean),
  name,
];

/** Names a section by the titles on the way to it. */
export const sectionPath = (ancestors: Ancestors): string =>
  ancestors.flatMap(({ title }) => title ?? []).join("/");

/** Every option of a schema with the groups it sits in. */
export const optionsIn = (
  schema: FormSchema,
  ancestors: Ancestors = []
): { field: FormField; ancestors: Ancestors }[] =>
  schema.flatMap((entry) =>
    isGroup(entry) ? optionsIn(entry.schema, [...ancestors, entry]) : [{ field: entry, ancestors }]
  );

/** The fields that match, without the sections around them. */
export const looseFields = (
  schema: FormSchema,
  matches: (field: FormField) => boolean
): FormSchema =>
  schema.flatMap((entry): FormSchema => {
    if (!isGroup(entry)) {
      return matches(entry) ? [entry] : [];
    }
    const inner = looseFields(entry.schema, matches);
    return entry.name && inner.length > 0 ? [{ ...entry, type: "grid", schema: inner }] : inner;
  });
