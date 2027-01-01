import localize from "@flixlix-cards/shared/i18n";
import { type Ancestors, filterSchema, type FormField, type FormSchema } from "../form-schema";

/** Whether a text holds the query, whatever its case. */
export const found = (query: string, ...texts: (string | undefined)[]): boolean =>
  texts.join(" ").toLowerCase().includes(query.trim().toLowerCase());

/**
 * The fields a query finds: by the label and help they show, the section they are in, or the
 * option's own name in YAML and in the docs.
 */
export const searchSchema = (
  schema: FormSchema,
  query: string,
  shownText: (field: FormField) => string
): FormSchema =>
  filterSchema(schema, (field: FormField, ancestors: Ancestors) =>
    found(
      query,
      shownText(field),
      field.name,
      localize(`editor.${field.name}`),
      ...ancestors.map(({ title }) => title)
    )
  );
