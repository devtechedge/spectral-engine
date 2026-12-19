# Journey - Building Spectral Engine

A chronological log of how **Spectral Engine** evolved from concept to a deployed five-department optical laboratory.

Live: https://spectral-engine-chi.vercel.app. Current product line: `v2.0.0`.

---

## Phase 1 - Pure Geometric-Optics Foundation
- Built an independent, testable TypeScript optics engine under `src/optics/` (`types.ts`, `math.ts`, `tracer.ts`).
- Implemented 3D vector reflection, Snell's law refraction with total internal reflection (TIR), Cauchy dispersion across 4 optical glasses, minimum-deviation prism math, and the thin-lens equation (`1/f = 1/dₒ + 1/dᵢ`).
- Defined shared physical constants (`GALLERY`, `SCREEN_DIMS`, `MIRROR_DIMS`, `EXP_C_APERTURES`) so rendered geometry matches simulated ray intersections exactly.

## Phase 2 - Art Deco Gallery & Multi-Part Instruments
- Generated every texture procedurally via HTML5 Canvas (`src/scene/textures.ts`) and built a physically based material library (`src/scene/materials.ts`) with hardware/software WebGL fallbacks.
- Constructed the `18 × 14 × 8 m` gallery (`src/scene/gallery.ts`) with instanced fluted pilasters, a ribbed skylight oculus, volumetric daylight shaft shader, central engraved optical table, framed wall charts, walnut cabinets, and restrained dust.
- Modeled multi-part instruments (`src/scene/instruments.ts`): brass-gimbal prism, collimated light source with iris, optical rail with converging/diverging lenses, plane mirrors A & B, concave mirror, aperture rings, and Screens I-III.
- Implemented a pooled zero-GC ray renderer (`src/scene/rayRenderer.ts`).

## Phase 3 - Modes, Controls & Browser QA Rounds
- **Round 1:** Repositioned parked mirrors out of the beam path; anchored tension rods to a ceiling crown ring; toned down dust; removed plaster streaks; fixed the `iridescenceThicknessRange` deprecation.
- **Prism sign fix:** Corrected a flipped sign in `computeOptimalPrismYawDeg`, defaulted Explore to Dense Flint (`yaw = +25°`, `10.96°` spread, 7/7 hits on Screen I), and switched ray cores to `NormalBlending`.
- **Round 2:** Pulled camera presets inside the walls; grouped the ceiling rig so Experiments B & C can hide it; hid mirrors in Experiment B; shortened mobile labels; rendered synchronously on resize in software WebGL.
- **Round 3:** Reframed the Ray Path camera for Experiment C; collapsed the mobile dock; wrapped glass preset buttons.

## Phase 4 - Deployment & Hydration Hardening
- **Build isolation:** Diagnosed concurrent `next dev` / `next build` races corrupting `.next/routes-manifest.json` (`Invariant: no direct app page entry found for /_not-found`). Isolated dev output into `.next-dev` and forced `NODE_ENV=production` in `scripts/build.mjs`.
- **Hydration determinism:** Removed the `next/dynamic(..., { ssr: false })` bailout template by loading `SpectralViewport` inside `useEffect`, giving identical SSR and initial client HTML.

## Phase 5 - GitHub & Vercel Audit Pass
- Eliminated unused `hooks/use-mobile.ts` and legacy `.eslintrc.json`; enabled ESLint during builds; added `vercel.json`, CI, PR template, Dependabot, MIT `LICENSE`, and `docs/DEPLOYMENT.md`.
- Fixed cyclic Tailwind v4 font variables; added `icon.svg`, the static OpenGraph card, manifest, robots, sitemap, and the error/loading/not-found pages.
- Built validated shareable URL permalinks and expanded tests from 10 to **16**.

## Phase 6 - Public Launch & Presentation Polish (19-20 Dec 2026)
- Published the repository under MIT and created the git-linked Vercel project `spectral-engine` (team `devtechedge1`, framework `nextjs`, `ssoProtection: null`, `NEXT_PUBLIC_SITE_URL` set to the production alias).
- Verified the production alias READY with HTTP 200 on `/`, a deep link, `/icon.svg`, `/manifest.webmanifest`, `/robots.txt`, `/sitemap.xml`, and `/opengraph-image`; 404 on an unknown route; security headers present with `X-Powered-By` stripped.
- Switched Dependabot to the bun ecosystem; set GitHub About, homepage, and 11 topics; published release `v1.0.0`.
- Rewrote the README to a first-visual layout and set the canonical default URL in `src/utils/siteUrl.ts`.

## Phase 7 - The Grand Optical Laboratory (`v2.0.0`, 19 Dec 2026)
- Expanded from one geometric-optics room into **5 departments**: Geometric Optics, Wave Optics, Polarization, Photonics & Interferometry, and Imaging & Spectroscopy.
- Added a **modular physics layer** with no Three.js imports: `core/materials.ts` (10 verified materials with Sellmeier/Cauchy models, Abbe, Brewster and critical angles), `core/components.ts` (branching optical graph tracer with detectors), `wave/diffraction.ts`, `polarization/jones.ts`, `photonics/photonics.ts`, and `imaging/imaging.ts`.
- Added **18 guided experiments** across 4 tracks (`src/experiments/catalog.ts`), evaluated only from live physics output, with locally persisted completion.
- Added **5 3D department stations** (`src/scene/departments/`) with live CanvasTexture read-outs, polarization glyphs, interference fringes, and fibre TIR rays, plus quality profiles (`high`/`balanced`/`performance`).
- Added the scientific instrument UI: SVG charts, physics derivations drawer, lab notebook with CSV export, versioned saved workspaces with validated JSON import, and department-scoped share permalinks.
- Fixed an infrared Sellmeier denominator sign bug in `evalSellmeier`, caught by the new material accuracy test. Test suite now **23 passing** across `optics.test.ts` and `grandLab.test.ts`.
- Planning document: `docs/OVERDRIVE_PLAN.md`.

## Current State (20 Dec 2026)
- Public, deployed, 74 commits on `main`, 23/23 tests passing locally.
- History rebuilt on 20 Dec 2026: the thin bulk-import history was replayed into granular commits (merges linearized, the four mega-commits split), with the final tree verified identical to the previous `main`. Tag `v1.0.0` was moved to its equivalent commit and `main` was force-pushed.
- Screenshots added: five department captures in `docs/screenshots/`, wired into the README.
- Open inconsistency: the code is `v2.0.0` in the CHANGELOG but no `v2.0.0` GitHub release or tag exists (latest release is `v1.0.0`), `package.json` still says `0.1.0`, and the GitHub About description still describes the v1 feature set.
- Still missing: an uploaded social preview.
- Known bug: at 390 px the mobile header nav clips its labels.
- Dependabot PRs were merged on 20 Dec; the TypeScript 7 bump broke lint (`typescript-eslint does not support TS 7.0`) and was pinned back to 5.9.3, and `bun.lock` was re-synced with `package.json` to unblock CI.
