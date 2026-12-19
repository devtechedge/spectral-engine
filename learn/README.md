# Learn — The Physics & Engineering Behind Spectral Engine

Use this guide alongside the live laboratory to connect every equation in `src/optics/` directly to what you see on the 3D optical bench.

---

## 1. Cauchy Dispersion — Why White Light Splits

Glass bends shorter wavelengths (violet) more strongly than longer wavelengths (red). Spectral Engine models this using the two-term Cauchy approximation (`cauchyRefractiveIndex` in `src/optics/math.ts`):

```text
n(λ) = A + B / λ²     (λ in micrometers, e.g. 580 nm = 0.58 μm)
```

- **Try it live:** Open `/?mode=experiments&exp=A&glass=flint&yaw=25` vs `/?mode=experiments&exp=A&glass=fusedSilica&yaw=17`. Notice how Dense Flint (`B = 0.01342`) fans the spectrum much wider than Fused Silica (`B = 0.00354`).

## 2. Snell's Law & Total Internal Reflection (TIR)

When a ray crosses between media of indices `n₁` and `n₂`:

```text
n₁ sin(θᵢ) = n₂ sin(θₜ)
```

If light travels from glass into air (`n₁ > n₂`) and `θᵢ` exceeds the critical angle `θ_c = arcsin(n₂ / n₁)`, refraction has no real solution — the ray undergoes **total internal reflection** and bounces back inside the prism (`refractRay` returns `{ tir: true }`).

- For Crown Glass (`n ≈ 1.52`), `θ_c ≈ 41.1°`.
- **Try it live:** Rotate the prism negative (e.g. `-12°` at the start of Experiment A) to watch rays trap internally before sweeping back through the refracting window.

## 3. Minimum Deviation in an Equilateral Prism

For a prism with apex angle `α = 60°`, symmetric minimum deviation occurs when the entry angle matches the exit angle:

```text
δ_min = 2 · arcsin(n · sin(α / 2)) - α
```

- Crown Glass (`n ≈ 1.517`) gives `δ_min ≈ 38.6°`.
- Dense Flint (`n ≈ 1.767`) deviates light by more than `60°`.
- Explore mode starts at Dense Flint with `yaw = +25°` so every wavelength exits cleanly across Screen I.

## 4. The Thin-Lens Equation — Experiment B

An ideal thin lens relates focal length `f`, object distance `dₒ`, and image distance `dᵢ` (`solveThinLens` in `src/optics/math.ts`):

```text
1 / f = 1 / dₒ + 1 / dᵢ       magnification m = -dᵢ / dₒ
```

- **`dₒ = 2f`:** Real inverted image at `dᵢ = 2f`, `|m| = 1`.
- **`dₒ < f`:** Virtual upright magnified image (`dᵢ < 0`).
- **`dₒ = f`:** Outgoing rays emerge collimated (image at infinity).
- **Diverging lens (`f < 0`):** Always produces a virtual diminished image and never completes Experiment B.
- **Try it live:** Open `/?mode=experiments&exp=B` and slide **Screen II Position** until the converging rays collapse onto the central reticle.

## 5. 3D Vector Reflection — Experiment C

Plane mirrors reflect an incoming unit direction `d` across surface normal `n`:

```text
r = d - 2 (d · n) n
```

- Because **Mirror A** receives light along `+X` and must send it toward `-Z`, its normal bisects `(-X)` and `(-Z)` — yaw **`-135°`**.
- **Mirror B** receives light along `-Z` and must send it toward `+X`, so its normal bisects `(+Z)` and `(+X)` — yaw **`+45°`**.
- **Try it live:** Compare unsolved `/?mode=experiments&exp=C` with solved `/?mode=experiments&exp=C&mA=-135&mB=45`.

## 6. Real-Time Graphics Engineering Lessons

- **Decouple physics from rendering:** Keeping `src/optics/` free of Three.js lets unit tests run in < 1 second under Node (`node:test`) with zero browser mocking.
- **Procedural beats heavy assets:** CanvasTextures and custom GLSL shaders give zero external network dependencies and crisp high-DPI markings.
- **Graceful hardware degradation:** Detecting software WebGL early lets you disable expensive transmission/bloom passes without compromising the optical simulation.
- **Pool your dynamic meshes:** Updating pre-allocated ray cylinders avoids GC hitches during smooth slider drags.
