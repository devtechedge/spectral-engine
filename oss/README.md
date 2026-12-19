# Open Source Readiness Hub - Spectral Engine

Everything contributors, reviewers, and maintainers need to collaborate safely on `github.com/devtechedge/spectral-engine`.

Live demo: https://spectral-engine-chi.vercel.app. Code line: `v2.0.0` (The Grand Optical Laboratory). Latest GitHub release: `v1.0.0`.

---

## Project Status

- **CI:** GitHub Actions, Node 22 + Bun, running `lint`, `typecheck`, `test`, and `build` on every push and pull request to `main`. Two recent breakages were fixed on 20 Dec 2026: TypeScript 7.0.2 broke lint and was pinned back to 5.9.3, and `bun.lock` had drifted from `package.json`. Check `gh run list` for the current status instead of trusting a badge.
- **Deployment:** Vercel team `devtechedge1`, project `spectral-engine`, git-linked to `main`, production alias READY, no Vercel Authentication wall.
- **Metadata:** About description 339 characters, homepage set to the production alias, 11 topics. The About text still describes the v1 feature set and needs a v2 rewrite (340 character cap).
- **Release gap:** `CHANGELOG.md` declares `2.0.0` but no `v2.0.0` tag or GitHub release exists, and `package.json` still says `0.1.0`.
- **Runtime dependencies:** none beyond the app itself. No API keys, database, or backend service is required to run or deploy it.
- **History:** 74 commits. The bulk-import history was rebuilt into granular commits on 20 Dec 2026, with the final tree verified unchanged.

## Governance & Community Files

- **[`LICENSE`](../LICENSE)** - MIT License (`Copyright (c) 2026 devtechedge`).
- **[`CONTRIBUTING.md`](../CONTRIBUTING.md)** - Local setup, branch naming, PR checks, and coding conventions.
- **[`CODE_OF_CONDUCT.md`](../CODE_OF_CONDUCT.md)** - Contributor Covenant v2.1 summary and enforcement expectations.
- **[`SECURITY.md`](../SECURITY.md)** - Responsible disclosure process and security posture.
- **[`CHANGELOG.md`](../CHANGELOG.md)** - Release history (`2.0.0`, `1.0.0`).
- **[`docs/DEPLOYMENT.md`](../docs/DEPLOYMENT.md)** - Vercel project, environment variables, and deployment notes.
- **[`docs/OVERDRIVE_PLAN.md`](../docs/OVERDRIVE_PLAN.md)** - Architecture of the v2 expansion.
- **[`.github/workflows/ci.yml`](../.github/workflows/ci.yml)** - Automated CI (`lint`, `typecheck`, `test`, `build`).
- **[`.github/pull_request_template.md`](../.github/pull_request_template.md)** - Reviewer and QA checklist.
- **[`.github/dependabot.yml`](../.github/dependabot.yml)** - Weekly bun and GitHub Actions updates. The npm ecosystem fails against `bun.lock`, so the bun ecosystem is required.
- **[`vercel.json`](../vercel.json)** - Build configuration and security headers (`bunVersion: "1.x"`).

## Architecture Entry Points for Contributors

| Area | Path | Notes |
| --- | --- | --- |
| Geometric Optics | `src/optics/` (`types.ts`, `math.ts`, `tracer.ts`) | Zero Three.js dependencies; pure TypeScript vector math |
| Material Database | `src/optics/core/materials.ts` | 10 materials, Sellmeier/Cauchy, Abbe, Brewster, critical angle |
| Optical Graph | `src/optics/core/components.ts` | Branching tracer for mirrors, splitters, glass, lenses, detectors |
| Wave Optics | `src/optics/wave/diffraction.ts` | Single/double/N-slit, Fraunhofer and Fresnel approximation |
| Polarization | `src/optics/polarization/jones.ts` | Jones calculus, Stokes, Malus, Fresnel, wave plates |
| Photonics | `src/optics/photonics/photonics.ts` | Michelson, Mach-Zehnder, fibre, laser resonator |
| Imaging | `src/optics/imaging/imaging.ts` | Telescope, microscope, 128-channel spectrometer |
| Unit Tests | `src/tests/optics.test.ts`, `src/tests/grandLab.test.ts` | Fast `node:test` suites (23 passing) |
| Shareable URLs | `src/utils/shareState.ts` | Strict allowlisting, finite checks, and physical clamping |
| 3D Scene & Departments | `src/scene/`, `src/scene/departments/` | Procedural textures, PBR materials, pooled rays, station builders |
| Shaders | `src/shaders/opticalShaders.ts` | GLSL volumetric shafts and animated caustic decal |
| UI & Controls | `src/components/LabHUD.tsx`, `GrandDrawers.tsx` | Accessible dock, experiment catalogue, notebook, charts |

## Good First Issues (Ready to Label on GitHub)

1. **Prune unused starter dependencies** - `@google/genai`, `@hookform/resolvers`, `motion`, and `firebase-tools` are in `package.json` but never imported in `src/`. Remove them and regenerate `bun.lock` in a dedicated PR.
2. **Remove the AI Studio revision dump** - `public/assets/aistudio/spectral-revise_89fea4cf.txt` is a 1,555-line prompt dump shipped as a public asset. Delete it and the folder if nothing references it.
3. **Cut the `v2.0.0` release** - `CHANGELOG.md` already has the entry; create the tag and GitHub release, and bump `package.json` from `0.1.0` to `2.0.0`.
4. **Rewrite the GitHub About for v2** - Keep it within 330-340 characters and describe the five departments, not the v1 feature set.
5. **Add `SF2` and `LaK9` Schott glass presets** - Extend the material database with published coefficients and add ordering assertions.
6. **Export a 2D optical bench SVG diagram** - Render the active simulation segments to a downloadable top-down blueprint.
7. **Add an end-to-end Playwright CI job** - Capture desktop and mobile screenshots plus console assertions on every PR. None exists yet.
8. **Upload the social preview** - Screenshots already live in `docs/screenshots/`. Download the live `/opengraph-image` PNG and set it as the GitHub social preview (manual, no API).
9. **Fix the mobile header overflow** - At 390 px the department nav clips its labels.

## Non-Goals (Scope Guardrails)

- No backend database, user accounts, or API key requirements - Spectral Engine intentionally stays zero-secret and static-first.
- No heavy external GLTF/HDRI downloads that slow initial load or introduce third-party CDN failures.
- Not a full wave-optics FDTD/diffraction solver; geometric ray optics remains the documented core model.
