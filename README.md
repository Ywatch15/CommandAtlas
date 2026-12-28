<p align="center">
  <img src="apps/web/public/icons/logo-mark.svg" alt="CommandAtlas" width="76" height="76" />
</p>

<h1 align="center">CommandAtlas</h1>

<p align="center">
  <strong>Offline-first CLI reference, System Design Lab, Explain Command 2.0, and Incident War-Room for developers &amp; SREs.</strong>
</p>

<p align="center">
  <img alt="Next.js 14" src="https://img.shields.io/badge/Next.js-14-050505?style=flat-square&logo=nextdotjs" />
  <img alt="PWA Offline-First" src="https://img.shields.io/badge/PWA-Offline--First-a3e635?style=flat-square&labelColor=050505" />
  <img alt="120 Verified Errors" src="https://img.shields.io/badge/Errors-120%20Verified-a3e635?style=flat-square&labelColor=050505" />
  <img alt="30 System Designs" src="https://img.shields.io/badge/System%20Designs-30%20Blueprints-a3e635?style=flat-square&labelColor=050505" />
  <img alt="379 Commands" src="https://img.shields.io/badge/Commands-379-f5f5f5?style=flat-square&labelColor=050505" />
</p>

---

## Demo Previews (15s GIF slots)

|         System Design Lab — Failure Injection         |                Explain Command 2.0                |
| :---------------------------------------------------: | :-----------------------------------------------: |
| `<!-- TODO: docs/demos/system-design-failure.gif -->` | `<!-- TODO: docs/demos/explain-command-2.gif -->` |

|      Incident War-Room — Live-Fire Terminal       |                 3D Visualizer Toggle                 |
| :-----------------------------------------------: | :--------------------------------------------------: |
| `<!-- TODO: docs/demos/incident-war-room.gif -->` | `<!-- TODO: docs/demos/3d-visualizer-toggle.gif -->` |

---

## Feature Matrix

| Module                  | Route                      | Highlights                                                                                                          |
| :---------------------- | :------------------------- | :------------------------------------------------------------------------------------------------------------------ |
| **CLI Reference**       | `/command/[slug]`          | 379 commands, 349 how-to tasks, 52 workflows, instant offline search (`⌘K`)                                         |
| **Error Decoder**       | `/errors`                  | 121 verified error guides with deterministic offline signature matching                                             |
| **System Design Lab**   | `/system-design`           | 30 interactive blueprints (`#01–#30`), traffic ramps, failure injection, quizzes, PNG export, `#state=` share links |
| **Explain Command 2.0** | `/explain`                 | Token-by-token shell parser, blast-radius score, safer rewrites, `?cmd=` / `#state=` share & Markdown embed         |
| **Incident War-Room**   | `/war-room`                | 6 playable SRE terminal incidents, ticking SLA clock, PNG postmortem card export (`modern-screenshot`)              |
| **Academy**             | `/academy`                 | Tracks, ordered checklists/sheets, deterministic quizzes, honest course-completion certificates                     |
| **Command Builder**     | `/build`                   | Interactive flag assembler with real-time token explanation                                                         |
| **2D & 3D Visuals**     | `/visualizers`, `/visuals` | Decision trees, pipeline strips, topologies, and Three.js DAGs                                                      |

---

## Quick Local Dev Setup

```bash
# 1. Install workspace dependencies
npm install

# 2. Build content packs & manifests
node scripts/build-content.js

# 3. Start the web app (http://localhost:4400)
npm run dev --workspace=@commandatlas/web
```

Optional backend (sync, accounts, Academy certificates):

```bash
cp apps/server/.env.example apps/server/.env
npm run dev --workspace=@commandatlas/server
```

---

## How to Contribute a Blueprint or Error Slug

Every reference across CommandAtlas is validated against the canonical JSON manifest contract (`apps/web/src/system-design/data/commandatlasExport.js` & `generated/manifests/latest.json`).

- **Add an Error Guide:**
  1. Create `content/errors/<category>/err-<slug>.md` with required front matter (`slug`, `title`, `tool`, `category`, `platforms`, `difficulty`, `signatures`, `alsoSeenAs`, `commands`, `relatedTasks`, `relatedErrors`, `status: draft`).
  2. Include ordered body sections: `## What it means`, `## Likely causes`, `## How to fix it`, `## See also`.
  3. Run `node scripts/build-content.js --validate-only` to verify all slugs and signatures.
- **Add a System Design Blueprint:**
  1. Author the blueprint using `apps/web/src/system-design/blueprints/helpers.js` (referencing only verified `commands`, `errors`, `tasks`, `workflows`, and `visuals` slugs).
  2. Register it in `apps/web/src/system-design/blueprints/index.js`.
  3. Confirm **0 unverified slugs** and a clean `npm run build --workspace=@commandatlas/web`.

---

## Verification & Quality Gates

- `npm run lint` — ESLint across workspaces
- `npm run build --workspace=@commandatlas/web` — Prisma generate + Next.js 14 production build
- `node --test scripts/tests/*.test.js` — Deterministic unit tests (auth, academy, matching, SM-2)
