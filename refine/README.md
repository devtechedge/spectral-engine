# Refine - Completed Polish & Next-Tier Backlog

Tracks every landed refinement alongside prioritized next-iteration opportunities for **Spectral Engine**.

Live: https://spectral-engine-chi.vercel.app. Code line: `v2.0.0`.

---

## Completed in `v2.0.0` - The Grand Optical Laboratory

### Physics & Science
- [x] Added four new solver modules with no Three.js imports: `wave/diffraction.ts`, `polarization/jones.ts`, `photonics/photonics.ts`, `imaging/imaging.ts`.
- [x] Added a verified 10-material dispersion database (`core/materials.ts`) with Sellmeier/Cauchy models, Abbe numbers, Brewster and critical angles.
- [x] Added a branching optical graph tracer with detectors and power accounting (`core/components.ts`).
- [x] Fixed the infrared Sellmeier denominator sign guard in `evalSellmeier`, caught by the new material accuracy test.
- [x] Grew the test suite to **23 passing** (`optics.test.ts` + `grandLab.test.ts`).

### Experience & UI
- [x] Added 5 department stations in 3D (`src/scene/departments/`) with live CanvasTexture read-outs, E-field glyphs, interference fringes, and fibre TIR rays.
- [x] Added 18 guided experiments across 4 tracks (`src/experiments/catalog.ts`), evaluated from live physics output with persisted completion.
- [x] Added scientific SVG charts, a physics derivations drawer, a lab notebook with CSV export, and versioned saved workspaces with validated JSON import.
- [x] Added quality profiles (`high`/`balanced`/`performance`) and department-scoped share permalinks.
- [x] Rebuilt the HUD and drawers (`LabHUD.tsx`, `GrandDrawers.tsx`, `ScientificCharts.tsx`) around the 5-department switcher and contextual inspector.

## Completed in `v1.0.0` and the Launch Pass

- [x] Corrected the prism yaw sign convention; Explore defaults to Dense Flint (`+25°`, `10.96°` spread, 7/7 hits on Screen I, zero TIR).
- [x] Switched ray cores to `NormalBlending` so overlapping wavelengths stay jewel-toned.
- [x] Fixed camera bounds, the floating ceiling rig in Experiments B & C, the mobile dock default, and glass preset wrapping.
- [x] Fixed cyclic Tailwind v4 font variables and the deprecated `iridescenceThicknessRange` property.
- [x] Isolated `next dev` into `.next-dev` and removed the `next/dynamic` SSR bailout.
- [x] Added `vercel.json`, security headers, disabled `X-Powered-By`, icon/manifest/robots/sitemap/OpenGraph assets, and the error/loading/not-found pages.
- [x] Added validated shareable URL permalinks.
- [x] Published the repo, created the git-linked Vercel project, verified the production alias, set the About/homepage/topics, and released `v1.0.0`.
- [x] Switched Dependabot to the bun ecosystem and rewrote the README to a first-visual layout.
- [x] Refreshed the seven knowledge base folders against the deployed state.
- [x] Captured five department screenshots from the live alias into `docs/screenshots/` (JPEG, 140-185 KB each) and wired them into the README.
- [x] Rebuilt the thin history into 74 granular commits (final tree verified identical) and moved tag `v1.0.0` to its equivalent commit.
- [x] Pinned TypeScript back to 5.9.3 after the 7.0.2 bump broke lint, and re-synced `bun.lock` with `package.json`.

## Next-Tier Refinement Backlog

| Priority | Item | Impact | Effort |
| --- | --- | --- | --- |
| P1 | Cut the `v2.0.0` GitHub release and tag; bump `package.json` from `0.1.0` | CHANGELOG and package metadata currently disagree | S |
| P1 | Rewrite the GitHub About for v2 (330-340 chars, five departments) | First visual still describes v1 | S |
| P1 | Upload the social preview from the live `/opengraph-image` PNG | Screenshots exist but the share card does not | S |
| P1 | Fix the mobile header nav clipping at 390 px | The mobile capture was dropped because it looks broken | S |
| P1 | Prune unused scaffold deps (`@google/genai`, `@hookform/resolvers`, `motion`, `firebase-tools`) | Smaller installs and faster CI | S |
| P1 | Delete the AI Studio prompt dump in `public/assets/aistudio/` | Ships 1,555 lines of internal prompt text publicly | S |
| P1 | Add an automated Playwright screenshot job in GitHub Actions | Prevents visual/framing regressions | M |
| P2 | Downloadable 2D SVG optical schematic export | Useful for educators and physics notes | M |
| P2 | Interactive 3D gizmo / touch drag for mirror rotation and lens rail | Tactile manipulation on tablets | L |
| P2 | Add more Schott optical glasses (`SF2`, `LaK9`, `Sapphire`) | Richer dispersion comparison | S |
| P3 | Thin-film / chromatic Fresnel edge shader on the prism | Stronger hero close-up | M |
| P3 | Dev-only FPS/draw-call diagnostic toggle | Hardware profiling | S |
