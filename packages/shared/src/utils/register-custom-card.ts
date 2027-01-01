import { type HomeAssistant } from "custom-card-helpers";
import { type ConfigEntities } from "../types";
import { setupLogger } from "./logging";

declare global {
  interface Window {
    customCards?: CustomCard[];
  }
}

/** What Home Assistant's card picker offers under "Community" for a picked entity (2026.6+). */
export type EntitySuggestion = (
  hass: HomeAssistant,
  entityId: string
) => { config: { type: string; entities: ConfigEntities } } | null;

interface RegisterCardParams {
  type: string;
  name: string;
  description: string;
  version: string;
  getEntitySuggestion?: EntitySuggestion;
}

interface CustomCard extends RegisterCardParams {
  preview: boolean;
  documentationURL: string;
}

const DOCS_URL = "https://cards.flixlix.com";

export function registerCustomCard(params: RegisterCardParams) {
  window.customCards ??= [];
  window.customCards.push({
    ...params,
    preview: true,
    documentationURL: `${DOCS_URL}/${params.type}/configuration`,
  });

  setupLogger({
    name: params.name,
    version: params.version,
    readme: `${DOCS_URL}/${params.type}`,
  });
}
