# GitHub Repository Presentation Kit — `devtechedge/spectral-engine`

Copy-paste metadata, badges, visual showcase plan, and release notes to make `github.com/devtechedge/spectral-engine` stand out immediately to engineers, hiring managers, educators, and investors.

---

## 1. Repository Metadata (GitHub → Settings → About)

- **Repository Name:** `spectral-engine`
- **Description (under 160 chars):**
  > Interactive 3D Art Deco optical laboratory built with Next.js 15, Three.js & TypeScript — real-time Snell's law, Cauchy dispersion, thin-lens & mirror physics.
- **Website:** Your deployed Vercel production URL (e.g. `https://spectral-engine.vercel.app`)
- **Topics:**
  `threejs` `nextjs` `typescript` `optics` `physics-simulation` `webgl` `glsl` `art-deco` `scientific-visualization` `interactive-3d` `zustand` `tailwindcss` `portfolio`
- **Social Preview Image:** Download the statically generated PNG from `/opengraph-image` (`1200×630`) or upload it under **Settings → General → Social preview**.

## 2. Recommended Top-of-README Badge Strip

Replace `YOUR_DEPLOY_URL` once live on Vercel:

```markdown
![CI](https://github.com/devtechedge/spectral-engine/actions/workflows/ci.yml/badge.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-d4ad64.svg)
![Next.js 15](https://img.shields.io/badge/Next.js-15-09111d.svg)
![Three.js](https://img.shields.io/badge/Three.js-WebGL2-09111d.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6.svg)
```

## 3. Pinned Repository Elevator Pitch (1 Sentence)

> A zero-asset-fetch, 1930s Art Deco 3D optical bench where every ray path is computed live via Snell's law, Cauchy dispersion, and thin-lens geometry — complete with guided experiments, shareable URL permalinks, and a 16-test pure TypeScript physics core.

## 4. VC / Hiring-Manager Executive Summary

> **Spectral Engine** demonstrates full-stack creative engineering discipline rather than just shader eye candy. The optical physics engine (`src/optics/`) is completely decoupled from Three.js and verified by 16 deterministic unit tests covering Cauchy dispersion, TIR, minimum deviation, thin-lens imaging, numerical stability across extreme angles, and hostile URL parameter sanitization. All textures, shaders, sound cues, icons, and social preview cards are generated procedurally with zero external runtime asset dependencies, and the renderer degrades gracefully on software WebGL without breaking optical math. Build isolation (`.next-dev` vs `.next`), zero-warning ESLint/TypeScript/build CI, security headers, and strict client-side hydration round out production readiness.

## 5. Recommended Screenshot & Demo GIF Order

Capture these 4 shots on a hardware GPU and commit them under `docs/media/` for the README gallery:

1. **Hero Shot (`overview`):** Explore mode with Dense Flint dispersion fan across Screen I.
2. **Close-Up (`apparatus`):** Brass gimbal, extended spindle, and refracting prism beam inside glass.
3. **Experiment C Solved (`rayPath`):** Both mint-green apertures glowing, beam centered at `0.0 cm` on Screen III.
4. **Mobile Portrait (`390×844`):** Unobstructed vertical framing with collapsed `Show Controls` tab.

## 6. `v1.0.0` GitHub Release Copy

**Tag:** `v1.0.0`  
**Title:** `Spectral Engine v1.0.0 — Interactive 3D Art Deco Optical Laboratory`

```markdown
### Highlights
- **Real-time 3D geometric-optics engine** (`src/optics/`) implementing vector reflection, Snell's law refraction with total internal reflection, Cauchy dispersion across 4 glass presets (N-BK7, N-SF11, SiO₂, Optical Diamond), and the thin-lens equation.
- **1930s Art Deco optical gallery** with 100% procedural CanvasTextures, PBR brass/walnut/glass materials, custom GLSL skylight shafts & caustic projection, and pooled zero-GC ray rendering.
- **Three modes & guided labs:** Explore, Experiments (A: Split the Light, B: Find the Focus, C: Guide the Beam), and Free Lab.
- **Shareable URL permalinks** with strict allowlisting, finite checks, and physical clamping.
- **Production-ready deployment:** zero required env vars, static 1200×630 OpenGraph card, custom prism favicon, security headers, full GitHub Actions CI, and 16 passing unit tests.

### Honest Scope Note
Spectral Engine is an interactive geometric-optics simulation rather than a full wave-optics/diffraction solver. All textures, geometries, and optional Web Audio sounds are generated locally.
```
