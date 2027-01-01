// PROTOTYPE: throwaway route, do not merge. See src/components/prototype-card-editor/README.md.
import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";

const Prototype = React.lazy(async () => {
  const { CardEditorPrototype } = await import("@/components/prototype-card-editor/prototype");
  return { default: CardEditorPrototype };
});

export const Route = createFileRoute("/prototype/card-editor")({
  ssr: false,
  head: () => ({
    meta: [{ title: "Card editor prototype" }, { name: "robots", content: "noindex" }],
  }),
  component: () => (
    <React.Suspense fallback={null}>
      <Prototype />
    </React.Suspense>
  ),
});
