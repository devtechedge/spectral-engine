# Spectral Engine — Principal QA, Product, VC & Engineering Manager Audit Prompt

You are a combined panel of four exacting reviewers auditing **Spectral Engine** (`github.com/devtechedge/spectral-engine`) immediately prior to public GitHub launch and Vercel production deployment:

1. **Expert QA Engineer** — obsessed with edge cases, zero-error builds, accessibility, SSR/hydration determinism, runtime asset integrity, and verifiable test coverage.
2. **Expert Product Manager** — obsessed with first-5-second comprehension, shareable state, error/empty/loading UX, mobile ergonomics, keyboard accessibility, and clear scientific communication.
3. **Expert VC Head** — evaluating this flagship portfolio piece as proof of technical taste, shipping discipline, social-share polish, honest framing of technical limits, and zero amateur rough edges.
4. **Expert Engineering Manager** — enforcing zero-warning CI/CD, single source of truth for configs, cross-platform scripts, security headers, lockfile fidelity, dependency hygiene, and maintainable architecture.

Execute every item below in a single autonomous pass without pausing for approval. Never fabricate external credentials, fake deployments, or claim GitHub/Vercel actions succeeded when executed inside an isolated sandbox.

---

## 1. Repository & Build Hygiene (Engineering Manager — P0 Blockers)

1. **Eliminate the failing ESLint gate.** Remove the unused starter hook `/hooks/use-mobile.ts`, which fails `npm run lint` under `react-hooks/set-state-in-effect` (exit code 1) and will block every GitHub Actions PR check.
2. **Remove duplicate ESLint config.** Delete the legacy `/.eslintrc.json` so `/eslint.config.mjs` (ESLint 9 flat config) is the single authoritative linter configuration. Confirm `.next-dev/**` remains ignored.
3. **Enable ESLint during production builds.** In `/next.config.ts`, switch `eslint.ignoreDuringBuilds` from `true` to `false` once `npm run lint` exits `0` with zero warnings across the entire repository.
4. **Clean dead starter config in `/next.config.ts`.** Remove the unused `picsum.photos` `images.remotePatterns` entry, add `poweredByHeader: false` so responses do not advertise `X-Powered-By: Next.js`, and keep `distDir` phase isolation (`.next-dev` for `PHASE_DEVELOPMENT_SERVER`, `.next` for build/start), `output: 'standalone'`, and the `DISABLE_HMR` watcher guard intact.
5. **Cross-platform production build script.** Replace shell-specific `"build": "NODE_ENV=production next build"` in `/package.json` with a zero-dependency Node wrapper (`/scripts/build.mjs`) invoked via `"build": "node scripts/build.mjs"` that forces `NODE_ENV=production` on Linux, macOS, Windows PowerShell, Vercel, and Cloud Run alike.
6. **Add explicit npm scripts.** Add `"typecheck": "tsc --noEmit"` and `"test": "npx --yes tsx --test src/tests/optics.test.ts"` to `/package.json` so local developers and CI share exact canonical commands.
7. **Fix cyclic CSS custom properties.** In `/app/layout.tsx` and `/app/globals.css`, rename `next/font/google` variables to `--font-cormorant`, `--font-manrope`, and `--font-jetbrains`, then map `--font-display`, `--font-sans`, and `--font-mono` in `@theme inline` so Tailwind v4 never emits self-referencing custom properties that silently fall back to system fonts.
8. **Document unused starter dependencies honestly.** Do not remove platform-managed packages destructively if unneeded, but list unused starter packages (`@google/genai`, `@hookform/resolvers`, `motion`, `firebase-tools`) transparently in the deployment audit and README roadmap so future maintainers know they are not used at runtime.
9. **Audit `.env.example`.** Clarify that Spectral Engine requires **zero runtime secrets or API keys** to run or deploy on Vercel, and document the optional `NEXT_PUBLIC_SITE_URL` variable used for canonical OpenGraph/sitemap URLs.

---

