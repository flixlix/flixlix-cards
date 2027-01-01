import { createFileRoute } from "@tanstack/react-router";

import { ExamplesPage } from "@/components/docs/gauge-card-docs-content";

export const Route = createFileRoute("/_docs/energy-gauge-bundle-card/examples")({
  component: ExamplesPage,
});
