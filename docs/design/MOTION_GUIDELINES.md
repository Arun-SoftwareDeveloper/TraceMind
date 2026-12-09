# TraceMind Motion Guidelines

Motion is **restrained, purposeful, and telemetry-driven**:
1. **Live Signal Pulse (`1.8s` ease-in-out):** Used strictly on active incident indicators and running AI agent stages.
2. **Evidence Reveal (`150ms` cubic-bezier):** Smooth drawer slide and log highlight when clicking an evidence pill.
3. **Graph & Waterfall Transitions (`200ms`):** Animated trace edges in React Flow for active error propagation paths.
4. **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` disables all non-essential animations and transitions globally in `globals.css`.
