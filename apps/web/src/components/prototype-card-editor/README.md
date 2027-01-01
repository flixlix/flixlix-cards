# PROTOTYPE: card editor designs

Throwaway code. Do not merge.

**Question:** what should the visual editor of Power Flow Card Plus and Energy Flow Card Plus look like so that it is easier to use?

Three designs and today's editor, switchable via `?variant=` (`today`, `a`, `b`, `c`, `all`), on `/prototype/card-editor`:

- **A, one page:** every circle is a row that opens in place; search reaches every option.
- **B, diagram:** a small map of the card is the menu.
- **C, guided:** questions first, then a readable summary.

Run it with `pnpm --filter @flixlix-cards/web dev` and open <http://localhost:3000/prototype/card-editor>.

Every design reads its options from the editors' real schemas, so none can drop one. `today` is redrawn from those schemas; Home Assistant's own form elements are not available outside Home Assistant.

`standalone/` builds the same page as static files: `vp build --config src/components/prototype-card-editor/standalone/vite.config.ts`.

## Recommendation

Build **A**, and open it with **C**'s questions when the card has no sensors yet. A list row can hold whatever comes next (a second solar system, six devices, several batteries), while B's map needs new layout work for each of them. The direction check ("the card reads this as charging; no, it is discharging") belongs in whichever design wins.
