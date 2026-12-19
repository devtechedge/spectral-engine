# Spectral Engine

Interactive 3D Art Deco optical laboratory modeling reflection, Snell's law refraction, Cauchy dispersion, thin-lens convergence, and multi-mirror beam routing in real time.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-d4ad64?style=flat-square&logo=vercel&labelColor=09111d)](https://spectral-engine-chi.vercel.app)
[![CI](https://github.com/devtechedge/spectral-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/devtechedge/spectral-engine/actions/workflows/ci.yml)
[![Next.js](https://img.shields.io/badge/Next.js-15-09111d?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-09111d?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-09111d?style=flat-square&logo=three.dot.js)](https://threejs.org/)
[![License](https://img.shields.io/badge/License-MIT-d4ad64?style=flat-square&labelColor=09111d)](LICENSE)

---

## Live Demo

**[https://spectral-engine-chi.vercel.app](https://spectral-engine-chi.vercel.app)**

> **Status:** Client-side only simulation with no backend, database, or API keys required. Textures, geometry, shaders, icons, OpenGraph cards, and optional Web Audio cues are all procedural and self-contained.

---

## Features

- **Real-time ray tracing:** Pure TypeScript geometric-optics engine computing reflection, Snell's law refraction, total internal reflection, Cauchy dispersion, and thin-lens focusing (`1/f = 1/d_o + 1/d_i`).
- **Three modes:** Explore, Free Lab, and guided Experiments:
  - **A - Split the Light:** Rotate the prism to separate a full spectrum onto Screen I without total internal reflection.
  - **B - Find the Focus:** Slide the converging lens and Screen II along the rail until the beam converges on the reticle.
  - **C - Guide the Beam:** Aim Mirror A and Mirror B through both apertures onto the bullseye target on Screen III.
- **Glass presets (Cauchy model):** Crown Glass (`N-BK7`), Dense Flint (`N-SF11`), Fused Silica (`SiO2`), and Optical Diamond (`C-Ref`), with 7 toggleable spectral bands (`680 nm - 410 nm`).
- **Shareable state:** Copy a validated URL encoding mode, experiment, glass preset, angles, rail positions, and active wavelengths (for example `/?mode=experiments&exp=C&mA=-135&mB=45`).
- **Procedural 3D gallery:** 18 x 14 x 8 m Art Deco space with brass-gimbal prism, optical rail, concave and plane mirrors, skylight shafts, and three calibrated projection screens.

---

## Controls

| Input | Action |
| --- | --- |
| Drag / Scroll / Right-drag | Orbit, zoom, and pan |
| Click instrument | Select optical instrument |
| `1` - `5` | Switch camera presets |
| `H` | Collapse or expand control dock |
| `R` | Reset current mode or experiment |
| `Esc` | Close Physics reference panel |

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router), React 19 |
| Language | TypeScript 5 |
| 3D & Shaders | Three.js, custom GLSL, procedural CanvasTextures |
| State | Zustand, validated URL query state |
| Styling | Tailwind CSS v4 |
| Hosting & CI | Vercel, GitHub Actions, Bun |

---

## Quick Start

```bash
bun install
bun run dev
```

Verify locally (also works with `npm run <script>`):

```bash
bun run lint
bun run typecheck
bun test src/tests/optics.test.ts
bun run build
```

---

## Limitations

- Uses geometric ray optics rather than a full wave-optics diffraction solver or spectral path tracer.
- Volumetric skylight shafts, dust particles, and caustic rings are real-time visual approximations.
- Software WebGL environments automatically fall back to single-pass glass rendering while keeping geometry and optical math identical.

---

## License

MIT. See [LICENSE](LICENSE).
