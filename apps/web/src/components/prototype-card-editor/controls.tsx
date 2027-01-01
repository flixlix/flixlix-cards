// PROTOTYPE: throwaway code, do not merge. Inputs that imitate Home Assistant's form fields.
import * as React from "react";

import {
  CARD_DEFAULTS,
  type CardKind,
  type Config,
  devices,
  directionNow,
  entityIds,
  entityName,
  entityReading,
  type Field,
  getIn,
  isRecord,
  type Json,
  type NodeInfo,
  type Path,
  sensorIds,
  setIn,
  suits,
  type Target,
} from "./model";

export type EditorProps = {
  kind: CardKind;
  config: Config;
  onChange: (config: Config) => void;
};

export function Icon({ icon, size = 24 }: { icon: string; size?: number }) {
  return React.createElement("ha-icon", {
    icon,
    style: { "--mdc-icon-size": `${size}px`, display: "inline-flex", flex: "none" },
  });
}

export const text = (value: unknown): string =>
  typeof value === "string" || typeof value === "number" ? String(value) : "";

const focusOnOpen = (input: HTMLInputElement | null) => input?.focus();

export function EntityPicker({
  label,
  help,
  value,
  onChange,
  kind,
  want = "any",
  plain = false,
}: {
  label: string;
  help?: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  kind: CardKind;
  want?: "main" | "percent" | "any";
  /** As the current editor's picker: every entity, without its reading. */
  plain?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const root = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const picker = root.current;
    const onFocusOut = (event: FocusEvent) => {
      if (!(event.relatedTarget instanceof Node && picker?.contains(event.relatedTarget))) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    picker?.addEventListener("focusout", onFocusOut);
    picker?.addEventListener("keydown", onKeyDown);
    return () => {
      picker?.removeEventListener("focusout", onFocusOut);
      picker?.removeEventListener("keydown", onKeyDown);
    };
  }, []);
  const matches = entityIds.filter((id) =>
    `${id} ${entityName(id)}`.toLowerCase().includes(query.toLowerCase())
  );
  const suited = plain ? matches : matches.filter(suits(kind, want));
  const others = plain ? [] : matches.filter((id) => !suits(kind, want)(id));
  const option = (id: string) => (
    <button
      type="button"
      key={id}
      className="pe-option"
      onClick={() => {
        onChange(id);
        setOpen(false);
      }}
    >
      <span>
        {entityName(id)}
        <small>{id}</small>
      </span>
      {plain ? null : <b>{entityReading(id)}</b>}
    </button>
  );
  return (
    <div className="pe-picker" ref={root}>
      <div className="pe-filled">
        <button
          type="button"
          className="pe-picker-value"
          aria-expanded={open}
          onClick={() => {
            setQuery("");
            setOpen(!open);
          }}
        >
          <small>{label}</small>
          {value ? (
            <span>
              {entityName(value)}
              {plain ? null : <b>{entityReading(value)}</b>}
            </span>
          ) : (
            <span className="pe-muted">Choose a sensor</span>
          )}
        </button>
        {value ? (
          <button
            type="button"
            className="pe-icon-button"
            aria-label={`Clear ${label}`}
            onClick={() => onChange(undefined)}
          >
            <Icon icon="mdi:close" size={18} />
          </button>
        ) : (
          <Icon icon="mdi:menu-down" />
        )}
      </div>
      {help ? <p className="pe-help">{help}</p> : null}
      {open ? (
        <div className="pe-menu">
          <input
            ref={focusOnOpen}
            aria-label="Search sensors"
            placeholder="Search sensors"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {suited.map(option)}
          {others.length > 0 && want !== "any" ? <h6>Other sensors</h6> : null}
          {others.map(option)}
          {matches.length === 0 ? <p className="pe-help">No sensor matches.</p> : null}
        </div>
      ) : null}
    </div>
  );
}

