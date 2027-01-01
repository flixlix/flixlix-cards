import { Gauge, Palette, Type } from "lucide-react";

import { trackEvent } from "#/lib/analytics";

import { energyStates, gaugeGallery } from "@/components/demos";
import { heading } from "@/lib/page-meta";

import {
  CardHero,
  DemoGallery,
  Highlight,
  Highlights,
  SectionPages,
  SourceSection,
} from "./card-overview";
import { CategorySection } from "./category-section";
import {
  Callout,
  CodeBlock,
  NextPageNav,
  type OptionRow,
  PageHeader,
  Prose,
  Section,
} from "./doc-primitives";
import { InstallFromLink } from "./install-from-link";
import { LiveExample } from "./live-example";
import { OptionList } from "./option-list";
import { PageTOC, type TocItem } from "./page-toc";
import { RelatedGuides } from "./related-guides";
import { SupportLinks } from "./support-links";

const TITLE = "Energy Gauge Bundle Card";
const PKG = "energy-gauge-bundle-card";
const CARD_TYPE = "custom:energy-gauge-bundle-card";
const BASE_PATH = "/energy-gauge-bundle-card";
const REPO_URL = "https://github.com/flixlix/energy-gauge-bundle-card";
const HACS_REDIRECT =
  "https://my.home-assistant.io/redirect/hacs_repository/?owner=flixlix&repository=energy-gauge-bundle-card&category=plugin";
const RELEASE_URL = "https://github.com/flixlix/energy-gauge-bundle-card/releases/latest";

export function OverviewPage() {
  return (
    <>
      <CardHero
        tags={["HACS custom", "YAML & UI editor", "No entities to set up"]}
        title={TITLE}
        demo="gauge"
        installHref={HACS_REDIRECT}
      >
        <PageHeader
          className="mb-0"
          title={heading(BASE_PATH)}
          description="How much of your home ran without the grid, or how much of your solar you used yourself."
        />
      </CardHero>

      <DemoGallery
        title="Ways to show it"
        description="The same day's energy, each one live."
        demos={gaugeGallery}
      />

      <Highlights>
        <Highlight>Autarky: the share of home consumption not taken from the grid</Highlight>
        <Highlight>Self-consumption: the share of solar production not exported</Highlight>
        <Highlight>Reads the grid, solar and batteries of your Energy dashboard</Highlight>
        <Highlight>Follows the dashboard&apos;s selected period</Highlight>
        <Highlight>Needle or bar, with your own colour thresholds and scale</Highlight>
      </Highlights>

      <Section title="Compare it">
        <RelatedGuides paths={["/guides"]} />
      </Section>

      <SectionPages basePath={BASE_PATH} />

      <SourceSection repoUrl={REPO_URL} />

      <NextPageNav next={{ label: "Installation", to: `${BASE_PATH}/installation` }} />
    </>
  );
}

