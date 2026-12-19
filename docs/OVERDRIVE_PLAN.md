# Spectral Engine — Overdrive Transformation Plan

## Mission
Transform **Spectral Engine** from a single-room geometric-optics showcase into **The Grand Optical Laboratory**: a 5-department, 18-experiment, scientifically rigorous interactive 3D optical research institution while keeping 100% backward compatibility with the existing Geometric Optics engine, zero runtime secrets, zero external asset fetches, and software-WebGL safety.

## Architecture Overview

1. **Preserved Foundation** (`src/optics/types.ts`, `math.ts`, `tracer.ts`, `src/scene/gallery.ts`, `instruments.ts`, `rayRenderer.ts`, `src/tests/optics.test.ts`): all 16 existing tests and Explore / Exp A–C / Free Lab behaviors remain intact.
2. **Modular Physics Layer** (pure deterministic TypeScript, zero Three.js imports):
   - `src/optics/core/materials.ts` — 10-material Sellmeier/Cauchy database with published coefficients, Abbe numbers, provenance, and dispersion curve comparison.
   - `src/optics/core/components.ts` — Generic `OpticalComponent` model and branching `traceOpticalGraph()` engine (beam splitters, glass blocks, lenses, mirrors, apertures, detectors).
   - `src/optics/wave/diffraction.ts` — Single-slit, double-slit, N-slit grating (Fraunhofer + simplified Fresnel factor), coherence visibility, intensity profiles.
   - `src/optics/polarization/jones.ts` — Jones calculus (2×2 complex), Stokes/Mueller helpers, Malus's law, Fresnel s/p reflectance, Brewster's angle, QWP/HWP, calcite birefringence.
   - `src/optics/photonics/photonics.ts` — Step-index optical fibre (NA, acceptance, TIR, attenuation, bend loss), Michelson & Mach-Zehnder interferometers, two-mirror laser resonator stability (`g₁g₂`).
   - `src/optics/imaging/imaging.ts` — Refracting telescope (magnification, Rayleigh limit), compound microscope (NA, Abbe resolution), prism/grating spectrometer (128-channel detector + reference/mystery sources).
3. **Experiments, Persistence & Sharing**:
   - `src/labs/registry.ts` — 5 department definitions, stations, camera presets, and metadata.
   - `src/experiments/catalog.ts` — 18 guided experiments across 4 tracks, evaluated strictly from live physics output.
   - `src/utils/workspaces.ts` — Versioned local workspace persistence (schema v2), JSON export/import validation, migration, lab notebook + CSV export.
   - `src/utils/shareState.ts` — Extended validated URL permalink serialization covering departments, stations, materials, experiments, and key physics parameters.
4. **3D Department Stations** (`src/scene/departments/`):
   - Dedicated Art Deco 3D builders (`waveStation.ts`, `polarizationStation.ts`, `photonicsStation.ts`, `imagingStation.ts`) with live procedural `CanvasTexture` measurement displays, electric-field polarization glyphs, interference fringes, fibre TIR rays, and pickable instruments.
   - Unified inside `SpectralViewport.tsx` with quality profiles (`high`, `balanced`, `performance`), camera presets per department, and full resource disposal.
5. **Scientific Instrument UI**:
   - Clean 5-department switcher, contextual instrument inspector, live telemetry, interactive SVG scientific charts (`ScientificCharts.tsx`), 18-experiment catalogue drawer, lab notebook + CSV export, saved workspaces, physics equation derivations, and graphics quality settings.
6. **Verification Gate**:
   - `bun run lint` (0 errors, 0 warnings)
   - `bun run typecheck` (0 errors)
   - `bun run test` (existing 16 + expanded grand-lab tests passing)
   - `bun run build` (0 warnings, `.next` manifests + standalone intact)
   - Headless Chromium QA across `1440×900`, `1280×800`, `844×390`, `390×844`, and `360×800`.
