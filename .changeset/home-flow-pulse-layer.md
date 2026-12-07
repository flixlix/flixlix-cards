---
"home-flow-card": patch
---

perf: the moving pulses on the wires take far less GPU work. Each pulse is drawn on its own layer, so a frame repaints the pulse instead of the house behind it. The card looks the same.
