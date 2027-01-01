import localize from "@flixlix-cards/shared/i18n";
import { type HomeAssistant } from "custom-card-helpers";
import { css, html, nothing } from "lit";
import {
  type FormField,
  type FormSchema,
  optionPath,
  optionsIn,
  sectionPath,
} from "../form-schema";
import { computeEditorHelper, computeEditorLabel } from "../ha-form";

/** Whether a text holds the query, whatever its case. */
export const found = (query: string, ...texts: (string | undefined)[]): boolean =>
  texts.join(" ").toLowerCase().includes(query.trim().toLowerCase());

/** Where an option is edited: a node or the card, by its id, and how it reads. */
export type Place = { id: string; title: string; icon: string; color?: string };

/** An option in one place, or a whole place when it names no option. */
export type Spot = { place: Place; sections: readonly string[]; option?: string };

export type Searchable = { place: Place; schema: FormSchema };

type Hit = { label: string; section?: string; spots: Spot[] };

const textsOf = (hass: HomeAssistant, field: FormField) => [
  computeEditorLabel(hass, field),
  computeEditorHelper(field),
  ...[field.name, ...(field.writes ?? [])].flatMap((name) => [name, localize(`editor.${name}`)]),
];

/**
 * The options a query finds: by the label and help they show, the section they are in, or the
 * option's own name in YAML and in the docs. An option that several circles have is one hit.
 */
export const searchOptions = (
  hass: HomeAssistant,
  query: string,
  searchables: readonly Searchable[]
): Hit[] => {
  const hits = new Map<string, Hit>();
  for (const { place, schema } of searchables) {
    for (const { field, ancestors } of optionsIn(schema)) {
      const titles = ancestors.flatMap(({ title }) => title ?? []);
      if (found(query, ...textsOf(hass, field), ...titles)) {
        const label = computeEditorLabel(hass, field);
        const section = titles.join(" › ");
        const key = `${section}/${label}`;
        const hit = hits.get(key) ?? { label, section, spots: [] };
        const sections = ancestors.flatMap((group, index) =>
          group.title ? [sectionPath(ancestors.slice(0, index + 1))] : []
        );
        hit.spots.push({ place, sections, option: optionPath(field, ancestors).join(".") });
        hits.set(key, hit);
      }
    }
  }
  const all = [...hits.values()];
  const labelled = ({ label }: Hit) => found(query, label);
  return [...all.filter(labelled), ...all.filter((hit) => !labelled(hit))];
};

/** Each hit once, with a button for every place that has the option. */
export const hitsHtml = (hits: readonly Hit[], onOpen: (spot: Spot) => void) =>
  html`<ul class="hits">
    ${hits.map(
      ({ label, section, spots }) =>
        html`<li class="hit">
          <div class="hit-text">
            <span class="hit-label">${label}</span>
            ${section ? html`<span class="hit-section">${section}</span>` : nothing}
          </div>
          <div class="hit-places">
            ${spots.map(
              (spot) =>
                html`<button
                  type="button"
                  data-place=${spot.place.id}
                  data-option=${spot.option}
                  @click=${() => onOpen(spot)}
                >
                  <ha-icon
                    .icon=${spot.place.icon}
                    style="color: ${spot.place.color ?? "inherit"}"
                  ></ha-icon>
                  ${spot.place.title}
                </button>`
            )}
          </div>
        </li>`
    )}
  </ul>`;

export const searchStyles = css`
  .search {
    position: relative;
  }

  .clear-search {
    position: absolute;
    inset-block-start: 4px;
    inset-inline-end: 4px;
    color: var(--secondary-text-color);
  }

  .hits {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .hit {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 40px;
    padding: 8px 0;
    border-bottom: 1px solid var(--divider-color, #e0e0e0);
  }

  .hit-label {
    display: block;
    font-weight: 500;
  }

  .hit-section {
    color: var(--secondary-text-color);
    font-size: 12px;
  }

  .hit-places {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .hit-places button {
    display: flex;
    align-items: center;
    gap: 6px;
    max-width: 100%;
    min-height: 36px;
    padding: 4px 12px 4px 8px;
    border: 1px solid var(--divider-color, #e0e0e0);
    border-radius: 18px;
    background: none;
    color: var(--primary-text-color);
    font: inherit;
    cursor: pointer;
    --mdc-icon-size: 18px;
  }

  .hit-places button:hover {
    background: var(--secondary-background-color);
  }
`;
