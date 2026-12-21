// The reusable generation prompt (also shown in the "Prompt" modal of the demo).
export const GENERATION_PROMPT = `Build an interactive 3D DAG visualisation (React + Vite, plain JSX/JS, Lucide React icons, NO WebGL / Three.js / external 3D models) that classifies Unix commands. Output complete, working code.

COMMANDS TO VISUALISE
bc, bzip2, cal, cpio, dd, diff, ed, gzip, make, patch, script, tar, tee, time, vi, xargs, xz

GRAPH STRUCTURE
- One central root node "unix" (mint).
- Four category nodes connected from the root.
- Every command hangs off exactly one category (distribute all commands across the four categories, grouped by purpose, e.g. Archive & Compress / Edit & Compare / Build & Process / Streams & Utilities).
- Edges are directed (root -> category -> command) and represent CLASSIFICATION only, not execution order or a real dependency graph. Say so in a small footnote in the UI.

3D BLOCKS (SVG, no WebGL)
- Each node is an extruded, beveled block rendered as projected SVG polygons: top face + visible side faces, back-face culled by face normal, depth-sorted far-to-near.
- Top face uses a diagonal linear gradient (light to base colour); side faces use a vertical gradient (base to near-black) with an extra per-face shade overlay computed from the face normal vs. a fixed light, so sides read differently as the scene rotates.
- A smaller inset plate on the top face with a reversed gradient and thin white stroke creates the bevel.
- A Lucide icon (about 26px, stroke 1.7, rounded caps/joins, white, transparent background) sits centred on the top face; the command name is a monospace label under the block with a background-coloured halo stroke.
- Soft blurred ground shadow + dashed vertical stem under each floating block.

SPATIAL DAG LAYOUT
- Radial layout on the ground plane: root at the centre, 4 categories on a ring (one per quadrant), commands on an outer ring fanned out around their category. Levels float at increasing height (root y=0, category y=46, command y=92).
- Custom perspective camera written in plain JS (yaw, pitch, zoom, pan, perspective divide). Drag = orbit, Shift/right-drag = pan, wheel = zoom. Optional slow auto-rotate. Clamp pitch to 0.25..1.45 rad.

ILLUMINATED CONNECTIONS
- Cubic bezier curves between blocks, arcing slightly upward, stroked in the category colour with a wider translucent underlay as glow.
- An arrowhead at the target end, oriented by the curve tangent.
- 2 glowing particles per edge travelling source -> target (requestAnimationFrame, update DOM attributes via refs, not React state).
- Hover/select a node: highlight its full path (ancestors + descendants), dim everything else.

CANVAS & PANELS
- Subtle 22px dotted grid background (radial-gradient dots) over a dark vignette; faint dashed ground rings under the scene.
- Floating glass panels (rounded 16-18px corners, 1px translucent border, soft shadow, restrained backdrop blur) for: search (press "/" to focus; non-matches dim), category filter chips with counts, camera controls (zoom in/out, reset, auto-rotate, flow on/off, top-down / isometric presets), a details panel (name, category, summary, example command in a copy-able code box, common flags, path root -> category -> command, sibling chips), and a theme toggle.
- Interface icons are Lucide, about 17-19px.

THEMES (dark default + light toggle)
- Dark: near-black blue canvas (#070b14) with luminous neon colours.
  Violet #a78bfa (Archive & Compress), Blue #52adff (Edit & Compare), Amber #ffac51 (Build & Process), Pink #f477ad (Streams & Utilities), Mint #51efd2 (Unix root).
- Light: pale canvas (#eef2f9), white-ish panels, darker readable accents.
  Violet #6d4ae0, Blue #1a74d8, Amber #c4670a, Pink #cc2c75, Mint #0c9a80.
- Theme switch must recolour blocks, gradients, edges, particles, labels, panels and the dot grid.

CODE ORGANISATION
data.js (commands, categories, layout) / math.js (camera, bezier, colour mix) / Block3D.jsx / DagScene.jsx / Panels.jsx / UnixDag3D.jsx (composition, state) / dag.css (prefixed ldag- classes, CSS variables per theme, no Tailwind dependency). Export one self-contained <UnixDag3D defaultTheme="dark" /> component.`;
