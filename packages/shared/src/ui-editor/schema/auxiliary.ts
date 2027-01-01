import localize from "@flixlix-cards/shared/i18n";
import { AUXILIARY_CONNECTIONS } from "@flixlix-cards/shared/types";
import { dropdown } from "../form-schema";

export const connectToField = dropdown(
  "connect_to",
  AUXILIARY_CONNECTIONS.map((connection) => ({
    value: connection,
    label: localize(`editor.connect_to_${connection}`),
  })),
  { default: "grid" }
);
