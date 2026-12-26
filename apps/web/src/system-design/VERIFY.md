# CommandAtlas `/system-design` — file tree & verification checklist

## File tree

```
app/system-design/page.jsx                     Next.js App Router entry ('use client'), mounts the module
src/App.tsx                                    Vite entry shim (renders SystemDesignPage)
src/system-design/
  SystemDesignPage.jsx                         state, toolbar, perf toggles, exports, dock
  slugRegistry.js                              pasted JSON inventory + resolveCommandAtlasHref() + auditNodes()
  store.js                                     localStorage persistence (key: commandatlas_sd_v1)
  blueprints/designs01To10.js                  10 blueprints: nodes, edges, 5 stages, presets, quizzes, 33 cross-questions
  engine/graph.js                              auto-layout, traffic/failure sim, slowest path, Mermaid/JSON, guided-build view
  engine/exportPng.js                          zero-dependency canvas PNG "architecture card"
  components/FlowCanvas.jsx                    SVG/HTML pan-zoom engine (drag, connect, delete, pinch, minimap, particles)
  components/Panels.jsx                        Inspector, Builder, Parts, Quiz, Interview, Audit
  components/SimPanel.jsx                      traffic ramp, slowest-path readout, failure injection
  components/SafeRef.jsx                       CliCard / FailureBadge / RefChip / UnverifiedPill (no link for missing slugs)
  styles/system-design.css                     all .sdp-* styles, dark + light tokens, responsive dock
```

## Checklist

1. **Dark/light** — click "Light"/"Dark" in the header: `data-sdp-theme` flips on `.sdp-root`, tokens swap, reload keeps it.
2. **360px overflow** — DevTools at 360/390/768/1024/1440: `document.documentElement.scrollWidth === innerWidth`.
   Tool bars and the blueprint strip scroll inside their own containers; the dock is a bottom sheet (<768), drawer (768–1023), rail (>=1024).
3. **Lite Mode** — click "Lite Mode": particles, splines (-> orthogonal), blur/glows and labels+minimap all switch off; click again to restore.
   `prefers-reduced-motion` disables particles and animations automatically (a "Reduced motion" pill shows).
4. **Slug grounding** — select "Redis Cache" in blueprint 1: the sandbox ref renders an `Unverified Slug` pill (no `<a>`), everything else links to
   `/command/<slug>`, `/error/<slug>`, `/task/<slug>`, `/workflow/<slug>`, `/visual/<slug>`. Header badge + Audit tab list unverified slugs.
5. **localStorage reload** — move a node, add an edge, answer a quiz, tick a build checklist item, change traffic, reload: all restored.
   "Clear saved progress" in the footer wipes `commandatlas_sd_v1`.
