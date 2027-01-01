// PROTOTYPE: throwaway code, do not merge.
// Design A: no subpages. Every circle is a row that opens in place; search reaches every option.
import * as React from "react";

import {
  addDevice,
  ButtonsEditor,
  Disclosure,
  type EditorProps,
  EntityPicker,
  Fields,
  Icon,
  SensorField,
  targetIcon,
  targetName,
  ZeroChoice,
} from "./controls";
import {
  buttonFields,
  cardGroups,
  devices,
  deviceTarget,
  entityReading,
  type Field,
  GROUP_TITLES,
  isShown,
  MAIN_NODES,
  mainTarget,
  nodeFields,
  type NodeKey,
  sensorIds,
  setIn,
  type Target,
  TITLE_FIELD,
} from "./model";
import { NodeSections } from "./node-sections";

const named = (target: Target, name: string): Field[] =>
  nodeFields(target.info).filter((field) => field.id === name);

const withSecondLineLabel = (field: Field): Field =>
  field.group === "info" ? { ...field, label: `Second line: ${field.label}` } : field;

function SearchResults({ query, ...props }: EditorProps & { query: string }) {
  const matches = (field: Field) =>
    `${field.label} ${field.oldLabel} ${field.help ?? ""} ${field.id} ${GROUP_TITLES[field.group]}`
      .toLowerCase()
      .includes(query.toLowerCase());
  const targets = [
    ...MAIN_NODES.map(mainTarget).filter((target) => isShown(props.config, target)),
    ...devices(props.config).map((_, index) => deviceTarget(index)),
  ];
  const sections = [
    {
      title: "Card",
      target: undefined,
      fields: cardGroups(props.kind, props.config)
        .flatMap((group) => group.fields)
        .filter(matches),
    },
    ...targets.map((target) => ({
      title: targetName(props.config, target),
      target,
      fields: nodeFields(target.info).filter(matches).map(withSecondLineLabel),
    })),
  ].filter((section) => section.fields.length > 0);
  if (sections.length === 0) {
    return <p className="pe-help">No option matches “{query}”.</p>;
  }
  return (
    <>
      {sections.map(({ title, target, fields }) => (
        <section className="pe-open-section" key={target?.id ?? "card"}>
          <h5>{title}</h5>
          <Fields {...props} fields={fields} base={target?.path} info={target?.info} />
        </section>
      ))}
    </>
  );
}

function NodeRow({
  target,
  open,
  onToggle,
  ...props
}: EditorProps & { target: Target; open: boolean; onToggle: () => void }) {
  const { config, onChange } = props;
  const readings = sensorIds(config, target).map(entityReading).join(" / ");
  return (
    <li className="pe-node" data-open={open || undefined}>
      <button type="button" className="pe-node-head" aria-expanded={open} onClick={onToggle}>
        <span className="pe-dot" style={{ color: target.info.color }}>
          <Icon icon={targetIcon(config, target)} size={20} />
        </span>
        <span className="pe-node-name">{targetName(config, target)}</span>
        <span className="pe-node-reading">
          {readings || (target.id === "home" ? "Calculated" : "Needs a sensor")}
        </span>
        <Icon icon={open ? "mdi:chevron-up" : "mdi:chevron-down"} />
      </button>
      {open ? (
        <div className="pe-node-body">
          <SensorField {...props} target={target} />
          <div className="pe-fields">
            {["name", "icon"].map((name) => (
              <Fields
                key={name}
                {...props}
                fields={named(target, name)}
                base={target.path}
                info={target.info}
              />
            ))}
          </div>
          {target.id === "home" ? null : <ZeroChoice {...props} target={target} />}
          <div>
            <NodeSections {...props} target={target} />
          </div>
          {target.id === "home" ? null : (
            <button
              type="button"
              className="pe-text-button pe-danger"
              onClick={() => onChange(setIn(config, target.path, undefined))}
            >
              Remove from the card
            </button>
          )}
        </div>
      ) : null}
    </li>
  );
}

export function VariantOnePage(props: EditorProps) {
  const { kind, config, onChange } = props;
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState<string>();
  const [adding, setAdding] = React.useState<NodeKey[]>([]);
  const main = MAIN_NODES.map(mainTarget);
  const rows = main.filter(
    (target) => target.id === "home" || isShown(config, target) || adding.includes(target.info.key)
  );
  const missing = main.filter((target) => !rows.includes(target));
  const row = (target: Target) => (
    <NodeRow
      key={target.id}
      {...props}
      target={target}
      open={open === target.id}
      onToggle={() => setOpen(open === target.id ? undefined : target.id)}
    />
  );
  return (
    <div className="pe-stack">
      <label className="pe-search">
        <Icon icon="mdi:magnify" size={20} />
        <input
          type="search"
          aria-label="Find an option"
          placeholder="Find an option, such as decimals"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {query ? (
        <SearchResults {...props} query={query} />
      ) : (
        <>
          <h4>Circles</h4>
          <ul className="pe-nodes">{rows.map(row)}</ul>
          {missing.length > 0 ? (
            <div className="pe-chips">
              {missing.map((target) => (
                <button
                  type="button"
                  key={target.id}
                  onClick={() => {
                    setAdding([...adding, target.info.key]);
                    setOpen(target.id);
                  }}
                >
                  <Icon icon="mdi:plus" size={16} /> {target.info.title}
                </button>
              ))}
            </div>
          ) : null}
          <h4>Devices</h4>
          {devices(config).length > 0 ? (
            <ul className="pe-nodes">
              {devices(config).map((_, index) => row(deviceTarget(index)))}
            </ul>
          ) : null}
          <EntityPicker
            label="Add a device"
            kind={kind}
            want="main"
            value={undefined}
            onChange={(value) => onChange(addDevice(config, value))}
          />
          <h4>Card</h4>
          <Fields {...props} fields={[TITLE_FIELD]} />
          <div>
            {cardGroups(kind, config).map((group) => (
              <Disclosure key={group.title} title={group.title}>
                <Fields {...props} fields={group.fields} />
              </Disclosure>
            ))}
            <Disclosure title="Buttons below the card">
              <ButtonsEditor {...props} fields={buttonFields} />
            </Disclosure>
          </div>
        </>
      )}
    </div>
  );
}
