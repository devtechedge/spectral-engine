# Open Source Readiness Hub — Spectral Engine

Everything contributors, reviewers, and maintainers need to collaborate safely on `github.com/devtechedge/spectral-engine`.

---

## Governance & Community Files

- **[`LICENSE`](../LICENSE)** — MIT License (`Copyright (c) 2026 devtechedge`).
- **[`CONTRIBUTING.md`](../CONTRIBUTING.md)** — Local setup, branch naming, PR checks, and coding conventions.
- **[`CODE_OF_CONDUCT.md`](../CODE_OF_CONDUCT.md)** — Contributor Covenant v2.1 summary and enforcement expectations.
- **[`SECURITY.md`](../SECURITY.md)** — Responsible disclosure process and security posture.
- **[`CHANGELOG.md`](../CHANGELOG.md)** — Release history (`v1.0.0`).
- **[`.github/workflows/ci.yml`](../.github/workflows/ci.yml)** — Automated CI (`lint`, `typecheck`, `test`, `build`).
- **[`.github/pull_request_template.md`](../.github/pull_request_template.md)** — Reviewer & QA checklist.
- **[`.github/dependabot.yml`](../.github/dependabot.yml)** — Weekly npm and GitHub Actions updates.

## Architecture Entry Points for Contributors

| Area | Path | Notes |
| --- | --- | --- |
| Optics Engine | `src/optics/` | Zero Three.js dependencies; pure TypeScript vector math |
| Unit Tests | `src/tests/optics.test.ts` | Fast `node:test` suite (16 passing tests) |
| Shareable URLs | `src/utils/shareState.ts` | Strict allowlisting, finite checks, and physical clamping |
| 3D Scene & Materials | `src/scene/` | Procedural CanvasTextures, PBR materials, pooled rays |
| Shaders | `src/shaders/opticalShaders.ts` | GLSL volumetric shafts and animated caustic decal |
| UI & Controls | `src/components/LabHUD.tsx` | Accessible dock, keyboard shortcuts, live region |

## Good First Issues (Ready to Label on GitHub)

1. **Prune unused starter dependencies** — Remove unused scaffold packages (`@google/genai`, `@hookform/resolvers`, `motion`, `firebase-tools`) and regenerate `bun.lock` in a dedicated PR.
2. **Add `SF2` and `LaK9` Schott glass presets** — Extend `OPTICAL_GLASS_PRESETS` in `src/optics/types.ts` with published Cauchy constants and add ordering assertions in `src/tests/optics.test.ts`.
3. **Export 2D optical bench SVG diagram** — Render the active `SimulationResult.segments` array to a crisp downloadable top-down SVG blueprint.
4. **Add keyboard stepper shortcuts for selected instrument** — Allow ArrowLeft/ArrowRight to nudge the currently selected prism, mirror, or lens smoothly.
5. **Add `en`/`metric` vs `imperial` ruler display toggle** — Convert readout units in `LabHUD.tsx` without changing underlying SI meters in `src/optics/`.
6. **Add end-to-end Playwright CI job** — Capture desktop and mobile screenshots plus console assertions on every PR.

## Non-Goals (Scope Guardrails)

- No backend database, user accounts, or API key requirements — Spectral Engine intentionally stays zero-secret and static-first.
- No heavy external GLTF/HDRI downloads that slow initial load or introduce third-party CDN failures.
- Not a full wave-optics FDTD/diffraction solver; geometric ray optics remains the documented core model.
