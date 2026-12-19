# Spectral Engine — The Grand Optical Laboratory

Interactive 3D Art Deco optical laboratory spanning five research departments, ten verified optical materials, eighteen guided experiments, and real-time pure TypeScript physics engines.

Created for `github.com/devtechedge`.

## Screenshots

Live at [spectral-engine-chi.vercel.app](https://spectral-engine-chi.vercel.app).

![Geometric Optics gallery with the Dense Flint dispersion fan](docs/screenshots/01-overview.jpg)

| Wave Optics | Polarization |
| --- | --- |
| ![Double-slit diffraction profile](docs/screenshots/02-wave.jpg) | ![Jones calculus with a quarter-wave plate](docs/screenshots/03-polarization.jpg) |
| **Photonics & Interferometry** | **Imaging & Spectroscopy** |
| ![Michelson interferometer fringes](docs/screenshots/04-photonics.jpg) | ![128-channel spectrometer](docs/screenshots/05-imaging.jpg) |

## Five Research Departments

- **Dept. A · Geometric Optics Gallery:** Snell's law refraction, Cauchy/Sellmeier dispersion, total internal reflection, thin-lens imaging, multi-mirror routing, and branching beam-splitter optical graphs (`traceOpticalGraph`).
- **Dept. B · Wave Optics Chamber:** Single-slit diffraction, Young's double-slit interference, multi-slit gratings, coherence visibility, Fraunhofer & Fresnel-approx regimes, expanding 3D wavefront arcs, and a live `CanvasTexture` diffraction screen.
- **Dept. C · Polarization Laboratory:** 2×2 complex Jones & Stokes calculus, Malus's law, Brewster's angle Fresnel reflectance (`R_s`/`R_p`), Quarter-Wave & Half-Wave plates, calcite uniaxial birefringence, animated 3D E-field polarization vectors, and a live Stokes ellipse screen.
- **Dept. D · Photonics & Interferometry Wing:** Switchable **Michelson Interferometer** (live concentric fringe rings), **Mach-Zehnder Interferometer** (complementary D1/D2 power switching), **Step-Index Optical Fibre** (NA, acceptance cone, bend loss), and **Two-Mirror Laser Resonator** (`g₁g₂` stability & FSR).
- **Dept. E · Imaging & Spectroscopy Observatory:** Switchable **Refracting Telescope** (angular magnification & Rayleigh limit), **Compound Microscope** (Abbe resolution), and **128-Channel Spectrometer** (Hydrogen, Sodium, Mercury, and Mystery mixed spectra).

## Features & Tools

- **18 Guided Experiments (`Labs`)** across 4 tracks (Geometric, Wave, Polarization, Photonics) evaluated strictly from live physics outputs with locally persisted progress.
- **10-Material Dispersion Database (`Charts`)** with Sellmeier/Cauchy curves, Abbe numbers, critical/Brewster angles, and dual-material comparison plots.
- **Scientific SVG Charts & Physics Derivations** showing governing equations, live variables, and honest model assumptions.
- **Lab Notebook & Saved Workspaces** persisted locally with CSV notebook export and validated JSON workspace import/export.
- **Quality Profiles (`Settings`)** (`High` / `Balanced` / `Performance`) plus department-scoped **Shareable Permalinks**.

## Controls & Keyboard Shortcuts

- **Orbit / Zoom / Pan:** Drag, scroll, or right-drag in the 3D viewport.
- **Select Instrument:** Click directly on any optical instrument or choose it from the bottom dock.
- **`1` – `5`:** Switch camera presets (Overview, Apparatus, Workbench, Ray Path, Free View).
- **`H`:** Collapse or expand the control dock.
- **`R`:** Reset the current mode or experiment.
- **`Escape`:** Close the Physics reference panel.

## Architecture

- `src/optics/` — Independent pure TypeScript geometric-optics engine (vector math, Snell's law refraction, total internal reflection, Cauchy dispersion, thin-lens equation, prism minimum deviation, ray tracer).
- `src/scene/` — Procedural CanvasTextures, PBR/physical glass material library, Art Deco gallery architecture, multi-part instrument builders, and pooled volumetric ray renderer.
- `src/shaders/` — Custom GLSL volumetric light shaft and caustic projection shaders.
- `src/cameras/` — Five curated camera presets with smooth damped transitions.
- `src/state/` — Zustand store synchronously updating simulation state.
- `src/utils/` — Shareable URL serialization/validation, canonical site URL resolver, and optional Web Audio interaction sounds.
- `src/components/` — Three.js viewport wrapper, Art Deco HUD, error boundary, and WebGL2 fallback.
- `src/tests/` — Node unit tests covering dispersion, reflection, refraction, TIR, thin-lens math, experiment completion logic, edge-case finiteness, and URL permalink validation.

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

- [`dev-memory/`](dev-memory/README.md) — Architecture invariants, sign conventions, rendering trade-offs, and debugging memory.
- [`curator/`](curator/README.md) — Visual, material, texture, camera, and scientific preset catalog.
- [`journey/`](journey/README.md) — Chronological engineering log from prototype through v1.0.0 hardening.
- [`learn/`](learn/README.md) — Interactive physics & graphics guide with deep links into the lab.
- [`oss/`](oss/README.md) — Open-source readiness hub, contributor entry points, and good first issues.
- [`refine/`](refine/README.md) — Completed v1.0.0 polish ledger and next-tier roadmap.
- [`github-repo-presentation/`](github-repo-presentation/README.md) — Repo metadata, badges, executive summary, screenshot checklist, and release copy.
- Governance: [`CONTRIBUTING.md`](CONTRIBUTING.md) · [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) · [`SECURITY.md`](SECURITY.md) · [`CHANGELOG.md`](CHANGELOG.md)

## License

MIT — see [`LICENSE`](LICENSE).
