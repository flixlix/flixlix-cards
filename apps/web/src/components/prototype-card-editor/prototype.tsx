// PROTOTYPE: throwaway code, do not merge.
// Three designs for the power and energy card editors next to today's, switchable with ?variant=.
import { defineHaElements, haDashboardStyle } from "@flixlix-cards/shared/preview/ha-elements";
import * as React from "react";
import { stringify } from "yaml";

import { CardPreview } from "@/components/card-preview";
import { Choice, type EditorProps, Icon } from "./controls";
import {
  type CardKind,
  type Config,
  isShown,
  mainTarget,
  type StartKey,
  startConfig,
  STARTS,
  STATES,
} from "./model";
import styles from "./prototype.css?inline";
import { VariantDiagram } from "./variant-diagram";
import { VariantGuided } from "./variant-guided";
import { VariantOnePage } from "./variant-one-page";
import { VariantToday } from "./variant-today";

// The icons are used before the card preview, which also defines them, has loaded.
defineHaElements();

type VariantKey = "today" | "a" | "b" | "c";
type View = VariantKey | "all";

const VARIANTS: {
  key: VariantKey;
  name: string;
  Editor: React.ComponentType<EditorProps>;
  better: string;
  cost: string;
}[] = [
  {
    key: "today",
    name: "Today",
    Editor: VariantToday,
    better: "The current editor, redrawn from its real options so you can compare.",
    cost: "The grid and battery sensors sit two clicks deep. The start page doesn't show what is set up.",
  },
  {
    key: "a",
    name: "A: One page",
    Editor: VariantOnePage,
    better:
      "Every circle shows its reading and opens in place, with the common options first. Search finds any option by its new or old name.",
    cost: "The page gets long once a circle is open, and it looks the least like the card.",
  },
  {
    key: "b",
    name: "B: Diagram",
    Editor: VariantDiagram,
    better:
      "You pick what to edit on a small map of the card. Empty places show what you can add, and the four tabs are the same for every circle.",
    cost: "The map has to follow every layout change, such as a second solar system or more devices. It repeats the preview and takes space on a phone.",
  },
  {
    key: "c",
    name: "C: Guided",
    Editor: VariantGuided,
    better:
      "It asks one question at a time, including which way power is flowing now, and ends in a summary you can read.",
    cost: "Slower for a quick tweak. It is the most text to translate.",
  },
];

const readView = (): View => {
  const value = new URLSearchParams(window.location.search).get("variant");
  return value === "all" ? "all" : (VARIANTS.find(({ key }) => key === value)?.key ?? "a");
};

const startsDark = () => {
  const { theme } = document.documentElement.dataset;
  return theme ? theme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
};

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.closest("input, textarea, select, [role=tablist]") !== null;

