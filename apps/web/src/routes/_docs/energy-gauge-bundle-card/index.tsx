import { createFileRoute } from "@tanstack/react-router";

import { OverviewPage } from "@/components/docs/gauge-card-docs-content";

export const Route = createFileRoute("/_docs/energy-gauge-bundle-card/")({
  component: OverviewPage,
});
