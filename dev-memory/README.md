# Developer Memory - Spectral Engine

Institutional technical memory capturing hard-won invariants, sign conventions, rendering trade-offs, and debugging lessons discovered while building **Spectral Engine**. Read this before modifying optics math, Three.js materials, Next.js build configuration, or deployment scripts.

Live: https://spectral-engine-chi.vercel.app. Current product line: `v2.0.0` (Grand Optical Laboratory, 19 Dec 2026).

---

## 1. Optical Coordinate & Sign Invariants

- **Right-handed Three.js `rotateY`:** The equilateral prism apex points toward local `+Z` at `yaw = 0°`. A **positive** `prismYawDeg` rotates the prism so a beam entering along `+X` refracts cleanly toward `-Z` (toward **Screen I**) without hitting total internal reflection (TIR).
- **Minimum-deviation formula (`src/optics/tracer.ts`):**
  ```ts
  computeOptimalPrismYawDeg(n) = Math.asin(clamp(n * 0.5, 0, 1)) * RAD_TO_DEG - 30;
  ```
  - For **Dense Flint (N-SF11)**, `yaw = +25°` produces a ~`10.96°` dispersion spread with all 7 bands (`680-410 nm`) hitting Screen I and zero TIR.
  - For **Crown Glass (N-BK7)**, optimal yaw is ~`+19.3°`.
- **Single source of truth for dimensions:** `GALLERY`, `SCREEN_DIMS`, `MIRROR_DIMS`, and `EXP_C_APERTURES` in `src/optics/tracer.ts` drive both ray-tracing intersections and Three.js mesh placement. Never hardcode duplicate instrument coordinates in `src/scene/instruments.ts`.
- **Sellmeier denominator sign (`src/optics/core/materials.ts`):** `evalSellmeier` must keep the true sign of `λ² - C₃`. Clamping a negative denominator to a positive value silently corrupts infrared indices; the 10-material accuracy test is the guard that catches it.
- **Physics layer stays pure:** `src/optics/` (including `core/`, `wave/`, `polarization/`, `photonics/`, and `imaging/`) imports no Three.js, so every solver remains unit-testable under Node.

## 2. Rendering & Visual Invariants

- **Spectral ray blending (`src/scene/rayRenderer.ts`):** Core beam cylinders **must** use `THREE.NormalBlending` so overlapping wavelengths near the prism exit stay crisp and jewel-toned rather than clipping to white. Soft outer halos use `THREE.AdditiveBlending`.
- **Pooled zero-GC ray renderer:** Pre-allocate `MAX_BEAMS = 64` cylinder/halo/hit-disc meshes and update transforms/visibility in place to prevent per-frame allocations and GC stutters.
- **Software WebGL (`SwiftShader`) detection (`src/components/SpectralViewport.tsx`):**
  - Keep `RoomEnvironment` PMREM reflections and light intensities identical across real GPUs and software WebGL.
  - On software WebGL, disable `transmission`, `anisotropy`, shadow maps, `EffectComposer`/`UnrealBloomPass`, and `enableDamping`; pace draws via `afterDraw()` using `gl.fenceSync` + an 80 ms timeout so headless Chromium never stalls.
  - On resize when `!loopRunning`, call `renderFrame(0.016)` synchronously so resized viewports never paint blank.
- **Department stations (`src/scene/departments/`):** Wave, polarization, photonics, and imaging each own a station builder mounted inside `SpectralViewport.tsx`. Dispose their geometries, materials, and CanvasTextures on unmount; leaked GPU resources accumulate as departments are switched.
- **Quality profiles:** `high`, `balanced`, and `performance` are applied in `SpectralViewport.tsx`. New visual features must degrade through the same profile switch instead of adding unconditional cost.
- **Three.js API note:** Use `iridescenceThicknessMinimum` / `iridescenceThicknessMaximum` (not deprecated `iridescenceThicknessRange`).
- **No `backdrop-blur` over WebGL:** Use solid high-opacity dark Prussian blue surfaces (`rgba(10,19,32,0.94)`) for HUD panels to avoid GPU/compositor tearing.
- **Experiment isolation:** Hide `gallery.suspensionRig` in Experiments B and C so no floating ceiling ring hovers above an empty center. Hide Mirrors A and B in Experiment B so the optical rail sightline stays unobstructed.
- **Camera bounds:** All 5 gallery presets in `src/cameras/presets.ts` stay strictly inside room bounds (`18 × 14 × 8 m`) and within `OrbitControls.maxDistance = 6.55`. Department presets in `src/labs/registry.ts` follow the same rule.

## 3. Next.js 15, Build & Hydration Invariants

