# GitHub Repository Presentation Kit - `devtechedge/spectral-engine`

Copy-paste metadata, badges, visual showcase plan, and release notes for `github.com/devtechedge/spectral-engine`.

Last verified: 20 Dec 2026 against the live repository (`main` at `3871bdf`, code line `v2.0.0`).

---

## 1. Current Metadata (applied, now stale)

- **Description** (339 characters, still describes v1):

  > Interactive 3D Art Deco optical laboratory modeling reflection, Snell's law refraction, Cauchy dispersion, thin-lens convergence, and multi-mirror beam routing. Features guided experiments, four glass presets, seven spectral bands, shareable URLs, and five views. Built with Next.js 15, TypeScript, Three.js, and Zustand; client-side only.

- **Homepage:** `https://spectral-engine-chi.vercel.app`
- **Topics (11):** `glsl-shaders` `interactive-3d` `nextjs` `optics` `physics-simulation` `ray-tracing` `tailwindcss` `threejs` `typescript` `webgl` `zustand`
- **Latest release:** `v1.0.0` (no `v2.0.0` tag yet, even though `CHANGELOG.md` declares 2.0.0).

## 2. Proposed v2 Description (not applied)

Measured at **337 characters** (band is 330-340, hard cap 340):

> Interactive 3D Art Deco optical laboratory with five research departments: geometric optics, wave diffraction, polarization, photonics and imaging. Ten verified materials, eighteen guided experiments, interactive SVG charts, a lab notebook, and validated shareable permalinks. Next.js 15, TypeScript, Three.js, Zustand; client-side only.

Apply only after Dev approves the wording:

```powershell
gh repo edit devtechedge/spectral-engine --description "<the text above>"
gh api repos/devtechedge/spectral-engine --jq '{n: (.description|length), description}'
```

## 3. Shipped Top-of-README Badge Strip

```markdown
[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-d4ad64?style=flat-square&logo=vercel&labelColor=09111d)](https://spectral-engine-chi.vercel.app)
[![CI](https://github.com/devtechedge/spectral-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/devtechedge/spectral-engine/actions/workflows/ci.yml)
[![Next.js](https://img.shields.io/badge/Next.js-15-09111d?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-09111d?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-09111d?style=flat-square&logo=three.dot.js)](https://threejs.org/)
[![License](https://img.shields.io/badge/License-MIT-d4ad64?style=flat-square&labelColor=09111d)](LICENSE)
```

The CI badge is honest: the check-run "Lint, Typecheck, Test & Build" is `success` on `main` HEAD (20 Dec 2026).

## 4. One-Sentence Pitch

> A zero-asset-fetch, 1930s Art Deco 3D optical laboratory where five research departments compute every ray, fringe, Jones vector, and interference pattern live in pure TypeScript, with eighteen guided experiments and validated shareable permalinks.

## 5. Technical Summary

**Spectral Engine** is a creative engineering showcase rather than shader eye candy alone. The physics layer (`src/optics/`) is fully decoupled from Three.js and verified by 23 deterministic unit tests covering Cauchy and Sellmeier dispersion, TIR, minimum deviation, thin-lens imaging, diffraction, Jones calculus, interferometry, numerical stability across extreme angles, and hostile URL parameter sanitization. All textures, shaders, sound cues, icons, and social preview cards are generated procedurally with zero external runtime asset dependencies, and the renderer degrades through quality profiles on software WebGL without changing the optical math. Build isolation (`.next-dev` versus `.next`), zero-warning ESLint/TypeScript/build CI, security headers, and strict client-side hydration round out production readiness.

## 6. Screenshot Plan (pending)

No `docs/screenshots/` directory exists yet. Capture these 5 shots on a hardware GPU and commit them for the README gallery:

1. **Hero Shot (`overview`):** Geometric Optics department with the Dense Flint dispersion fan across Screen I.
2. **Wave Chamber:** Double-slit interference profile with the live diffraction heatmap.
3. **Polarization Lab:** Stokes ellipse plus the 3D E-field helix with a quarter-wave plate active.
4. **Photonics Wing:** Michelson interferometer fringe rings, or the Mach-Zehnder complementary outputs.
5. **Mobile Portrait (`390×844`):** Unobstructed vertical framing with the collapsed control dock.

Use kebab-case names (`01-overview.png`, `02-wave.png`, ...) and push binaries with GitHub Desktop rather than the web file editor.

## 7. Social Preview (pending)

No API exists. Download the `1200×630` PNG from https://spectral-engine-chi.vercel.app/opengraph-image and upload it under Settings > General > Social preview, then confirm the page's `og:image` switches from `opengraph.githubassets.com` to `repository-images.githubusercontent.com`.

## 8. `v2.0.0` Release Notes (draft, not published)

Create after Dev approves a tag. `CHANGELOG.md` already contains the full entry.

**Tag:** `v2.0.0`
**Title:** `Spectral Engine v2.0.0 - The Grand Optical Laboratory`

```markdown
### Highlights
- **Five research departments:** Geometric Optics, Wave Optics, Polarization, Photonics & Interferometry, and Imaging & Spectroscopy.
- **10-material verified optical database** with Sellmeier and Cauchy models, Abbe numbers, Brewster and critical angles.
- **18 guided experiments** across 4 tracks, evaluated from live physics output.
- **Branching optical graph tracer** for mirrors, beam splitters, glass blocks, lenses, apertures, and detectors.
- **Scientific SVG charts, physics derivations, lab notebook with CSV export, saved workspaces, quality profiles, and department-scoped permalinks.**
- **23 passing unit tests** across `optics.test.ts` and `grandLab.test.ts`.

### Fixed
- Infrared Sellmeier denominator sign guard in `evalSellmeier`, caught by the new material accuracy test.

### Honest Scope Note
Spectral Engine remains an interactive geometric-optics and instrument simulation, not a production optical design package. All textures, geometries, and optional Web Audio sounds are generated locally.
```

## 9. Verification Checklist

| Item | State |
| --- | --- |
| About description (339 chars, v1 text) | Applied, needs v2 rewrite |
| Homepage URL | Done |
| Topics (11) | Done |
| README first-visual layout | Done (v2 rewrite landed) |
| CI badge backed by a real success | Done (`3871bdf`) |
| Release `v2.0.0` | Pending (only `v1.0.0` exists) |
| `package.json` version | Pending (still `0.1.0`) |
| Screenshots in `docs/screenshots/` | Pending |
| Social preview upload | Pending (manual, no API) |
