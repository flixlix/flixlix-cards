// PROTOTYPE: throwaway code, do not merge.
// Design B: a small map of the card is the menu. Pick a circle, edit it right below.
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
  type Group,
  isNodeKey,
  isShown,
  mainTarget,
  nodeFields,
  type NodeKey,
  sensorIds,
  setIn,
  type Target,
  TITLE_FIELD,
} from "./model";
import { NodeSections } from "./node-sections";

/** Column and row of each circle, as the card places them. */
const PLACES: Record<Exclude<NodeKey, "individual">, [column: number, row: number]> = {
  fossil_fuel_percentage: [0, 0],
  solar: [1, 0],
  grid: [0, 1],
  home: [2, 1],
  auxiliary: [0, 2],
  battery: [1, 2],
};
const DEVICE_PLACES: [column: number, row: number][] = [
  [2, 0],
  [2, 2],
  [3, 0],
  [3, 2],
];

const WIRES: [NodeKey, NodeKey][] = [
  ["grid", "home"],
  ["solar", "home"],
  ["battery", "home"],
  ["solar", "grid"],
  ["battery", "grid"],
  ["solar", "battery"],
  ["fossil_fuel_percentage", "grid"],
];

type Tab = "sensor" | "look" | "zero" | "more";
const TABS: { value: Tab; label: string }[] = [
  { value: "sensor", label: "Sensor" },
  { value: "look", label: "Look" },
  { value: "zero", label: "At zero" },
  { value: "more", label: "More" },
];
const TAB_GROUPS: Record<Tab, Group[]> = {
  sensor: ["sensor", "charge"],
  look: ["look", "colors"],
  zero: ["zero"],
  more: ["info", "outage", "tap"],
};

function Inspector({ target, ...props }: EditorProps & { target: Target }) {
  const { config, onChange } = props;
  const [tab, setTab] = React.useState<Tab>("sensor");
  const shared = { ...props, target };
  return (
    <div className="pe-inspector">
      <header>
        <span>
          <b>{targetName(config, target)}</b>
          <small>{target.info.about}</small>
        </span>
        {target.id !== "home" && isShown(config, target) ? (
          <button
            type="button"
            className="pe-text-button pe-danger"
            onClick={() => onChange(setIn(config, target.path, undefined))}
          >
            Remove
          </button>
        ) : null}
      </header>
      <div className="pe-tabs" role="tablist">
        {TABS.map(({ value, label }) => (
          <button
            type="button"
            role="tab"
            key={value}
            aria-selected={tab === value}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="pe-stack" role="tabpanel">
        {tab === "sensor" ? <SensorField {...shared} /> : null}
        {tab === "look" ? (
          <Fields
            {...props}
            fields={nodeFields(target.info).filter(({ id }) => id === "name" || id === "icon")}
            base={target.path}
            info={target.info}
          />
        ) : null}
        {tab === "zero" && target.id !== "home" ? <ZeroChoice {...shared} /> : null}
        <NodeSections {...shared} groups={TAB_GROUPS[tab]} open={tab !== "more"} />
      </div>
    </div>
  );
}

export function VariantDiagram(props: EditorProps) {
  const { kind, config, onChange } = props;
  const [selected, setSelected] = React.useState<string>();
  const list = devices(config);
  const main = Object.entries(PLACES).flatMap(([key, place]) =>
    isNodeKey(key) ? [{ target: mainTarget(key), place }] : []
  );
  const placed = DEVICE_PLACES.slice(0, Math.min(list.length + 1, 4)).map((place, index) => ({
    target: deviceTarget(index),
    place,
  }));
  const columns = placed.length > 2 ? 4 : 3;
  const centre = ([column, row]: [number, number]) => ({
    x: ((column + 0.5) * 100) / columns,
    y: 14 + row * 32.5,
  });
  const extra = list.slice(4).map((_, index) => deviceTarget(index + 4));
  const target =
    [...main, ...placed].find((entry) => entry.target.id === selected)?.target ??
    extra.find((entry) => entry.id === selected);
  const newDevice = target?.info.key === "individual" && !isShown(config, target);
  const wires = [
    ...WIRES.map(([from, to]) => [mainTarget(from), mainTarget(to)] as const),
    ...placed.map(({ target: device }) => [device, mainTarget("home")] as const),
  ].filter((ends) => ends.every((end) => isShown(config, end)));
  const placeOf = (id: string) =>
    centre([...main, ...placed].find((entry) => entry.target.id === id)?.place ?? [0, 0]);
  return (
    <div className="pe-stack">
      <div className="pe-map">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {wires.map(([from, to]) => {
            const a = placeOf(from.id);
            const b = placeOf(to.id);
            return (
              <line
                key={`${from.id}-${to.id}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                style={{ stroke: from.info.color }}
              />
            );
          })}
        </svg>
        {[...main, ...placed].map(({ target: node, place }) => {
          const shown = isShown(config, node);
          const { x, y } = centre(place);
          const [first] = sensorIds(config, node);
          const name =
            shown || node.info.key !== "individual" ? targetName(config, node) : "Add device";
          return (
            <button
              type="button"
              key={node.id}
              className="pe-circle"
              data-empty={!shown || undefined}
              aria-pressed={selected === node.id}
              aria-label={shown ? name : `Add ${name}`}
              style={{ left: `${x}%`, top: `${y}%`, color: node.info.color }}
              onClick={() => setSelected(selected === node.id ? undefined : node.id)}
            >
              <span>
                <Icon icon={shown ? targetIcon(config, node) : "mdi:plus"} size={20} />
                {shown && first ? <b>{entityReading(first)}</b> : null}
              </span>
              <small>{name}</small>
            </button>
          );
        })}
      </div>
      {extra.length > 0 ? (
        <div className="pe-chips">
          {extra.map((device) => (
            <button
              type="button"
              key={device.id}
              aria-pressed={selected === device.id}
              onClick={() => setSelected(device.id)}
            >
              {targetName(config, device)}
            </button>
          ))}
        </div>
      ) : null}
      {newDevice ? (
        <div className="pe-inspector">
          <header>
            <span>
              <b>Add a device</b>
              <small>{target.info.about}</small>
            </span>
          </header>
          <EntityPicker
            label="Sensor"
            kind={kind}
            want="main"
            value={undefined}
            onChange={(value) => onChange(addDevice(config, value))}
          />
        </div>
      ) : null}
      {target && !newDevice ? <Inspector key={target.id} {...props} target={target} /> : null}
      {target ? (
        <button type="button" className="pe-text-button" onClick={() => setSelected(undefined)}>
          <Icon icon="mdi:arrow-left" size={18} /> Settings for the whole card
        </button>
      ) : (
        <div className="pe-inspector">
          <header>
            <span>
              <b>Whole card</b>
              <small>Pick a circle above to change only that one.</small>
            </span>
          </header>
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
        </div>
      )}
    </div>
  );
}