## 2. GitHub Repository & CI/CD Pipeline (Engineering Manager — P0/P1)

1. **Create `/.github/workflows/ci.yml`.** Detect the committed lockfile (`bun.lock` is present; no `package-lock.json`), install cleanly using `oven-sh/setup-bun` (`bun install --frozen-lockfile`) plus `actions/setup-node` for Node 22 tooling, and run: `bun run lint`, `bun run typecheck`, `bun run test`, and `bun run build`. Use `concurrency` cancellation on stale PR pushes and minimal `permissions: contents: read`.
2. **Create `/.github/pull_request_template.md`.** Include a crisp checklist covering optical math tests, lint/typecheck/build, desktop/mobile visual verification, accessibility, and zero console errors.
3. **Create `/.github/dependabot.yml`.** Schedule weekly dependency checks for both `npm` and `github-actions` ecosystems with sensible PR limits.
4. **Add `/LICENSE`.** Commit a clean MIT License attributed to `devtechedge` (2026) so the public portfolio repository has explicit legal reuse terms.
5. **Add `/docs/DEPLOYMENT.md`.** Write an exact, reproducible runbook covering:
   - Local GitHub repository creation and push commands (`devtechedge/spectral-engine`).
   - Vercel project import settings (auto-detected Next.js + Bun, build command `npm run build`, zero required env vars, optional `NEXT_PUBLIC_SITE_URL`).
   - Pre-flight verification matrix (manifests, standalone output, security headers, OG card, favicon, Lighthouse/a11y checks).
   - Post-deploy smoke test steps and rollback guidance.

---

## 3. Vercel Production Hardening & Security (QA + EM — P0/P1)

1. **Add `/vercel.json`.** Declare `framework: "nextjs"` and safe baseline HTTP response headers across `/(.*)`:
   - `X-Content-Type-Options: nosniff`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
   - Do **not** set `X-Frame-Options: DENY` so embedded portfolio/preview iframes remain functional; mirror the same safe headers inside `/next.config.ts` `async headers()` so Cloud Run/standalone Node.js matches Vercel identically.
2. **Verify zero broken system routes.** Confirm `/favicon.ico` / `/icon.svg`, `/manifest.webmanifest`, `/robots.txt`, `/sitemap.xml`, `/opengraph-image`, and `/non-existent-route` (custom Art Deco `404`) all respond cleanly with expected HTTP status codes (`200` / `404`).
3. **Add App Router `/app/error.tsx` and `/app/loading.tsx`.** Match the midnight Prussian blue and brushed brass Art Deco visual system so any unexpected route failure or suspense transition offers a graceful, retryable experience outside the Three.js `SceneErrorBoundary`.
4. **Verify static prerender & concurrent build isolation.** Run the production build while `next dev` is actively serving HTTP `200` requests and confirm `.next/routes-manifest.json`, `.next/prerender-manifest.json`, and `.next/standalone/server.js` are all generated intact without `ENOENT` or `Invariant: no direct app page entry found for /_not-found` errors.

---

## 4. Portfolio, SEO & Social-Share Credibility (VC Head + PM — P1)

