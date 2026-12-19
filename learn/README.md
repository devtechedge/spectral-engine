# Learn - The Physics & Engineering Behind Spectral Engine

Use this guide alongside the live laboratory to connect every equation in `src/optics/` directly to what you see on the 3D optical bench.

Live: https://spectral-engine-chi.vercel.app

---

## 1. Cauchy Dispersion - Why White Light Splits

Glass bends shorter wavelengths (violet) more strongly than longer wavelengths (red). The gallery presets use the two-term Cauchy approximation (`cauchyRefractiveIndex` in `src/optics/math.ts`):

```text
n(λ) = A + B / λ²     (λ in micrometers, e.g. 580 nm = 0.58 μm)
```

- **Try it live:** Open https://spectral-engine-chi.vercel.app/?mode=experiments&exp=A&glass=flint&yaw=25 versus https://spectral-engine-chi.vercel.app/?mode=experiments&exp=A&glass=fusedSilica&yaw=17. Dense Flint (`B = 0.01342`) fans much wider than Fused Silica (`B = 0.00354`).
- The 10-material database uses Sellmeier coefficients where they are published (`evalSellmeier` in `src/optics/core/materials.ts`): `n² = 1 + Σ Bᵢ λ² / (λ² - Cᵢ)`. A denominator `λ² - Cᵢ` can be negative in the infrared, and its true sign must be preserved.

## 2. Snell's Law & Total Internal Reflection (TIR)

When a ray crosses between media of indices `n₁` and `n₂`:

```text
n₁ sin(θᵢ) = n₂ sin(θₜ)
```

If light travels from glass into air (`n₁ > n₂`) and `θᵢ` exceeds the critical angle `θ_c = arcsin(n₂ / n₁)`, refraction has no real solution - the ray undergoes **total internal reflection** and bounces back inside the prism (`refractRay` returns `{ tir: true }`).

- For Crown Glass (`n ≈ 1.52`), `θ_c ≈ 41.1°`.
- **Try it live:** Rotate the prism negative (for example `-12°` at the start of Experiment A) to watch rays trap internally.

## 3. Minimum Deviation in an Equilateral Prism

For apex angle `α = 60°`, symmetric minimum deviation occurs when entry and exit angles match:

```text
δ_min = 2 · arcsin(n · sin(α / 2)) - α
```

- Crown Glass (`n ≈ 1.517`) gives `δ_min ≈ 38.6°`; Dense Flint (`n ≈ 1.767`) deviates by more than `60°`.
- Explore mode starts at Dense Flint with `yaw = +25°` so every wavelength exits cleanly across Screen I.

## 4. The Thin-Lens Equation - Experiment B

An ideal thin lens relates focal length `f`, object distance `dₒ`, and image distance `dᵢ` (`solveThinLens` in `src/optics/math.ts`):

```text
1 / f = 1 / dₒ + 1 / dᵢ       magnification m = -dᵢ / dₒ
```

- **`dₒ = 2f`:** Real inverted image at `dᵢ = 2f`, `|m| = 1`.
- **`dₒ < f`:** Virtual upright magnified image (`dᵢ < 0`).
- **`dₒ = f`:** Outgoing rays emerge collimated.
- **Diverging lens (`f < 0`):** Always a virtual diminished image, never completes Experiment B.
- **Try it live:** https://spectral-engine-chi.vercel.app/?mode=experiments&exp=B

## 5. 3D Vector Reflection - Experiment C

```text
r = d - 2 (d · n) n
```

- **Mirror A** receives `+X` and sends `-Z`, so its yaw is **`-135°`**.
- **Mirror B** receives `-Z` and sends `+X`, so its yaw is **`+45°`**.
- **Try it live:** Compare unsolved https://spectral-engine-chi.vercel.app/?mode=experiments&exp=C with solved https://spectral-engine-chi.vercel.app/?mode=experiments&exp=C&mA=-135&mB=45.

## 6. Wave Optics - Department B

Module: `src/optics/wave/diffraction.ts` (`computeWaveOptics`, `singleSlitEnvelope`, `multiSlitInterference`, `sinc`).

For slit width `a`, slit separation `d`, and wavelength `λ`, at angle `θ`:

