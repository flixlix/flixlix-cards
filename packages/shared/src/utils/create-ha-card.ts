declare global {
  interface Window {
    loadCardHelpers?: () => Promise<unknown>;
  }
}

type CardHelpers = { createCardElement: (config: object) => unknown };

const isCardHelpers = (value: unknown): value is CardHelpers =>
  typeof value === "object" &&
  value !== null &&
  "createCardElement" in value &&
  typeof value.createCardElement === "function";

/** Creates one of HA's own cards; creating it makes HA load the card's module and elements. */
export const createHaCard = async (
  config: object,
  stillNeeded: () => boolean = () => true
): Promise<unknown> => {
  const helpers = await window.loadCardHelpers?.();
  return isCardHelpers(helpers) && stillNeeded() ? helpers.createCardElement(config) : undefined;
};
