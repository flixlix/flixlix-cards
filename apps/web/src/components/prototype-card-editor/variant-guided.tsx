// PROTOTYPE: throwaway code, do not merge.
// Design C: questions first. Setup asks one thing at a time and ends in a readable summary.
import * as React from "react";

import {
  addDevice,
  ButtonsEditor,
  Choice,
  Disclosure,
  type EditorProps,
  EntityPicker,
  Fields,
  Icon,
  SensorField,
  targetIcon,
  targetName,
  text,
  ZeroChoice,
} from "./controls";
import {
  buttonFields,
  cardGroups,
  type Config,
  devices,
  deviceTarget,
  directionNow,
  entityName,
  getIn,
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

const SOURCES: NodeKey[] = ["grid", "solar", "battery", "fossil_fuel_percentage"];
const QUESTIONS: Partial<Record<NodeKey, string>> = {
  grid: "How do you measure the grid?",
  solar: "Which sensor is your solar?",
  battery: "How do you measure the battery?",
  fossil_fuel_percentage: "Which sensor knows the grid's fossil share?",
  home: "Do you have a sensor for the whole house?",
  auxiliary: "Which sensor is the extra circle?",
};

type Step = "have" | NodeKey | "devices" | "style" | "summary" | `device-${number}`;

const sentence = (config: Config, target: Target): string => {
  const names = sensorIds(config, target).map(entityName).join(" and ");
  if (!names) {
    return target.id === "home" ? "Worked out from the other circles" : "Still needs a sensor";
  }
  const now = directionNow(config, target);
  const hidden =
    getIn(config, [...target.path, "display_zero"]) === false ? ", hidden at zero" : "";
  const unused =
    target.id === "home" && getIn(config, ["entities", "home", "override_state"]) !== true
      ? ", but the calculation is shown"
      : "";
  return `From ${names}${now ? `, now ${now.now}` : ""}${hidden}${unused}`;
};

function DirectionQuestion({ target, ...props }: EditorProps & { target: Target }) {
  const now = directionNow(props.config, target);
  if (!now) {
    return null;
  }
  const options = [now.now, now.other].toSorted();
  return (
    <fieldset className="pe-question">
      <legend>What is it doing at this moment?</legend>
      <p className="pe-help">
        Look at your inverter or meter. The card sets the direction for you.
      </p>
      <div className="pe-answers">
        {options.map((option) => (
          <button
            type="button"
            key={option}
            aria-pressed={option === now.now}
            onClick={() => {
              if (option !== now.now) {
                props.onChange(
                  setIn(
                    props.config,
                    [...target.path, "invert_state"],
                    now.inverted ? undefined : true
                  )
                );
              }
            }}
          >
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function NodeStep({ target, ...props }: EditorProps & { target: Target }) {
  const shared = { ...props, target };
  const charge = nodeFields(target.info).filter((field) => field.id === "state_of_charge");
  return (
    <>
      <SensorField {...shared} check={false} />
      <DirectionQuestion {...shared} />
      {charge.length > 0 ? (
        <Fields {...props} fields={charge} base={target.path} info={target.info} />
      ) : null}
      {target.id === "home" ? null : <ZeroChoice {...shared} />}
      <Disclosure title={`Everything else for ${targetName(props.config, target).toLowerCase()}`}>
        <Fields
          {...props}
          fields={nodeFields(target.info).filter(({ id }) => id === "name" || id === "icon")}
          base={target.path}
          info={target.info}
        />
        <NodeSections {...shared} />
      </Disclosure>
    </>
  );
}

const ROUNDING = [
  { value: "0", label: "4 kW" },
  { value: "1", label: "4.2 kW" },
  { value: "2", label: "4.20 kW" },
] as const;

function StyleStep(props: EditorProps) {
  const { kind, config, onChange } = props;
  const lines = text(getIn(config, ["display_zero_lines", "mode"])) || "show";
  const decimals = text(config.kilo_decimals) || "1";
  return (
    <>
      <Fields {...props} fields={[TITLE_FIELD]} />
      <Choice
        label="Lines with nothing flowing"
        value={lines}
        options={[
          { value: "show", label: "Keep" },
          { value: "transparency", label: "Fade" },
          { value: "hide", label: "Hide" },
        ]}
        onChange={(mode) => onChange(setIn(config, ["display_zero_lines"], { mode }))}
      />
      <Choice
        label="Round big numbers to"
        value={decimals}
        options={ROUNDING}
        onChange={(value) => onChange(setIn(config, ["kilo_decimals"], Number(value)))}
      />
      <Choice
        label="Dots"
        value={config.disable_dots === true ? "still" : "move"}
        options={[
          { value: "move", label: "Moving" },
          { value: "still", label: "None" },
        ]}
        onChange={(value) =>
          onChange(setIn(config, ["disable_dots"], value === "still" ? true : undefined))
        }
      />
      <Disclosure title="Everything else for the card">
        {cardGroups(kind, config).map((group) => (
          <section className="pe-open-section" key={group.title}>
            <h5>{group.title}</h5>
            <Fields {...props} fields={group.fields} />
          </section>
        ))}
        <h5>Buttons below the card</h5>
        <ButtonsEditor {...props} fields={buttonFields} />
      </Disclosure>
    </>
  );
}

function HaveStep({
  config,
  onChange,
  have,
  setHave,
}: EditorProps & { have: NodeKey[]; setHave: (have: NodeKey[]) => void }) {
  return (
    <div className="pe-tiles">
      {SOURCES.map(mainTarget).map((target) => {
        const on = have.includes(target.info.key);
        return (
          <button
            type="button"
            key={target.id}
            aria-pressed={on}
            onClick={() => {
              setHave(
                on ? have.filter((key) => key !== target.info.key) : [...have, target.info.key]
              );
              if (on) {
                onChange(setIn(config, target.path, undefined));
              }
            }}
          >
            <span style={{ color: target.info.color }}>
              <Icon icon={target.info.icon} size={28} />
            </span>
            <b>{target.info.title}</b>
            <small>{target.info.about}</small>
          </button>
        );
      })}
    </div>
  );
}

function DevicesStep({ kind, config, onChange }: EditorProps) {
  return (
    <>
      {devices(config).map((_, at) => (
        <div className="pe-link-row" key={`device-${String(at)}`}>
          <Icon icon={targetIcon(config, deviceTarget(at))} />
          <span>{targetName(config, deviceTarget(at))}</span>
          <button
            type="button"
            className="pe-icon-button"
            aria-label={`Remove ${targetName(config, deviceTarget(at))}`}
            onClick={() => onChange(setIn(config, ["entities", "individual", at], undefined))}
          >
            <Icon icon="mdi:close" size={18} />
          </button>
        </div>
      ))}
      <EntityPicker
        label="Add a device"
        help="Up to four fit around the home."
        kind={kind}
        want="main"
        value={undefined}
        onChange={(value) => onChange(addDevice(config, value))}
      />
    </>
  );
}

function Summary({
  config,
  have,
  onOpen,
}: {
  config: Config;
  have: NodeKey[];
  onOpen: (step: Step) => void;
}) {
  const shownNodes = [
    ...[...SOURCES, "home" as const, "auxiliary" as const].map(mainTarget),
    ...devices(config).map((_, at) => deviceTarget(at)),
  ].filter(
    (target) => target.id === "home" || isShown(config, target) || have.includes(target.info.key)
  );
  return (
    <ul className="pe-summary">
      {shownNodes.map((target) => (
        <li key={target.id}>
          <button
            type="button"
            onClick={() =>
              onOpen(
                target.info.key === "individual"
                  ? `device-${Number(target.path[2])}`
                  : target.info.key
              )
            }
          >
            <span className="pe-dot" style={{ color: target.info.color }}>
              <Icon icon={targetIcon(config, target)} size={20} />
            </span>
            <span>
              <b>{targetName(config, target)}</b>
              <small>{sentence(config, target)}</small>
            </span>
            <em>Change</em>
          </button>
        </li>
      ))}
      {(
        [
          ["have", "mdi:plus", "Add or remove a source"],
          ["devices", "mdi:power-plug", "Add or remove a device"],
          ["auxiliary", "mdi:circle-multiple-outline", "Add an extra circle"],
          ["style", "mdi:palette", "Look, numbers and buttons"],
        ] as const
      ).map(([to, icon, label]) =>
        to === "auxiliary" && isShown(config, mainTarget("auxiliary")) ? null : (
          <li key={to}>
            <button type="button" onClick={() => onOpen(to)}>
              <span className="pe-dot">
                <Icon icon={icon} size={20} />
              </span>
              <span>{label}</span>
              <Icon icon="mdi:chevron-right" />
            </button>
          </li>
        )
      )}
    </ul>
  );
}

function StepButtons({
  step,
  steps,
  setup,
  have,
  config,
  go,
}: {
  step: Step;
  steps: Step[];
  setup: boolean;
  have: NodeKey[];
  config: Config;
  go: (step: Step | undefined) => void;
}) {
  const index = steps.indexOf(step);
  // Ticking a new source after setup still has to ask for its sensor.
  const unfinished = have.find((key) => !isShown(config, mainTarget(key)));
  return (
    <div className="pe-nav">
      {setup ? (
        <>
          <button
            type="button"
            className="pe-text-button"
            disabled={index <= 0}
            onClick={() => go(steps[index - 1])}
          >
            Back
          </button>
          <button
            type="button"
            className="pe-primary"
            disabled={step === "have" && have.length === 0}
            onClick={() => go(steps[index + 1])}
          >
            {step === "style" ? "Finish" : "Next"}
          </button>
        </>
      ) : (
        <button
          type="button"
          className="pe-primary"
          onClick={() => go(step === "have" && unfinished ? unfinished : "summary")}
        >
          {step === "have" && unfinished ? "Next" : "Done"}
        </button>
      )}
    </div>
  );
}

export function VariantGuided(props: EditorProps) {
  const { config } = props;
  const [have, setHave] = React.useState<NodeKey[]>(() =>
    SOURCES.filter((key) => isShown(config, mainTarget(key)))
  );
  // A card that already has circles opens on its summary.
  const [step, setStep] = React.useState<Step>(have.length > 0 ? "summary" : "have");
  const [setup, setSetup] = React.useState(have.length === 0);
  const steps: Step[] = [
    "have",
    ...SOURCES.filter((key) => have.includes(key)),
    "devices",
    "style",
    "summary",
  ];
  const index = steps.indexOf(step);
  const go = (next: Step | undefined) => {
    if (next === "summary") {
      setSetup(false);
    }
    setStep(next ?? "summary");
  };
  const device = step.startsWith("device-") ? deviceTarget(Number(step.slice(7))) : undefined;
  const node = device ?? (isNodeKey(step) ? mainTarget(step) : undefined);

  let title = "Your card";
  let body: React.ReactNode;
  if (step === "have") {
    title = "What do you have at home?";
    body = <HaveStep {...props} have={have} setHave={setHave} />;
  } else if (step === "devices") {
    title = "Anything you want to see on its own?";
    body = <DevicesStep {...props} />;
  } else if (step === "style") {
    title = "How should it look?";
    body = <StyleStep {...props} />;
  } else if (node) {
    title = QUESTIONS[node.info.key] ?? targetName(config, node);
    body = <NodeStep key={node.id} {...props} target={node} />;
  } else {
    body = <Summary config={config} have={have} onOpen={setStep} />;
  }

  return (
    <div className="pe-stack">
      {setup ? (
        <div className="pe-progress" aria-label={`Step ${index + 1} of ${steps.length - 1}`}>
          {steps.slice(0, -1).map((key, at) => (
            <i key={key} data-done={at <= index || undefined} />
          ))}
        </div>
      ) : null}
      <h3>{title}</h3>
      {body}
      {step === "summary" ? null : (
        <StepButtons step={step} steps={steps} setup={setup} have={have} config={config} go={go} />
      )}
    </div>
  );
}