- **Dev/build isolation (`next.config.ts`):** `PHASE_DEVELOPMENT_SERVER` uses `distDir: '.next-dev'`; production builds and `next start` use `'.next'`. Never let `next dev` and `next build` share `.next/` - doing so wipes `routes-manifest.json` and causes `Invariant: no direct app page entry found for /_not-found`.
- **HMR kill switch (`next.config.ts`):** When `DISABLE_HMR === 'true'` in dev, `watchOptions.ignored` is set to `/.*/`. This is deliberate; do not "fix" it.
- **Cross-platform production build (`scripts/build.mjs`):** Wraps `next build` with `NODE_ENV=production` inside Node so Linux, macOS, Windows PowerShell, Cloud Run, and Vercel behave identically (prevents `<Html> should not be imported outside of pages/_document` when shells export `NODE_ENV=development`).
- **Client-only 3D mounting (`src/components/SpectralEngineApp.tsx`):** Dynamically `import('./SpectralViewport')` inside `useEffect` rather than using `next/dynamic(..., { ssr: false })`. This eliminates `BAILOUT_TO_CLIENT_SIDE_RENDERING` SSR templates, keeps Three.js out of server prerendering, and guarantees identical SSR and initial client HTML.
- **Static OpenGraph card (`app/opengraph-image.tsx`):** Do **not** set `export const runtime = 'edge'`; the default Node runtime statically prerenders the `1200×630` PNG with zero build warnings.
- **Non-cyclic Tailwind v4 font tokens (`app/layout.tsx` + `app/globals.css`):** Load Google Fonts into `--font-cormorant`, `--font-manrope`, and `--font-jetbrains`, then alias them to `--font-display`, `--font-sans`, and `--font-mono` inside `@theme inline`.
- **Mobile dock default (`src/components/LabHUD.tsx`):** Collapse `dockOpen` on mount when `window.innerWidth < 640` inside `queueMicrotask` guarded by a `useRef` so ESLint `react-hooks/set-state-in-effect` passes and narrow viewports open unobstructed.
- **ESLint strict gate:** `ignoreDuringBuilds` is `false` in `next.config.ts`; `.next-dev/**` is explicitly ignored in `eslint.config.mjs`.

## 4. State & Security Invariants

- **Validated deep-link hydration (`src/utils/shareState.ts`):** Every URL query parameter is strictly allowlisted, finite-checked, deduplicated, and clamped to physical bounds before applying. Two families are accepted:
  - Legacy geometric keys: `mode`, `exp`, `glass`, `yaw`, `lensX`, `lensType`, `f`, `screenBX`, `mA`, `mB`, `cm`, `wl`.
  - Department-scoped keys: `dept` (`geometric`, `wave`, `polarization`, `photonics`, `imaging`), `gexp`, `mat`, `cmat`, wave (`wApp`, `wMod`, `wWl`, `wA`, `wD`, `wN`, `wL`, `wCoh`), polarization (`polP`, `polWP`, `polWPA`, `polA`, `polInc`), photonics (`ps` plus `fibC`, `fibCl`, `fibAng`, `fibBend`, `michX`, `michCoh`, `machD`, `resL`, `resR1`, `resR2`), and imaging (`is` plus `telFo`, `telFe`, `telD`, `micFo`, `micNA`, `specSrc`).
- **Security headers:** Keep `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()` synchronized in both `next.config.ts` and `vercel.json`. Do not set `X-Frame-Options: DENY` if embedded previews are required. `X-Powered-By` is disabled.
- **Zero runtime secrets:** Spectral Engine requires no API keys, database, or OAuth tokens. Keep `.env.example` honest.
- **Local persistence:** Experiment progress, lab notebook, and saved workspaces live in the browser only (`src/utils/workspaces.ts`), versioned and validated on import. Never trust an imported workspace JSON without schema validation.

## 5. Deployment & Operations

- **Vercel:** team `devtechedge1`, project `spectral-engine`, framework preset `nextjs`, git-linked to `main`. `ssoProtection` is `null` so visitors are not sent to a Vercel login wall. Production env `NEXT_PUBLIC_SITE_URL=https://spectral-engine-chi.vercel.app`; `src/utils/siteUrl.ts` is the canonical fallback and also reads `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL`.
- **Vercel build settings:** `vercel.json` pins `bunVersion: "1.x"`. `next.config.ts` does not set `output: 'standalone'`; do not add it on Vercel.
- **Dependabot:** `.github/dependabot.yml` uses `package-ecosystem: "bun"` plus `github-actions`. The `npm` ecosystem fails on `bun.lock` with `misconfigured_tooling`.
- **CI:** `.github/workflows/ci.yml` runs on Node 22 + Bun on every push and PR to `main`: `bun install --frozen-lockfile`, then lint, typecheck, test, and production build.
- **Lockfile discipline:** after any `package.json` dependency change, run `bun install --lockfile-only` and commit `bun.lock` in the same commit. CI installs with `--frozen-lockfile` and dies with `error: lockfile had changes, but lockfile is frozen` otherwise.
- **TypeScript pin:** stay on `5.9.x`. TypeScript 7 makes `typescript-eslint` abort with `typescript-eslint does not support TS 7.0`, which fails lint before any code runs.

## 6. Canonical Verification Commands

```bash
bun install --frozen-lockfile
bun run lint        # 0 errors, 0 warnings
bun run typecheck   # tsc --noEmit, 0 errors
bun test src/tests/optics.test.ts src/tests/grandLab.test.ts   # 23/23 assertions
bun run build       # cross-platform production build (0 warnings)
```

- The `package.json` `test` script shells out to `npx --yes tsx --test` over both test files. On ARM64 Windows that can die with an esbuild binary mismatch, so run `bun test` on both files directly there (verified 23 pass, 20 Dec 2026).
