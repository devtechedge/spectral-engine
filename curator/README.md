# Curator - Visual, Material & Scientific Asset Ledger

A curated catalog of every visual decision, procedural texture, material property, optical glass preset, camera composition, and typographic token powering **Spectral Engine: The Grand Optical Laboratory**.

Live: https://spectral-engine-chi.vercel.app (Vercel, READY). Source: `devtechedge/spectral-engine` (MIT). Current product line: `v2.0.0`.

---

## 1. Art Direction & Spatial Grammar

- **Era & Mood:** 1930s Art Deco scientific observatory - warm brushed brass and dark walnut against matte midnight Prussian blue plaster (`#0a1320`).
- **Architectural Volume:** `18 × 14 × 8 m` gallery with instanced fluted pilasters, stepped dado wainscot, dark coffered ceiling, ribbed-glass daylight skylight oculus (`6.2 × 4.0 m`), and a `9.2 × 5.4 m` central optical table (`y = 1.05 m`, optical axis `y = 1.85 m`).
- **Zero External Assets:** 100% of textures, geometries, shaders, icons, social preview PNG, and optional audio cues are synthesized locally.

## 2. Palette & Typography Tokens

| Token | Value | Role |
| --- | --- | --- |
| Background | `#09111d` / `#0a1320` | Midnight Prussian blue canvas & HUD |
| Primary Ink | `#ede8dc` / `#f2ead8` | Warm ivory headings & primary copy |
| Muted Ink | `#aca392` / `#c8bfad` | Secondary labels & technical notes |
| Brushed Brass | `#d4ad64` / `#ebc882` | Active accents, rules, slider diamonds |
| Completion Green | `#7af0a6` | Verified aperture & experiment checks |
| Display Font | `Cormorant Garamond` | Brand title & Art Deco display headings |
| UI Font | `Manrope` | Controls, labels, descriptions |
| Technical Font | `JetBrains Mono` | Angles, refractive indices, wavelengths |

## 3. Procedural Texture Inventory (`src/scene/textures.ts`)

- **Polished Dark Terrazzo Floor:** Geometric inlays and subtle aggregate speckle.
- **Matte Prussian Blue Venetian Plaster:** Soft blotched plaster finish (no vertical streak artifacts).
- **Dark Walnut Cabinetry:** Subtle grain for display cabinets housing auxiliary optics.
- **Brushed Metal Bump Map:** Fine anisotropic-feeling streaks for brass, copper, and steel mounts.
- **Engraved Optical Table:** Metric breadboard hole grid and central 360° goniometer protractor.
- **Ribbed Skylight Panel:** Frosted fluted glass grid framing overhead daylight.
- **Calibration Screens I-III:** Dark porcelain measurement grid (Screen I dispersion scale, Screen II focal reticle, Screen III concentric bullseye).
- **Scientific Wall Charts (Tabula I-III):** Framed refraction, Cauchy dispersion, and thin-lens diagrams illuminated by picture lamps.
- **Contact Shadow & Soft Dust Sprite:** Grounding shadows and 110 restrained atmospheric motes confined to the skylight cone.
- **Live department read-outs (`src/scene/departments/`):** CanvasTexture measurement displays for the wave diffraction screen, the Stokes polarization ellipse, and the photonics/imaging stations, redrawn from solver output rather than static art.

## 4. Material Library (`src/scene/materials.ts`)

- **Brushed Brass:** High metalness, warm gold albedo, brushed bump relief.
- **Aged Copper:** Cooling fins on the collimated lamp barrel.
- **Blackened Steel:** Precision rail bars, table apron, instrument bases.
- **Optical Glass (Real GPU / Software Fallback):** Physical transmission + computed `ior` on hardware GPUs; translucent Fresnel glass fallback on software WebGL.
- **Dark Walnut & Porcelain:** Low-gloss architectural balance preventing glare from washing out the beam.

## 5. Optical Material Reference

Two layers coexist:

- **Gallery glass presets (Cauchy, `src/optics/types.ts`):** Fused Silica `SiO₂` (`A = 1.4492`, `B = 0.00354`, `Vd ≈ 67.8`), Crown `N-BK7` (`1.5046`, `0.00420`, `64.2`), Dense Flint `N-SF11` (`1.7280`, `0.01342`, `25.8`), Optical Diamond `C-Ref` (`2.3820`, `0.01290`, `55.3`).
- **Verified 10-material database (`src/optics/core/materials.ts`, Sellmeier or Cauchy per material):** `nbk7`, `nsf11`, `fusedSilica`, `borofloat`, `diamond`, `sapphire`, `calcite` (o/e rays), `pmma`, `water`, `air`. Each entry carries published coefficients, Abbe number, Brewster angle, and critical angle where defined. The infrared guard in `evalSellmeier` must never clamp a negative `λ² - C₃` denominator to a positive value.

## 6. Visible Spectral Bands

`680 nm` Red · `615 nm` Orange · `580 nm` Yellow · `530 nm` Green · `490 nm` Cyan · `450 nm` Blue · `410 nm` Violet.

## 7. Curated Camera Presets

Five gallery presets (`src/cameras/presets.ts`), switched with `1`-`5`:

| Shortcut | Preset | Position `(x, y, z)` | Target `(x, y, z)` | FOV | Purpose |
| --- | --- | --- | --- | --- | --- |
| `1` | Overview | `[-0.85, 3.65, 6.15]` | `[0.0, 1.9, -0.25]` | `54°` | Hero establishing shot |
| `2` | Apparatus | `[-1.45, 2.38, 2.65]` | `[0.0, 2.02, 0.3]` | `44°` | Close inspection of prism gimbal |
| `3` | Workbench | `[-0.15, 3.55, 4.95]` | `[0.15, 1.65, 0.0]` | `50°` | Experiment B optical rail |
| `4` | Ray Path | `[-0.05, 6.75, 3.85]` | `[-0.05, 1.55, 0.55]` | `56°` | Full Experiment C beam routing above dock |
| `5` | Free View | `[5.2, 3.35, 5.4]` | `[0.0, 1.82, -0.15]` | `52°` | Alternate right-side gallery perspective |

Each of the five departments also registers its own camera presets in `src/labs/registry.ts`.

## 8. Brand & Social Assets

- `/app/icon.svg` - Minimal Art Deco brass-prism dispersing spectrum icon (`64×64` vector), served live at `/icon.svg`.
- `/app/opengraph-image.tsx` - Statically prerendered `1200×630` PNG social share card, served live at `/opengraph-image`.
- `/app/manifest.ts` - Web App Manifest metadata (`#09111d` theme & background), served live at `/manifest.webmanifest`.
- `/app/robots.ts` and `/app/sitemap.ts` - Crawler rules and route inventory pointing at the production alias.
- GitHub social preview: not uploaded yet. Download the `/opengraph-image` PNG from the live site and upload it under Settings > General > Social preview (manual step, no API).
- `docs/screenshots/` holds the committed README gallery: `01-overview.jpg`, `02-wave.jpg`, `03-polarization.jpg`, `04-photonics.jpg`, `05-imaging.jpg`. Captured from the production alias with headless Chrome over CDP (software WebGL), JPEG quality 88, 140-185 KB each. A mobile capture was dropped because the 390 px header clips its nav labels.
