import { expect, test } from "vite-plus/test";
import { localize } from "./i18n";

test.for([
  ["de", "Autarkie"],
  ["de-CH", "Autarkie"],
  ["pt-BR", "Autarquia"],
  ["da", "Selvforsyning"],
  ["ja", "Autarky"],
])("%s names autarky %s", ([language, name]) => {
  expect(localize("autarky", language ?? "")).toBe(name);
});
