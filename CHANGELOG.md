# Changelog

All notable changes to **Spectral Engine** are documented in this file.

## [2.0.0] — 2026-12-19 — The Grand Optical Laboratory

### Added
- **5 interactive 3D research departments** sharing the Art Deco optical gallery: **Geometric Optics**, **Wave Optics** (single-slit, double-slit, N-slit grating, Fresnel approx, live `CanvasTexture` heatmap), **Polarization** (Jones/Stokes calculus, Malus's law, Brewster Fresnel reflectance, QWP/HWP/calcite birefringence, animated 3D E-field helix), **Photonics & Interferometry** (Michelson, Mach-Zehnder, step-index optical fibre TIR, two-mirror laser resonator stability), and **Imaging & Spectroscopy** (refracting telescope, compound microscope, 128-channel spectrometer).
- **10-material verified optical database** (`src/optics/core/materials.ts`) with Sellmeier & Cauchy models (N-BK7, N-SF11, Fused Silica, Borofloat 33, Optical Diamond, Sapphire, birefringent Calcite o/e rays, PMMA, Distilled Water, Dry Air STP), Abbe numbers, Brewster angles, critical angles, and dual-material comparison chart.
- **Branching optical system graph tracer** (`src/optics/core/components.ts`) supporting mirrors, 50/50 beam splitters, glass blocks, lenses, apertures, and detectors with power accounting.
- **18 genuinely playable guided experiments** across 4 tracks (`src/experiments/catalog.ts`), evaluated strictly from live physics outputs with locally persisted completion tracking.
- **Zero-dependency SVG Scientific Charts** (`src/components/ScientificCharts.tsx`), **Physics Derivations** drawer, **Lab Notebook** with CSV export, **Versioned Saved Workspaces** (JSON export/validated import), **Quality Profiles** (`high`/`balanced`/`performance`), and extended department-scoped shareable URL permalinks.
- Expanded `node:test` verification suite (`src/tests/grandLab.test.ts` + `src/tests/optics.test.ts` = 23 tests).

### Fixed
- Fixed infrared Sellmeier denominator sign guard in `evalSellmeier` (prevented clamping negative `λ² - C₃` terms to positive values), caught by the new 10-material accuracy unit test.

## [1.0.0] — 2026-12-19

### Added
- Pure TypeScript 3D geometric-optics engine (`src/optics/`) with vector reflection, Snell's law refraction, TIR, Cauchy dispersion (N-BK7, N-SF11, SiO₂, Optical Diamond), minimum deviation, and the thin-lens equation.
- Interactive 18 × 14 × 8 m 1930s Art Deco optical gallery with 100% procedural textures, PBR/physical glass materials, custom GLSL volumetric shafts & caustic projection, and pooled zero-GC ray rendering.
- Three interactive modes: **Explore**, **Experiments** (**A: Split the Light**, **B: Find the Focus**, **C: Guide the Beam**), and **Free Lab**.
- Five bounded camera presets (`1`–`5`), keyboard shortcuts (`H`, `R`, `Escape`), optional Web Audio cues, and `aria-live="polite"` experiment completion announcements.
- Validated, clamped shareable URL permalinks (`src/utils/shareState.ts`) with non-blocking **Share** copy button.
- Bespoke prism favicon (`/app/icon.svg`), statically prerendered 1200×630 OpenGraph card (`/app/opengraph-image.tsx`), Web App Manifest, `robots.txt`, `sitemap.xml`, and styled `404` / `error` / `loading` pages.
- GitHub Actions CI (`lint`, `typecheck`, `test`, `build`), Dependabot, PR template, MIT License, `vercel.json`, security headers, and cross-platform `/scripts/build.mjs`.
- Expanded 16-test `node:test` verification suite covering physics math, extreme-angle stability, diverging lenses, wavelength filtering, bounds, and URL sanitization.
- Knowledge base & OSS hubs: `/dev-memory`, `/curator`, `/journey`, `/learn`, `/oss`, `/refine`, `/github-repo-presentation`, plus `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, and `docs/DEPLOYMENT.md`.

### Fixed
- Corrected prism yaw sign convention and switched ray cores to `NormalBlending` for vivid 7-band dispersion.
- Fixed camera bounds, Experiment B/C floating ceiling rig, mobile collapsed dock default, and glass preset wrapping.
- Eliminated cyclic Tailwind v4 font CSS variables so `Cormorant Garamond`, `Manrope`, and `JetBrains Mono` load cleanly.
- Isolated `next dev` into `.next-dev` so concurrent `next build` never corrupts `.next/` manifests.
- Eliminated `next/dynamic` SSR bailout templates by loading `SpectralViewport` inside client `useEffect` (0 hydration warnings).