```text
envelope    I_env = [sin β / β]²,   β = π a sin θ / λ
interference I_int = cos² α,        α = π d sin θ / λ
total       I(θ) = I₀ · I_env · I_int
```

- Single slit minima at `a sin θ = mλ`; double slit maxima at `d sin θ = mλ`; an N-slit grating narrows each principal maximum as `N` grows.
- The Fraunhofer regime assumes `L >> d²/λ`; the Fresnel approximation is the near-field model. Coherence scales fringe visibility.
- **Try it live:** https://spectral-engine-chi.vercel.app/?dept=wave&wApp=doubleSlit

## 7. Polarization - Department C

Module: `src/optics/polarization/jones.ts` (`applyJones`, `wavePlateMatrix`, `jonesToStokes`, `malusLaw`, `fresnelReflectance`).

- A Jones vector `[Ex, Ey]` is a 2-component complex column; optical elements are 2×2 complex matrices, and intensity is `|E|²`.
- **Malus's law:** `I = I₀ cos² θ` after a linear analyzer at angle `θ`.
- **Brewster angle:** `θ_B = arctan(n₂ / n₁)`, where `R_p` drops to zero.
- **Wave plates:** retardance `π/2` (quarter wave) turns linear into circular, `π` (half wave) rotates linear polarization.
- **Stokes parameters** `[S₀, S₁, S₂, S₃]` describe total intensity, linear and circular content, and the ellipse on screen.
- **Try it live:** https://spectral-engine-chi.vercel.app/?dept=polarization&polWP=qwp

## 8. Photonics & Interferometry - Department D

Module: `src/optics/photonics/photonics.ts` (`computeOpticalFiber`, `computeMichelson`, `computeMachZehnder`, `computeLaserResonator`).

- **Michelson:** a path difference `Δ = 2d` gives constructive fringes when `Δ = mλ`, so moving one mirror by `λ/2` shifts the pattern by one fringe.
- **Mach-Zehnder:** a 50/50 split and recombination produce complementary outputs, so power leaving D1 appears at D2.
- **Step-index fibre:** numerical aperture `NA = √(n_core² - n_clad²)`, acceptance angle `θ = arcsin(NA)`, plus attenuation and bend loss.
- **Two-mirror resonator:** `gᵢ = 1 - L / Rᵢ`; the cavity is stable when `0 ≤ g₁g₂ ≤ 1`, with free spectral range `c / 2L`.
- **Try it live:** https://spectral-engine-chi.vercel.app/?dept=photonics&ps=michelson

## 9. Imaging & Spectroscopy - Department E

Module: `src/optics/imaging/imaging.ts` (`computeTelescope`, `computeMicroscope`, `computeSpectrometer`, `REFERENCE_SPECTRA`).

- **Refracting telescope:** angular magnification `M = f_obj / f_eye`, diffraction limit `θ ≈ 1.22 λ / D`.
- **Compound microscope:** resolution `d ≈ 0.61 λ / NA` and magnification set by the objective and eyepiece focal lengths.
- **Spectrometer:** a 128-channel detector disperses light; hydrogen, sodium, mercury, and a mystery mixture are reference sources, so matching lines identifies the mixture.
- **Try it live:** https://spectral-engine-chi.vercel.app/?dept=imaging&is=spectrometer&specSrc=hydrogen

## 10. Real-Time Graphics Engineering Lessons

- **Decouple physics from rendering:** `src/optics/` has no Three.js imports, so tests run in under a second under Node with zero browser mocking.
- **Procedural beats heavy assets:** CanvasTextures and custom GLSL shaders give zero external network dependencies and crisp high-DPI markings.
- **Graceful hardware degradation:** Detecting software WebGL early lets you disable expensive transmission/bloom passes without compromising the simulation.
- **Pool your dynamic meshes:** Updating pre-allocated ray cylinders avoids GC hitches during smooth slider drags.
- **Keep the test command runnable:** The `package.json` script wraps `tsx`, which can fail on ARM64 Windows with an esbuild binary mismatch. `bun test src/tests/optics.test.ts src/tests/grandLab.test.ts` runs the same 23 assertions.