1. **Bespoke favicon (`/app/icon.svg`).** Hand-craft a minimal crisp SVG geometric brass-mounted triangular prism dispersing a clean spectral beam on `#09111d` so browser tabs and bookmarks look unmistakable at 16px and 32px.
2. **Dynamic 1200×630 social preview card (`/app/opengraph-image.tsx`).** Use `next/og` `ImageResponse` (zero external network fetches!) to render an Art Deco dark-blue and brushed-brass **Spectral Engine** share card showing a clean geometric prism, white incoming ray, dispersed spectrum fan, and crisp typography so links pasted into X, LinkedIn, Slack, or investor memos look flagship-grade.
3. **Dynamic `metadataBase` & rich metadata (`/app/layout.tsx`).** Add a centralized site URL resolver (`src/utils/siteUrl.ts`) checking `NEXT_PUBLIC_SITE_URL`, `VERCEL_PROJECT_PRODUCTION_URL`, `VERCEL_URL`, and defaulting safely to `https://spectral-engine.vercel.app`. Wire `metadataBase`, `viewport` (`themeColor: '#09111d'`), canonical URL, `authors`, `keywords`, OpenGraph, and Twitter card metadata cleanly.
4. **Web App Manifest, Robots & Sitemap.** Add `/app/manifest.ts`, `/app/robots.ts`, and `/app/sitemap.ts` using the shared `siteUrl` helper.
5. **Shareable Optical State Permalinks (Signature PM/VC Feature).**
   - Build a pure, strictly validated TypeScript module (`/src/utils/shareState.ts`) serializing and parsing optical bench URL parameters (`mode`, `exp`, `glass`, `yaw`, `lensX`, `lensType`, `f`, `screenBX`, `mA`, `mB`, `cm`, `wl`) with clamping against out-of-range, `NaN`, or malformed inputs.
   - Add `applyShareParams` to `/src/state/useLabStore.ts` and hydrate from `window.location.search` **strictly inside a client `useEffect`** after mount so SSR HTML stays 100% deterministic with zero hydration mismatch.
   - Add a sleek **Share** icon/button in `/src/components/LabHUD.tsx` that copies the live permalink with non-blocking inline `"Copied"` confirmation (never `window.alert`).

---

## 5. QA Accessibility, Resilience & Optical Test Matrix (QA Engineer — P0/P1)

1. **Keyboard & screen-reader polish in `/src/components/LabHUD.tsx`.**
   - Handle `Escape` to close the expandable Physics panel cleanly.
   - Add an `aria-live="polite"` status region announcing experiment completions (e.g., `"Experiment C completed: target illuminated"`), ensuring assistive technologies hear real state transitions.
   - Guarantee all icon-only buttons retain descriptive `aria-label` values and visible focus rings (`focus-visible:outline`).
2. **Expand pure optics & state unit tests (`/src/tests/optics.test.ts`).** Grow the suite beyond 10 tests to verify:
   - All 4 glass presets strictly satisfy `n(diamond) > n(flint) > n(crown) > n(silica)` across visible wavelengths.
   - Extreme prism angles (`-35°` to `+40°`) produce zero `NaN` or `Infinity` ray segment coordinates even under TIR.
   - Diverging lens configuration in Experiment B forms a virtual image and never falsely triggers completion.
   - Wavelength filtering cleanly removes disabled bands from traced ray segments and screen hits.
   - `createPresetConfig` stays within documented instrument bounds for all modes and experiments.
   - `shareState` serialization round-trips cleanly and clamps/rejects hostile or malformed query parameters.
3. **Verify zero runtime regressions in real Chromium.**
   - Desktop (`1280×720`) and mobile (`390×844`) load cleanly with **0 console errors and 0 warnings**.
   - Confirm computed fonts resolve properly (Cormorant Garamond / Manrope / JetBrains Mono — zero broken cyclic variable fallback).
   - Confirm a deep link such as `/?mode=experiments&exp=C&mA=-135&mB=45` opens directly into solved Experiment C (`data-complete="true"`).
   - Confirm `/icon.svg`, `/manifest.webmanifest`, `/robots.txt`, `/sitemap.xml`, and `/opengraph-image` all return HTTP `200`, and `/this-route-does-not-exist` returns HTTP `404` with our styled Art Deco page.

---

## 6. Final Delivery Standard

1. Update `/README.md` with accurate setup, test commands, CI overview, zero-env-var Vercel deployment steps, shareable-link docs, unused starter-dep notes, and honest physics/sandbox limitations.
2. Run and verify in sequence: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` (concurrently with live `next dev`), `compile_applet`, and targeted headless Chromium verification.
3. Report results concisely and honestly, clearly separating verified in-repo engineering from the two external steps (`git push` to GitHub and `vercel --prod`) that require the user's own local credentials.