export function CardEditorPrototype() {
  const [view, setView] = React.useState<View>(readView);
  const [kind, setKind] = React.useState<CardKind>("power");
  const [start, setStart] = React.useState<StartKey>("new");
  const [config, setConfig] = React.useState<Config>(() => startConfig("power", "new"));
  const [phone, setPhone] = React.useState(false);
  const [dark, setDark] = React.useState(startsDark);
  // New editors when the starting point changes; a config edit keeps them open.
  const [round, setRound] = React.useState(0);

  const show = React.useCallback((next: View) => {
    setView(next);
    try {
      window.history.replaceState(null, "", `?variant=${next}`);
    } catch {
      // A sandboxed frame has no URL to keep the choice in.
    }
  }, []);
  const restart = (nextKind: CardKind, nextStart: StartKey) => {
    setKind(nextKind);
    setStart(nextStart);
    setConfig(startConfig(nextKind, nextStart));
    setRound(round + 1);
  };
  const step = React.useCallback(
    (by: number) => {
      const index = VARIANTS.findIndex(({ key }) => key === view);
      const next = VARIANTS[(index + by + VARIANTS.length) % VARIANTS.length];
      show(next?.key ?? "a");
    },
    [show, view]
  );

  React.useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isTyping(event.target)) {
        return;
      }
      if (event.key === "ArrowLeft") {
        step(-1);
      } else if (event.key === "ArrowRight") {
        step(1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  const themed = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    if (themed.current) {
      themed.current.style.cssText = haDashboardStyle(dark ? "dark" : "light");
    }
  }, [dark]);

  const configs = React.useMemo(() => [config], [config]);
  const drawable = (["grid", "solar", "battery"] as const).some((key) =>
    isShown(config, mainTarget(key))
  );
  const variant = VARIANTS.find(({ key }) => key === view);
  const editor: EditorProps = { kind, config, onChange: setConfig };
  const preview = (
    <div className="pe-preview">
      {drawable ? (
        <CardPreview
          key={kind}
          configs={configs}
          states={STATES}
          energy={kind === "energy"}
          width={phone ? 350 : 440}
        />
      ) : (
        <p className="pe-placeholder">
          The card appears once it has a grid, solar or battery sensor.
        </p>
      )}
      <details className="pe-yaml" open={!phone && window.innerWidth > 860}>
        <summary>YAML this saves</summary>
        <pre>{stringify(config)}</pre>
      </details>
    </div>
  );

  return (
    <div className="pe" ref={themed}>
      <style>{styles}</style>
      <header className="pe-host">
        <div>
          <h1>Card editor prototype</h1>
          <p>A made-up home with sample sensors. Nothing is saved.</p>
        </div>
        <Choice
          label="Card"
          value={kind}
          options={[
            { value: "power", label: "Power" },
            { value: "energy", label: "Energy" },
          ]}
          onChange={(next) => restart(next, start)}
        />
        <Choice
          label="Start from"
          value={start}
          options={STARTS.map(({ key, label }) => ({ value: key, label }))}
          onChange={(next) => restart(kind, next)}
        />
        <Choice
          label="Screen"
          value={phone ? "phone" : "desktop"}
          options={[
            { value: "desktop", label: "Desktop" },
            { value: "phone", label: "Phone" },
          ]}
          onChange={(next) => setPhone(next === "phone")}
        />
        <Choice
          label="Theme"
          value={dark ? "dark" : "light"}
          options={[
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ]}
          onChange={(next) => setDark(next === "dark")}
        />
      </header>

      {variant ? (
        <main key={`${variant.key}-${String(round)}`}>
          <dl className="pe-notes">
            <div>
              <dt>{variant.key === "today" ? "What this is" : "What it improves"}</dt>
              <dd>{variant.better}</dd>
            </div>
            <div>
              <dt>{variant.key === "today" ? "What gets in the way" : "What it costs"}</dt>
              <dd>{variant.cost}</dd>
            </div>
          </dl>
          <section className="pe-dialog" data-phone={phone || undefined}>
            <h2>
              <Icon icon="mdi:close" /> {kind === "power" ? "Power" : "Energy"} Flow Card Plus
              configuration
            </h2>
            <div className="pe-dialog-body">
              <div className="pe-editor">
                <variant.Editor {...editor} />
              </div>
              {preview}
            </div>
          </section>
        </main>
      ) : (
        <main className="pe-compare" key={`all-${String(round)}`}>
          {VARIANTS.map(({ key, name, Editor, better }) => (
            <section key={key}>
              <header>
                <h2>{name}</h2>
                <button type="button" className="pe-text-button" onClick={() => show(key)}>
                  Open with preview
                </button>
                <p>{better}</p>
              </header>
              <div className="pe-editor">
                <Editor {...editor} />
              </div>
            </section>
          ))}
        </main>
      )}

      <nav className="pe-switcher" aria-label="Prototype designs">
        <button type="button" aria-label="Previous design" onClick={() => step(-1)}>
          <Icon icon="mdi:chevron-left" />
        </button>
        {VARIANTS.map(({ key, name }) => (
          <button type="button" key={key} aria-pressed={view === key} onClick={() => show(key)}>
            {name}
          </button>
        ))}
        <button type="button" aria-pressed={view === "all"} onClick={() => show("all")}>
          All
        </button>
        <button type="button" aria-label="Next design" onClick={() => step(1)}>
          <Icon icon="mdi:chevron-right" />
        </button>
      </nav>
    </div>
  );
}
