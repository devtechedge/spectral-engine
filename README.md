# Spectral Engine

Interactive 3D Art Deco optical laboratory exploring reflection, Snell's law refraction, Cauchy dispersion, thin-lens convergence, and multi-mirror beam routing.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-spectral--engine--chi.vercel.app-d4ad64?style=flat-square&labelColor=09111d)](https://spectral-engine-chi.vercel.app)
[![CI](https://github.com/devtechedge/spectral-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/devtechedge/spectral-engine/actions/workflows/ci.yml)
![Next.js 15](https://img.shields.io/badge/Next.js-15-09111d?style=flat-square)
![Three.js](https://img.shields.io/badge/Three.js-0.187-09111d?style=flat-square)
![License: MIT](https://img.shields.io/badge/License-MIT-d4ad64?style=flat-square&labelColor=09111d)

## Live Demo

**[spectral-engine-chi.vercel.app](https://spectral-engine-chi.vercel.app)**

> Client-side only interactive simulation with zero backend, database, or API key requirements. All textures, geometries, shaders, icons, OpenGraph cards, and optional Web Audio cues are procedural and self-contained. Light paths use geometric ray optics rather than a full wave-optics diffraction solver.

## Overview

Spectral Engine models an 18 × 14 × 8 m 1930s Art Deco scientific gallery anchored by a monumental suspended brass-gimbal dispersion prism, a collimated white-light source, movable converging/diverging lenses on a precision optical rail, articulated plane mirrors, a curved concave mirror, and three calibrated projection screens.

All light paths are calculated in real time using a pure TypeScript 3D geometric-optics ray tracer rather than pre-baked animations.

## Modes & Guided Experiments

- **Explore:** Freely inspect the laboratory, switch between five camera presets, select instruments in 3D, change optical glass presets, and toggle individual spectral wavelengths (680 nm – 410 nm).
- **Experiments:**
  - **A - Split the Light:** Rotate the central prism until a clearly separated spectrum illuminates Screen I without total internal reflection.
  - **B - Find the Focus:** Move the converging lens and Screen II along the optical rail until the focal spot converges according to `1/f = 1/dₒ + 1/dᵢ`.
  - **C - Guide the Beam:** Orient Mirror A and Mirror B so the beam threads sequentially through Aperture 1 and Aperture 2 onto the bullseye target on Screen III.
- **Free Lab:** Adjust source aperture, beam intensity, prism rotation, optical glass presets, lens type/focal length, mirrors, and active wavelength bands without prescribed objectives.
- **Shareable Permalinks:** Click **Share** in the control dock to copy a validated URL encoding the current mode, experiment, glass preset, angles, lens rail state, and active wavelengths (e.g. `/?mode=experiments&exp=C&mA=-135&mB=45`).

## Controls & Keyboard Shortcuts

- **Orbit / Zoom / Pan:** Drag, scroll, or right-drag in the 3D viewport.
- **Select Instrument:** Click directly on any optical instrument or choose it from the bottom dock.
- **`1` – `5`:** Switch camera presets (Overview, Apparatus, Workbench, Ray Path, Free View).
- **`H`:** Collapse or expand the control dock.
- **`R`:** Reset the current mode or experiment.
- **`Escape`:** Close the Physics reference panel.

## Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router), React 19 |
| Language | TypeScript (strict) |
| 3D Rendering | Three.js, custom GLSL shaders, procedural CanvasTextures |
| State | Zustand (synchronous updates, validated URL permalinks) |
| Styling | Tailwind CSS v4 |
| Runtime & CI | Bun (`bun.lock`), Node 22, GitHub Actions, Vercel |

## Architecture

- `src/optics/` - Independent pure TypeScript geometric-optics engine (vector math, Snell's law refraction, total internal reflection, Cauchy dispersion, thin-lens equation, prism minimum deviation, ray tracer).
- `src/scene/` - Procedural CanvasTextures, PBR/physical glass material library, Art Deco gallery architecture, multi-part instrument builders, and pooled volumetric ray renderer.
- `src/shaders/` - Custom GLSL volumetric light shaft and caustic projection shaders.
- `src/cameras/` - Five curated camera presets with smooth damped transitions.
- `src/state/` - Zustand store synchronously updating simulation state.
- `src/utils/` - Shareable URL serialization/validation, canonical site URL resolver, and optional Web Audio interaction sounds.
- `src/components/` - Three.js viewport wrapper, Art Deco HUD, error boundary, and WebGL2 fallback.
- `src/tests/` - Node unit tests covering dispersion, reflection, refraction, TIR, thin-lens math, experiment completion logic, edge-case finiteness, and URL permalink validation.

## Development & Verification

```bash
bun install
bun run dev
```

Canonical verification commands (also enforced in `.github/workflows/ci.yml`):

```bash
bun run lint
bun run typecheck
bun run test
bun run build
```

All commands also work with `npm run <script>`.

## Deployment (Vercel & GitHub)

- **Zero required environment variables:** No API keys, database, or OAuth configuration are needed.
- **Optional variable:** `NEXT_PUBLIC_SITE_URL` overrides the auto-detected `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` for OpenGraph, `robots.txt`, and `sitemap.xml`.
- **Full runbook:** See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) and [`vercel.json`](vercel.json).
- **Dev/build isolation:** `next.config.ts` routes `next dev` output to `.next-dev` and production builds/servers to `.next`, preventing manifest races if a dev server is active during build.

## Optical Glass Presets (Cauchy Model)

`n(λ_μm) = A + B / λ_μm²`

- **Crown Glass (N-BK7):** `A = 1.5046`, `B = 0.00420` (Abbe `Vd ≈ 64.2`)
- **Dense Flint (N-SF11):** `A = 1.7280`, `B = 0.01342` (Abbe `Vd ≈ 25.8`)
- **Fused Silica (SiO₂):** `A = 1.4492`, `B = 0.00354` (Abbe `Vd ≈ 67.8`)
- **Optical Diamond (C-Ref):** `A = 2.3820`, `B = 0.01290` (Abbe `Vd ≈ 55.3`)

## Honest Limitations

- This is an interactive **geometric-optics** simulation rather than a full wave-optics diffraction solver or spectral path tracer.
- Volumetric skylight shafts, dust particles, and beneath-prism caustic rings are stylized real-time approximations for clarity and interactive frame rates.
- On software WebGL renderers (headless Chromium / no-GPU environments), physical transmission, shadows, and bloom post-processing automatically fall back to lightweight single-pass glass rendering while preserving identical scene geometry, materials, and optical math.
- All textures, geometries, social preview images, icons, and optional Web Audio interaction sounds are 100% self-contained with zero external runtime asset requests.
- Unused starter scaffold packages (`@google/genai`, `@hookform/resolvers`, `motion`, `firebase-tools`) are documented in `docs/DEPLOYMENT.md` for optional future pruning.

## Project Knowledge Base & OSS

- [`dev-memory/`](dev-memory/README.md) - Architecture invariants, sign conventions, rendering trade-offs, and debugging memory.
- [`curator/`](curator/README.md) - Visual, material, texture, camera, and scientific preset catalog.
- [`journey/`](journey/README.md) - Chronological engineering log from prototype through v1.0.0 hardening.
- [`learn/`](learn/README.md) - Interactive physics & graphics guide with deep links into the lab.
- [`oss/`](oss/README.md) - Open-source readiness hub, contributor entry points, and good first issues.
- [`refine/`](refine/README.md) - Completed v1.0.0 polish ledger and next-tier roadmap.
- [`github-repo-presentation/`](github-repo-presentation/README.md) - Repo metadata, badges, executive summary, screenshot checklist, and release copy.
- Governance: [`CONTRIBUTING.md`](CONTRIBUTING.md) · [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) · [`SECURITY.md`](SECURITY.md) · [`CHANGELOG.md`](CHANGELOG.md)

## License

MIT - see [`LICENSE`](LICENSE).
