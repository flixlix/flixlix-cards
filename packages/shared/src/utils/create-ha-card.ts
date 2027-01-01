declare global {
  interface Window {
    loadCardHelpers?: () => Promise<unknown>;
  }
}

type CardElementFactory = { createCardElement: (config: object) => unknown };

const createsCardElements = (value: unknown): value is CardElementFactory =>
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
  return createsCardElements(helpers) && stillNeeded()
    ? helpers.createCardElement(config)
    : undefined;
};
