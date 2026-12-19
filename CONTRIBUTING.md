# Contributing to Spectral Engine

Thank you for helping improve **Spectral Engine**! Every contribution should keep the optical simulation mathematically accurate, visually refined, and zero-error across CI checks.

## Local Setup

```bash
bun install
bun run dev
```

*(All scripts also work with `npm run <script>`.)*

## Workflow

1. Create a focused branch (`feat/short-name`, `fix/short-name`, or `docs/short-name`).
2. Keep physics logic strictly inside `src/optics/` with zero Three.js imports so tests remain fast and pure.
3. Add or update unit tests in `src/tests/optics.test.ts` for any math, tracer, preset, or URL-state change.
4. Run the full verification suite before opening a PR:

```bash
bun run lint
bun run typecheck
bun run test
bun run build
```

5. Complete the pull request checklist in `.github/pull_request_template.md`. Include desktop (`1280×720`) and mobile (`390×844`) screenshots for visual or layout changes.

## Design & Technical Conventions

- Use **brushed brass / midnight Prussian blue** Art Deco styling consistent with `curator/README.md`.
- Preserve software-WebGL (`SwiftShader`) fallback compatibility and zero external runtime asset fetches.
- Read `dev-memory/README.md` before changing prism angles, blending modes, `next.config.ts`, or hydration boundaries.
