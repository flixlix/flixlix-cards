// PROTOTYPE: throwaway code, do not merge. The prototype without the docs site around it.
import { createRoot } from "react-dom/client";

import { CardEditorPrototype } from "../prototype";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(<CardEditorPrototype />);
}
