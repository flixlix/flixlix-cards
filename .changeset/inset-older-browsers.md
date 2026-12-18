---
"power-flow-card-plus": patch
"energy-flow-card-plus": patch
"home-flow-card": patch
"energy-breakdown-card": patch
"energy-period-selector-plus": patch
---

fix: flow lines and dots show again on browsers older than Chrome 87 (old Android tablets, kiosk webviews), which ignored `inset` and pushed them out of the card.