export function InstallationPage() {
  return (
    <>
      <PageHeader
        eyebrow={TITLE}
        title={heading(`${BASE_PATH}/installation`)}
        description="Install it from its link in Home Assistant's Marketplace, or as a custom repository in HACS before 2026.11. Manual installation is also supported."
      />

      <InstallFromLink title={TITLE} repoUrl={REPO_URL} redirect={HACS_REDIRECT} />

      <Callout variant="info" title="What it needs">
        Home Assistant 2025.10 or newer, and an{" "}
        <a href="https://my.home-assistant.io/redirect/config_energy/">Energy dashboard</a> with the
        grid and solar panels or a battery.
      </Callout>

      <Section title="Manual installation" id="manual">
        <Prose>
          <p>
            Download <code>{PKG}.js</code> from the{" "}
            <a
              href={RELEASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("Download release", { card: TITLE })}
            >
              latest release
            </a>{" "}
            and copy it into <code>config/www/</code>.
          </p>
          <p>If you configure dashboards via YAML, register the resource:</p>
        </Prose>
        <CodeBlock
          language="yaml"
          code={`lovelace:
  resources:
    - url: /local/${PKG}.js
      type: module`}
        />
        <Prose>
          <p>
            If you prefer the graphical editor: enable advanced mode in your user profile, go to{" "}
            <strong>Settings → Dashboards → ⋮ → Resources</strong>, click <em>Add resource</em> and
            paste:
          </p>
        </Prose>
        <CodeBlock language="text" code={`/local/${PKG}.js`} />
        <Callout variant="tip" title="Installed from the Marketplace or HACS?">
          It registers the resource for you. The Marketplace serves it from
          <code>
            /local/community/{PKG}/{PKG}.js
          </code>
          ; HACS used
          <code>
            /hacsfiles/{PKG}/{PKG}.js
          </code>
          , which keeps working.
        </Callout>
      </Section>

      <Section title="Verify the install" id="verify">
        <Prose>
          <ol>
            <li>Reload your browser cache (hard refresh).</li>
            <li>
              Edit a dashboard and click <strong>Add card → Custom: {TITLE}</strong>.
            </li>
            <li>Use the UI editor or paste the minimal config below.</li>
          </ol>
        </Prose>
        <CodeBlock language="yaml" code={`type: ${CARD_TYPE}`} />
      </Section>

      <NextPageNav
        prev={{ label: "Overview", to: BASE_PATH }}
        next={{ label: "Configuration", to: `${BASE_PATH}/configuration` }}
      />
    </>
  );
}

const GAUGE_OPTIONS: OptionRow[] = [
  { name: "type", type: "string", required: true, description: <code>{CARD_TYPE}</code> },
  {
    name: "gauge_type",
    type: "string",
    default: "autarky",
    description: (
      <>
        What to show: <code>autarky</code>, the share of home consumption that did not come from the
        grid, or <code>self_consumption</code>, the share of solar production that was not exported.
      </>
    ),
  },
  { name: "title", type: "string", description: "Card title." },
  {
    name: "needle",
    type: "boolean",
    default: "true for autarky, false for self_consumption",
    description:
      "A needle over the coloured thresholds, or a bar in the colour of the threshold reached.",
  },
  { name: "min", type: "number", default: "0", description: "Start of the scale." },
  { name: "max", type: "number", default: "100", description: "End of the scale." },
  { name: "decimals", type: "number", default: "1", description: "Most decimals shown." },
  {
    name: "unit_of_measurement",
    type: "string",
    default: "%",
    description: "Unit after the value.",
  },
  {
    name: "collection_key",
    type: "string",
    description: (
      <>
        The energy date picker to follow, when it isn&apos;t the dashboard's own. Same value as on
        the picker, for example <code>energy_second_home</code>.
      </>
    ),
  },
];

const NAME_OPTIONS: OptionRow[] = [
  {
    name: "name",
    type: "string",
    default: "the gauge type, translated",
    description: "Text under the gauge.",
  },
  {
    name: "tooltip",
    type: "string",
    default: "Home Assistant's explanation",
    description: "Text shown when hovering the info icon.",
  },
  { name: "show.name", type: "boolean", default: "true", description: "Show the name." },
  {
    name: "show.tooltip",
    type: "boolean",
    default: "true",
    description: "Show the info icon and its tooltip.",
  },
  {
    name: "entity",
    type: "string",
    description: "Entity whose details open on a tap. The gauge never reads its value.",
  },
  {
    name: "clickable",
    type: "boolean",
    default: "false",
    description: (
      <>
        Open the details of <code>entity</code> on a tap.
      </>
    ),
  },
];

const SEVERITY_OPTIONS: OptionRow[] = [
  { name: "severity.green", type: "number", default: "70", description: "Green from this value." },
  {
    name: "severity.yellow",
    type: "number",
    default: "30",
    description: "Yellow from this value.",
  },
  { name: "severity.red", type: "number", default: "0", description: "Red from this value." },
  {
    name: "severity.normal",
    type: "number",
    description:
      "The theme's info colour from this value. It is also the colour below the lowest threshold.",
  },
];