export function Toggle({
  label,
  help,
  checked,
  onChange,
}: {
  label: string;
  help?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="pe-toggle">
      <span>
        {label}
        {help ? <small>{help}</small> : null}
      </span>
      <input
        type="checkbox"
        role="switch"
        aria-checked={checked}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="pe-choice">
      <span>{label}</span>
      <fieldset aria-label={label}>
        {options.map((option) => (
          <button
            type="button"
            key={option.value}
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </fieldset>
    </div>
  );
}

const ACTIONS: [value: string, label: string][] = [
  ["", "Default (show history)"],
  ["more-info", "Show history"],
  ["toggle", "Toggle"],
  ["navigate", "Go to a dashboard"],
  ["url", "Open a link"],
  ["perform-action", "Perform an action"],
  ["none", "Do nothing"],
];

const toHex = (value: unknown) => {
  if (typeof value === "string" && value.startsWith("#")) {
    return value;
  }
  const channels: unknown[] = Array.isArray(value) ? value : [128, 128, 128];
  return `#${channels.map((channel) => Number(channel).toString(16).padStart(2, "0")).join("")}`;
};

const toRgb = (hex: string) =>
  [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));

function SelectInput({
  selector,
  current,
  onChange,
}: {
  selector: unknown;
  current: unknown;
  onChange: (value: unknown) => void;
}) {
  const options = isRecord(selector) ? selector.options : [];
  const list: unknown[] = Array.isArray(options) ? options : [];
  return (
    <select
      value={current === undefined ? "" : JSON.stringify(current)}
      onChange={(event) => {
        const next: unknown = event.target.value ? JSON.parse(event.target.value) : undefined;
        onChange(next);
      }}
    >
      {current === undefined ? <option value="">Default</option> : null}
      {list.filter(isRecord).map((option) => (
        <option key={JSON.stringify(option.value)} value={JSON.stringify(option.value)}>
          {text(option.label)}
        </option>
      ))}
    </select>
  );
}

/** The inputs drawn as Home Assistant's filled boxes: dropdowns, numbers and text. */
function FilledInput({
  field,
  label,
  help,
  value,
  fallback,
  onChange,
}: {
  field: Field;
  label: string;
  help?: string;
  value: unknown;
  fallback?: unknown;
  onChange: (value: unknown) => void;
}) {
  const { selector } = field;
  const wrap = (input: React.ReactNode) => (
    <label className="pe-field">
      <span className="pe-filled">
        <small>{label}</small>
        {input}
      </span>
      {help ? <span className="pe-help">{help}</span> : null}
    </label>
  );
  if ("select" in selector) {
    return wrap(
      <SelectInput selector={selector.select} current={value ?? fallback} onChange={onChange} />
    );
  }
  if ("ui_action" in selector) {
    return wrap(
      <select
        value={text(getIn(value, ["action"]))}
        onChange={(event) =>
          onChange(event.target.value ? { action: event.target.value } : undefined)
        }
      >
        {ACTIONS.map(([action, name]) => (
          <option key={action} value={action}>
            {name}
          </option>
        ))}
      </select>
    );
  }
  if ("number" in selector) {
    const limits = isRecord(selector.number) ? selector.number : {};
    return wrap(
      <input
        type="number"
        min={text(limits.min)}
        max={text(limits.max)}
        step={text(limits.step)}
        value={text(value)}
        placeholder="Default"
        onChange={(event) =>
          onChange(event.target.value === "" ? undefined : Number(event.target.value))
        }
      />
    );
  }
  return wrap(
    <input
      type="text"
      value={text(value)}
      placeholder={{ icon: "mdi:…", title: "None" }[field.name] ?? "Automatic"}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

export function FieldInput({
  field,
  value,
  fallback,
  onChange,
  kind,
  plain = false,
}: {
  field: Field;
  value: unknown;
  /** What the card does while the option is unset. */
  fallback?: unknown;
  onChange: (value: unknown) => void;
  kind: CardKind;
  /** The current editor's wording. */
  plain?: boolean;
}) {
  const label = plain ? field.oldLabel : field.label;
  const help = plain ? undefined : field.help;
  const { selector } = field;
  if ("entity" in selector) {
    return (
      <EntityPicker
        label={label}
        help={help}
        value={typeof value === "string" ? value : undefined}
        onChange={onChange}
        kind={kind}
        want={field.name === "state_of_charge" ? "percent" : "any"}
        plain={plain}
      />
    );
  }
  if ("boolean" in selector) {
    return (
      <Toggle
        label={label}
        help={help}
        checked={(value ?? fallback) === true}
        onChange={onChange}
      />
    );
  }
  if ("color_rgb" in selector) {
    return (
      <label className="pe-toggle">
        <span>{label}</span>
        <span className="pe-colour">
          {value === undefined ? <small>Theme colour</small> : null}
          <input
            type="color"
            value={toHex(value)}
            onChange={(event) => onChange(toRgb(event.target.value))}
          />
        </span>
      </label>
    );
  }
  return (
    <FilledInput
      field={field}
      label={label}
      help={help}
      value={value}
      fallback={fallback}
      onChange={onChange}
    />
  );
}

const CARD_PATH: Path = [];

/** Fields laid out like ha-form's grid: two columns where there is room. */
export function Fields({
  fields,
  base = CARD_PATH,
  info,
  kind,
  config,
  onChange,
  plain,
}: EditorProps & { fields: Field[]; base?: Path; info?: NodeInfo; plain?: boolean }) {
  const defaults: Json = info?.defaults ?? CARD_DEFAULTS;
  return (
    <div className="pe-fields">
      {fields.map((field) => (
        <FieldInput
          key={field.id}
          field={field}
          kind={kind}
          plain={plain}
          value={getIn(config, [...base, ...field.path])}
          fallback={plain || (info && field.path.length > 1) ? undefined : defaults[field.name]}
          onChange={(value) => onChange(setIn(config, [...base, ...field.path], value))}
        />
      ))}
    </div>
  );
}

function DirectionCheck({ target, config, onChange }: EditorProps & { target: Target }) {
  const now = directionNow(config, target);
  return now ? (
    <div className="pe-now">
      <span>
        The card reads this as <b>{now.now}</b> right now.
      </span>
      <button
        type="button"
        onClick={() =>
          onChange(setIn(config, [...target.path, "invert_state"], now.inverted ? undefined : true))
        }
      >
        No, it is {now.other}
      </button>
    </div>
  ) : null;
}

/** The node's main sensor: one or two pickers and, in words, what the card reads from it. */
export function SensorField({
  target,
  kind,
  config,
  onChange,
  check = true,
}: EditorProps & { target: Target; check?: boolean }) {
  const path = [...target.path, "entity"];
  const entity = getIn(config, path);
  const [split, setSplit] = React.useState(isRecord(entity) || (!entity && kind === "energy"));
  const names =
    target.info.key === "grid"
      ? { consumption: "Bought from the grid", production: "Sold to the grid" }
      : { consumption: "Discharged", production: "Charged" };
  const pick = (key: "consumption" | "production") => (
    <EntityPicker
      key={key}
      label={names[key]}
      kind={kind}
      want="main"
      value={text(getIn(entity, [key])) || undefined}
      onChange={(value) =>
        onChange(setIn(config, path, { ...(isRecord(entity) ? entity : {}), [key]: value }))
      }
    />
  );
  return (
    <div className="pe-sensor">
      {target.info.twoWay ? (
        <Choice
          label="Your meter has"
          value={split ? "two" : "one"}
          options={[
            { value: "one", label: "One sensor, plus and minus" },
            { value: "two", label: "Two sensors" },
          ]}
          onChange={(value) => {
            setSplit(value === "two");
            const [first] = sensorIds(config, target);
            onChange(
              setIn(config, path, value === "two" && first ? { consumption: first } : first)
            );
          }}
        />
      ) : null}
      {target.info.twoWay && split ? (
        <div className="pe-fields">
          {pick("consumption")}
          {pick("production")}
        </div>
      ) : (
        <EntityPicker
          label={target.id === "home" ? "Home sensor (optional)" : "Sensor"}
          kind={kind}
          want={target.info.key === "fossil_fuel_percentage" ? "percent" : "main"}
          value={typeof entity === "string" ? entity : undefined}
          onChange={(value) => onChange(setIn(config, path, value))}
        />
      )}
      {check ? (
        <DirectionCheck target={target} kind={kind} config={config} onChange={onChange} />
      ) : null}
    </div>
  );
}

type ZeroState = "show" | "circle" | "hide";

/** `display_zero` and `display_zero_state` as the one question they answer together. */
export function ZeroChoice({ target, config, onChange }: EditorProps & { target: Target }) {
  const read = (name: string) =>
    (getIn(config, [...target.path, name]) ?? target.info.defaults[name]) === true;
  const hasState = "display_zero_state" in target.info.defaults;
  let value: ZeroState = "show";
  if (!read("display_zero")) {
    value = "hide";
  } else if (hasState && !read("display_zero_state")) {
    value = "circle";
  }
  return (
    <Choice<ZeroState>
      label="When it reads zero"
      value={value}
      options={[
        { value: "show", label: "Show it" },
        ...(hasState ? [{ value: "circle" as const, label: "Without number" }] : []),
        { value: "hide", label: "Hide it" },
      ]}
      onChange={(next) => {
        const shown = setIn(config, [...target.path, "display_zero"], next !== "hide");
        onChange(
          hasState
            ? setIn(
                shown,
                [...target.path, "display_zero_state"],
                next === "circle" ? false : undefined
              )
            : shown
        );
      }}
    />
  );
}

/** How many of these options the config sets, for "2 changed" next to a closed section. */
export const changed = (config: Config, base: Path, fields: Field[]) =>
  fields.filter((field) => getIn(config, [...base, ...field.path]) !== undefined).length;

export const targetName = (config: Config, target: Target): string => {
  const own = text(getIn(config, [...target.path, "name"]));
  const [first] = sensorIds(config, target);
  return own || (target.info.key === "individual" && first ? entityName(first) : target.info.title);
};

export const targetIcon = (config: Config, target: Target): string =>
  text(getIn(config, [...target.path, "icon"])) || target.info.icon;

export const addDevice = (config: Config, entity: string | undefined): Config =>
  entity
    ? setIn(config, ["entities", "individual", devices(config).length], {
        entity,
        name: entityName(entity),
      })
    : config;

export function Disclosure({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <details className="pe-disclosure">
      <summary>
        <span>{title}</span>
        {aside ? <small>{aside}</small> : null}
        <Icon icon="mdi:chevron-down" />
      </summary>
      <div>{children}</div>
    </details>
  );
}

export function ButtonsEditor({ fields, ...props }: EditorProps & { fields: Field[] }) {
  const { config, onChange } = props;
  const list: unknown[] = Array.isArray(config.buttons) ? config.buttons : [];
  return (
    <div className="pe-stack">
      {list.map((button, index) => (
        <Disclosure
          // Rows have no id of their own; the prototype never reorders them.
          key={`button-${String(index)}`}
          title={text(getIn(button, ["name"])) || `Button ${index + 1}`}
        >
          <Fields {...props} fields={fields} base={["buttons", index]} />
          <button
            type="button"
            className="pe-text-button pe-danger"
            onClick={() => onChange(setIn(config, ["buttons", index], undefined))}
          >
            Remove button
          </button>
        </Disclosure>
      ))}
      <button
        type="button"
        className="pe-text-button"
        onClick={() =>
          onChange(
            setIn(config, ["buttons", list.length], {
              name: "Energy",
              icon: "mdi:lightning-bolt",
              tap_action: { action: "navigate", navigation_path: "/energy" },
            })
          )
        }
      >
        <Icon icon="mdi:plus" size={18} /> Add button
      </button>
    </div>
  );
}
