// PROTOTYPE: throwaway code, do not merge. The current editor, redrawn from its real schemas.
import localize from "@flixlix-cards/shared/i18n";
import * as React from "react";

import {
  addDevice,
  ButtonsEditor,
  type EditorProps,
  EntityPicker,
  Fields,
  Icon,
  text,
} from "./controls";
import {
  advancedSchema,
  buttonFields,
  devices,
  flatten,
  getIn,
  isRecord,
  MAIN_NODES,
  NODES,
  type Path,
  setIn,
  TITLE_FIELD,
} from "./model";

const TOP_LEVEL: string[] = [];

/** ha-form: fields in schema order, `expandable` entries as closed panels. */
function SchemaForm({
  schema,
  base,
  prefix = TOP_LEVEL,
  ...props
}: EditorProps & { schema: readonly unknown[]; base: Path; prefix?: string[] }) {
  return (
    <div className="pe-stack">
      {schema.filter(isRecord).map((entry, index) => {
        const key = `${text(entry.name)}${text(entry.title)}${String(index)}`;
        if (entry.type === "expandable") {
          const inner: unknown[] = Array.isArray(entry.schema) ? entry.schema : [];
          const name = text(entry.name);
          return (
            <details className="pe-expansion" key={key}>
              <summary>
                {text(entry.title)}
                <Icon icon="mdi:chevron-down" />
              </summary>
              <SchemaForm
                {...props}
                schema={inner}
                base={base}
                prefix={name ? [...prefix, name] : prefix}
              />
            </details>
          );
        }
        return <Fields key={key} {...props} plain base={base} fields={flatten(entry, prefix)} />;
      })}
    </div>
  );
}

const PAGES: [page: string, icon: string][] = [
  ...MAIN_NODES.filter((key) => key !== "home" && key !== "auxiliary").map(
    (key): [string, string] => [key, NODES[key].icon]
  ),
  ["home", "mdi:home"],
  ["auxiliary", "mdi:circle-multiple-outline"],
  ["individual", "mdi:dots-horizontal-circle-outline"],
  ["buttons", "mdi:gesture-tap-button"],
  ["advanced", "mdi:cog"],
];

export function VariantToday(props: EditorProps) {
  const { kind, config, onChange } = props;
  const [page, setPage] = React.useState<string>();
  const [device, setDevice] = React.useState<number>();
  if (!page) {
    return (
      <div className="pe-stack">
        <Fields {...props} plain fields={[TITLE_FIELD]} />
        {PAGES.map(([key, icon]) => (
          <button type="button" className="pe-link-row" key={key} onClick={() => setPage(key)}>
            <Icon icon={icon} />
            <span>{localize(`editor.${key}`)}</span>
            <Icon icon="mdi:chevron-right" />
          </button>
        ))}
      </div>
    );
  }
  const node = MAIN_NODES.find((key) => key === page);
  const list = devices(config);
  return (
    <div className="pe-stack">
      <div className="pe-subheader">
        <button
          type="button"
          className="pe-icon-button"
          aria-label="Back"
          onClick={() => (device === undefined ? setPage(undefined) : setDevice(undefined))}
        >
          <Icon icon="mdi:arrow-left" />
        </button>
        {localize(`editor.${page}`)}
      </div>
      {node ? (
        <SchemaForm {...props} schema={NODES[node].schema} base={["entities", node]} />
      ) : null}
      {page === "advanced" ? (
        <SchemaForm {...props} schema={advancedSchema(kind, config)} base={[]} />
      ) : null}
      {page === "buttons" ? <ButtonsEditor {...props} fields={buttonFields} /> : null}
      {page === "individual" && device !== undefined ? (
        <SchemaForm
          {...props}
          schema={NODES.individual.schema}
          base={["entities", "individual", device]}
        />
      ) : null}
      {page === "individual" && device === undefined ? (
        <>
          {list.map((entry, index) => (
            <div className="pe-device-row" key={text(getIn(entry, ["entity"])) || index}>
              <EntityPicker
                plain
                label="Entity"
                kind={kind}
                value={text(getIn(entry, ["entity"])) || undefined}
                onChange={(value) =>
                  onChange(
                    setIn(
                      config,
                      ["entities", "individual", index, ...(value ? ["entity"] : [])],
                      value
                    )
                  )
                }
              />
              <button
                type="button"
                className="pe-icon-button"
                aria-label="Edit"
                onClick={() => setDevice(index)}
              >
                <Icon icon="mdi:pencil" />
              </button>
            </div>
          ))}
          <EntityPicker
            plain
            label="Entity"
            kind={kind}
            value={undefined}
            onChange={(value) => onChange(addDevice(config, value))}
          />
        </>
      ) : null}
    </div>
  );
}