const TOC: TocItem[] = [
  { id: "gauge-options", label: "Gauge" },
  { id: "name", label: "Name, tooltip and tap" },
  { id: "severity", label: "Colour thresholds" },
];

export function ConfigurationPage() {
  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_220px] xl:gap-10">
      <div className="min-w-0">
        <PageHeader
          eyebrow={TITLE}
          title={heading(`${BASE_PATH}/configuration`)}
          description="Only the type is required. Everything here is in the visual editor too, except the normal threshold."
        />

        <CategorySection
          id="gauge-options"
          title="Gauge"
          icon={Gauge}
          accent="slate"
          description="What the gauge shows and how it is scaled."
          intro={
            <Prose>
              <p>
                The value comes from the grid, solar and battery sources of your Energy dashboard,
                added up over the period selected on the dashboard. Without a date picker on the
                dashboard it shows today.
              </p>
            </Prose>
          }
          example={{
            language: "yaml",
            code: `type: ${CARD_TYPE}
gauge_type: self_consumption
needle: true
decimals: 0`,
          }}
        >
          <OptionList rows={GAUGE_OPTIONS} />
        </CategorySection>

        <CategorySection
          id="name"
          title="Name, tooltip and tap"
          icon={Type}
          accent="blue"
          description="The text around the gauge, and what a tap on it opens."
          example={{
            language: "yaml",
            code: `name: Independence
show:
  name: true
  tooltip: false
entity: sensor.solar_energy
clickable: true`,
          }}
        >
          <OptionList rows={NAME_OPTIONS} />
        </CategorySection>

        <CategorySection
          id="severity"
          title="Colour thresholds"
          icon={Palette}
          accent="green"
          description="The value from which each colour applies. Set any of them, in any order; setting one replaces all the defaults."
          example={{
            language: "yaml",
            code: `severity:
  green: 80
  yellow: 50
  red: 0`,
          }}
        >
          <OptionList rows={SEVERITY_OPTIONS} />
        </CategorySection>

        <SupportLinks card="Energy Gauge Bundle Card" />
        <NextPageNav
          prev={{ label: "Installation", to: `${BASE_PATH}/installation` }}
          next={{ label: "Examples", to: `${BASE_PATH}/examples` }}
        />
      </div>

      <aside className="hidden xl:block">
        <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pb-8">
          <PageTOC items={TOC} />
        </div>
      </aside>
    </div>
  );
}

export function ExamplesPage() {
  return (
    <>
      <PageHeader
        eyebrow={TITLE}
        title={heading(`${BASE_PATH}/examples`)}
        description="Configs to copy as they are, each next to the card it draws."
      />

      <Section id="minimal" title="Autarky">
        <LiveExample states={energyStates} energy code={`type: ${CARD_TYPE}`} />
      </Section>

      <Section id="self-consumption" title="Self-consumption">
        <LiveExample
          states={energyStates}
          energy
          code={`type: ${CARD_TYPE}
title: Solar
gauge_type: self_consumption`}
        />
      </Section>

      <Section id="thresholds" title="Your own thresholds">
        <LiveExample
          states={energyStates}
          energy
          code={`type: ${CARD_TYPE}
gauge_type: self_consumption
needle: true
severity:
  green: 90
  yellow: 60
  red: 0`}
        />
      </Section>

      <Section id="plain" title="Just the value">
        <LiveExample
          states={energyStates}
          energy
          code={`type: ${CARD_TYPE}
needle: false
decimals: 0
show:
  name: false
  tooltip: false`}
        />
      </Section>

      <Section id="with-selector" title="With a period selector">
        <LiveExample
          states={energyStates}
          energy
          code={`type: vertical-stack
cards:
  - type: custom:energy-period-selector-plus
  - type: ${CARD_TYPE}`}
        />
      </Section>

      <SupportLinks card="Energy Gauge Bundle Card" />
      <NextPageNav prev={{ label: "Configuration", to: `${BASE_PATH}/configuration` }} />
    </>
  );
}
