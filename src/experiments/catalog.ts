import type { DepartmentId, ImagingStationId, PhotonicsStationId } from '../labs/registry';
import type { SimulationResult } from '../optics/types';
import type { WaveOpticsParams, WaveOpticsResult } from '../optics/wave/diffraction';
import type { PolarizationLabParams, PolarizationLabResult } from '../optics/polarization/jones';
import type {
  FiberParams,
  FiberResult,
  MachZehnderParams,
  MachZehnderResult,
  MichelsonParams,
  MichelsonResult,
  ResonatorParams,
  ResonatorResult,
} from '../optics/photonics/photonics';
import type {
  MicroscopeParams,
  MicroscopeResult,
  TelescopeParams,
  TelescopeResult,
} from '../optics/imaging/imaging';

export type TrackId = 'geometric' | 'wave' | 'polarization' | 'photonics';

export interface GrandLabSnapshot {
  geometric: SimulationResult;
  waveParams: WaveOpticsParams;
  waveResult: WaveOpticsResult;
  polParams: PolarizationLabParams;
  polResult: PolarizationLabResult;
  fiberParams: FiberParams;
  fiberResult: FiberResult;
  michelsonParams: MichelsonParams;
  michelsonResult: MichelsonResult;
  machParams: MachZehnderParams;
  machResult: MachZehnderResult;
  resonatorParams: ResonatorParams;
  resonatorResult: ResonatorResult;
  telescopeParams: TelescopeParams;
  telescopeResult: TelescopeResult;
  microscopeParams: MicroscopeParams;
  microscopeResult: MicroscopeResult;
  photonicsStation: PhotonicsStationId;
  imagingStation: ImagingStationId;
  glassMaterialId: string;
}

export interface ExperimentCheck {
  label: string;
  done: boolean;
}

export interface ExperimentEvaluation {
  completed: boolean;
  summary: string;
  checks: ExperimentCheck[];
  resultMetric: string;
}

export interface GrandExperiment {
  id: string;
  number: number;
  title: string;
  track: TrackId;
  department: DepartmentId;
  station?: PhotonicsStationId | ImagingStationId;
  objective: string;
  equation: string;
  variables: string;
  hint: string;
  explanation: string;
  evaluate: (snap: GrandLabSnapshot) => ExperimentEvaluation;
}

export const GRAND_EXPERIMENTS: readonly GrandExperiment[] = [
  // ── Track 1: Geometric Optics (5) ──
  {
    id: 'exp-01-prism',
    number: 1,
    title: 'Split the Light',
    track: 'geometric',
    department: 'geometric',
    objective: 'Rotate the central prism so all 7 spectral bands refract cleanly onto Screen I with zero TIR.',
    equation: 'δ_min = 2·arcsin(n·sin(α/2)) - α',
    variables: 'n = refractive index, α = prism apex angle (60°)',
    hint: 'Try positive prism angles near +19° (N-BK7) or +25° (N-SF11).',
    explanation: 'Cauchy/Sellmeier dispersion bends violet more strongly than red, separating white light into a spectrum.',
    evaluate: (s) => ({
      completed: s.geometric.experimentA.completed,
      summary: s.geometric.experimentA.summary,
      checks: s.geometric.experimentA.checks,
      resultMetric: `Δθ = ${s.geometric.prismMetrics.angularSpreadDeg.toFixed(2)}°`,
    }),
  },
  {
    id: 'exp-02-tir',
    number: 2,
    title: 'Total Internal Reflection',
    track: 'geometric',
    department: 'geometric',
    objective: 'Steepen prism incidence until rays trap inside the glass via total internal reflection (TIR).',
    equation: 'θ_c = arcsin(n₂ / n₁)',
    variables: 'n₁ = glass index, n₂ = air (1.000)',
    hint: 'Rotate the prism toward negative angles (below -10°) to exceed the critical angle.',
    explanation: 'When light moves from a denser medium to air above θ_c, Snell’s law yields sin(θₜ) > 1 and 100% reflects internally.',
    evaluate: (s) => {
      const tir = s.geometric.tirOccurred;
      return {
        completed: tir,
        summary: tir
          ? 'Total internal reflection triggered inside the prism.'
          : 'Rotate the prism until internal exit incidence exceeds θ_c.',
        checks: [
          { label: 'Beam enters prism', done: s.geometric.segments.length >= 2 },
          { label: 'Exit angle > critical angle (TIR)', done: tir },
        ],
        resultMetric: tir ? 'TIR Active' : `n = ${s.geometric.prismMetrics.yellowIndex.toFixed(3)}`,
      };
    },
  },
  {
    id: 'exp-03-focus',
    number: 3,
    title: 'Find the Focus',
    track: 'geometric',
    department: 'geometric',
    objective: 'Slide Screen II onto the real image plane predicted by the thin-lens equation.',
    equation: '1/f = 1/dₒ + 1/dᵢ',
    variables: 'f = focal length, dₒ = object distance, dᵢ = image distance',
    hint: 'Align Screen II position with the calculated ideal image plane.',
    explanation: 'A converging lens bends paraxial rays so they intersect sharply when the screen matches dᵢ.',
    evaluate: (s) => ({
      completed: s.geometric.experimentB.completed,
      summary: s.geometric.experimentB.summary,
      checks: s.geometric.experimentB.checks,
      resultMetric: `blur = ${(s.geometric.thinLens.blurRadius * 100).toFixed(1)} cm`,
    }),
  },
  {
    id: 'exp-04-mirrors',
    number: 4,
    title: 'Mirror Maze',
    track: 'geometric',
    department: 'geometric',
    objective: 'Align Mirror A and Mirror B to thread both brass apertures onto Screen III bullseye.',
    equation: 'R = I - 2(I·N)N',
    variables: 'I = incident direction, N = mirror normal',
    hint: 'Set Mirror A near -135° and Mirror B near +45°.',
    explanation: 'Exact 3D reflection doubles mirror angular error — a 1° mirror tilt shifts the outgoing ray by 2°.',
    evaluate: (s) => ({
      completed: s.geometric.experimentC.completed,
      summary: s.geometric.experimentC.summary,
      checks: s.geometric.experimentC.checks,
      resultMetric: `A1:${s.geometric.apertures[0]?.passed ? 'OK' : '--'} A2:${s.geometric.apertures[1]?.passed ? 'OK' : '--'}`,
    }),
  },
  {
    id: 'exp-05-telescope',
    number: 5,
    title: 'Build a Telescope',
    track: 'geometric',
    department: 'imaging',
    station: 'telescope',
    objective: 'Tune objective and eyepiece focal lengths to reach ≥ 40× angular magnification with Rayleigh limit < 2″.',
    equation: 'M = fₒ / fₑ ,  θ_min = 1.22 λ / D',
    variables: 'fₒ = objective, fₑ = eyepiece, D = aperture diameter',
    hint: 'Increase objective diameter (≥ 80 mm) and lengthen fₒ relative to fₑ.',
    explanation: 'Longer objective focal length boosts angular magnification while aperture diameter D governs diffraction resolution.',
    evaluate: (s) => {
      const mOk = s.telescopeResult.angularMagnification >= 40;
      const rOk = s.telescopeResult.rayleighLimitArcsec < 2.0;
      return {
        completed: mOk && rOk,
        summary: mOk && rOk
          ? `Achieved ${s.telescopeResult.angularMagnification.toFixed(1)}× at ${s.telescopeResult.rayleighLimitArcsec.toFixed(2)}″ resolution.`
          : 'Increase magnification (≥40×) and aperture D for <2.0″ resolution.',
        checks: [
          { label: 'Magnification ≥ 40×', done: mOk },
          { label: 'Rayleigh limit < 2.0″', done: rOk },
        ],
        resultMetric: `${s.telescopeResult.angularMagnification.toFixed(1)}×`,
      };
    },
  },

  // ── Track 2: Wave Optics (5) ──
  {
    id: 'exp-06-single-slit',
    number: 6,
    title: 'The Single Slit',
    track: 'wave',
    department: 'wave',
    objective: 'Configure single-slit diffraction to widen the first minimum beyond 12 mm.',
    equation: 'I(θ) = I₀ (sin β / β)² ,  β = π a sin(θ) / λ',
    variables: 'a = slit width, λ = wavelength, L = screen distance',
    hint: 'Narrow the slit width (a) or increase screen distance (L) to broaden diffraction.',
    explanation: 'Light passing through a narrow opening spreads inversely proportional to slit width a.',
    evaluate: (s) => {
      const isSingle = s.waveParams.apparatus === 'singleSlit';
      const wide = s.waveResult.firstMinimumMm >= 12;
      return {
        completed: isSingle && wide,
        summary: isSingle && wide
          ? `Central maximum half-width is ${s.waveResult.firstMinimumMm.toFixed(1)} mm.`
          : 'Select Single Slit and narrow slit width until 1st min ≥ 12 mm.',
        checks: [
          { label: 'Apparatus set to Single Slit', done: isSingle },
          { label: 'First minimum ≥ 12 mm', done: wide },
        ],
        resultMetric: `y₁ = ${s.waveResult.firstMinimumMm.toFixed(1)} mm`,
      };
    },
  },
  {
    id: 'exp-07-double-slit',
    number: 7,
    title: "Young's Double Slit",
    track: 'wave',
    department: 'wave',
    objective: 'Produce high-contrast coherent double-slit fringes (visibility ≥ 0.9, spacing 2–6 mm).',
    equation: 'I(θ) ∝ (sin β / β)² cos²(π d sin θ / λ)',
    variables: 'd = slit separation, a = slit width, λ = wavelength',
    hint: 'Choose Double Slit, set coherence ≥ 0.9, and adjust separation d.',
    explanation: 'Two coherent wavefronts constructively and destructively interfere inside the broader single-slit envelope.',
    evaluate: (s) => {
      const isDouble = s.waveParams.apparatus === 'doubleSlit';
      const cohOk = s.waveParams.coherence >= 0.9;
      const spOk = s.waveResult.fringeSpacingMm >= 2 && s.waveResult.fringeSpacingMm <= 6;
      return {
        completed: isDouble && cohOk && spOk,
        summary: isDouble && cohOk && spOk
          ? `Crisp Young fringes spaced ${s.waveResult.fringeSpacingMm.toFixed(2)} mm apart.`
          : 'Use Double Slit with coherence ≥ 0.9 and spacing 2–6 mm.',
        checks: [
          { label: 'Double Slit active', done: isDouble },
          { label: 'Coherence ≥ 0.90', done: cohOk },
          { label: 'Fringe spacing 2–6 mm', done: spOk },
        ],
        resultMetric: `Δy = ${s.waveResult.fringeSpacingMm.toFixed(2)} mm`,
      };
    },
  },
  {
    id: 'exp-08-grating',
    number: 8,
    title: 'The Diffraction Grating',
    track: 'wave',
    department: 'wave',
    objective: 'Use ≥ 8 slits to sharpen principal maxima with at least 3 visible orders.',
    equation: 'd sin θ = m λ',
    variables: 'd = grating spacing, m = integer order, N = slit count',
    hint: 'Select Grating and increase slit count N ≥ 8.',
    explanation: 'Adding more slits concentrates energy into razor-sharp maxima separated by wavelength.',
    evaluate: (s) => {
      const isGrating = s.waveParams.apparatus === 'grating';
      const nOk = s.waveParams.slitCount >= 8;
      const ordOk = s.waveResult.gratingOrdersDeg.length >= 3;
      return {
        completed: isGrating && nOk && ordOk,
        summary: isGrating && nOk && ordOk
          ? `${s.waveParams.slitCount}-slit grating showing ${s.waveResult.gratingOrdersDeg.length} orders.`
          : 'Switch to Grating with N ≥ 8 slits and ≥ 3 visible orders.',
        checks: [
          { label: 'Grating mode active', done: isGrating },
          { label: 'Slit count N ≥ 8', done: nOk },
          { label: 'At least 3 diffraction orders', done: ordOk },
        ],
        resultMetric: `${s.waveResult.gratingOrdersDeg.length} orders`,
      };
    },
  },
  {
    id: 'exp-09-wavelength',
    number: 9,
    title: 'Measure the Wavelength',
    track: 'wave',
    department: 'wave',
    objective: 'Tune a double-slit source until fringe spacing reaches 4.0 ± 0.35 mm (inferring λ = d·Δy / L).',
    equation: 'λ = d · Δy / L',
    variables: 'Δy = fringe spacing, d = separation, L = screen distance',
    hint: 'Use Double Slit and adjust wavelength λ or distance L toward Δy ≈ 4.0 mm.',
    explanation: 'Precise measurement of macroscopic fringe spacing lets you deduce nanometer-scale light wavelengths.',
    evaluate: (s) => {
      const isDouble = s.waveParams.apparatus === 'doubleSlit';
      const err = Math.abs(s.waveResult.fringeSpacingMm - 4.0);
      const hit = isDouble && err <= 0.35;
      return {
        completed: hit,
        summary: hit
          ? `Target reached: Δy = ${s.waveResult.fringeSpacingMm.toFixed(2)} mm (λ = ${s.waveParams.wavelengthNm} nm).`
          : 'Tune Double Slit fringe spacing to 4.00 ± 0.35 mm.',
        checks: [
          { label: 'Double Slit active', done: isDouble },
          { label: '|Δy - 4.0 mm| ≤ 0.35 mm', done: isDouble && err <= 0.35 },
        ],
        resultMetric: `Δy = ${s.waveResult.fringeSpacingMm.toFixed(2)} mm`,
      };
    },
  },
  {
    id: 'exp-10-coherence',
    number: 10,
    title: 'Coherence & Visibility',
    track: 'wave',
    department: 'wave',
    objective: 'Reduce source coherence below 0.25 to observe interference fringes washing into a smooth envelope.',
    equation: 'V = (I_max - I_min) / (I_max + I_min)',
    variables: 'V = fringe visibility (0 incoherent → 1 coherent)',
    hint: 'Drag the Coherence slider below 0.25 while viewing Double Slit.',
    explanation: 'Incoherent light lacks fixed phase relationships, eliminating constructive/destructive fringes.',
    evaluate: (s) => {
      const multi = s.waveParams.apparatus !== 'singleSlit';
      const lowCoh = s.waveParams.coherence <= 0.25;
      return {
        completed: multi && lowCoh,
        summary: multi && lowCoh
          ? `Fringes washed out at visibility V = ${s.waveResult.visibility.toFixed(2)}.`
          : 'Use Double Slit or Grating and lower coherence ≤ 0.25.',
        checks: [
          { label: 'Multi-slit interference active', done: multi },
          { label: 'Coherence ≤ 0.25', done: lowCoh },
        ],
        resultMetric: `V = ${s.waveResult.visibility.toFixed(2)}`,
      };
    },
  },

  // ── Track 3: Polarization (4) ──
  {
    id: 'exp-11-malus',
    number: 11,
    title: "Malus's Law",
    track: 'polarization',
    department: 'polarization',
    objective: 'Cross the analyzer perpendicular to the polarizer (zero wave plate) to extinguish transmission (< 2%).',
    equation: 'I = I₀ cos²(θ)',
    variables: 'θ = angle between polarizer and analyzer axes',
    hint: 'Set wave plate to None and rotate Analyzer 90° from Polarizer.',
    explanation: 'Only the electric-field component parallel to the analyzer transmission axis passes through.',
    evaluate: (s) => {
      const noPlate = s.polParams.wavePlate === 'none';
      const ext = s.polResult.malusFraction < 0.02;
      return {
        completed: noPlate && ext,
        summary: noPlate && ext
          ? `Extinguished: ${(s.polResult.malusFraction * 100).toFixed(1)}% transmitted.`
          : 'Remove wave plate and cross Analyzer 90° from Polarizer.',
        checks: [
          { label: 'Wave plate set to None', done: noPlate },
          { label: 'Transmitted fraction < 2%', done: ext },
        ],
        resultMetric: `T = ${(s.polResult.malusFraction * 100).toFixed(1)}%`,
      };
    },
  },
  {
    id: 'exp-12-brewster',
    number: 12,
    title: "Brewster's Angle",
    track: 'polarization',
    department: 'polarization',
    objective: 'Tune incidence angle to Brewster’s angle so p-polarized Fresnel reflection drops below 0.5%.',
    equation: 'tan(θ_B) = n₂ / n₁',
    variables: 'θ_B = Brewster angle, n₁/n₂ = interface indices',
    hint: 'For air → N-BK7 (1.52), θ_B ≈ 56.6°; for air → water (1.33), θ_B ≈ 53.1°.',
    explanation: 'At θ_B, reflected and refracted rays are orthogonal and oscillating dipoles cannot radiate along the p-reflected direction.',
    evaluate: (s) => {
      const ok = !s.polResult.fresnel.tir && s.polResult.fresnel.rp < 0.005;
      return {
        completed: ok,
        summary: ok
          ? `Zero p-reflection at θ = ${s.polParams.incidenceDeg.toFixed(1)}° (θ_B = ${s.polResult.fresnel.brewsterDeg.toFixed(1)}°).`
          : `Target θ_B ≈ ${s.polResult.fresnel.brewsterDeg.toFixed(1)}° to extinguish R_p.`,
        checks: [
          { label: 'R_p < 0.5%', done: ok },
        ],
        resultMetric: `R_p = ${(s.polResult.fresnel.rp * 100).toFixed(2)}%`,
      };
    },
  },
  {
    id: 'exp-13-qwp',
    number: 13,
    title: 'Quarter-Wave Plate',
    track: 'polarization',
    department: 'polarization',
    objective: 'Insert the Quarter-Wave Plate at 45° relative to the polarizer to generate circularly polarized light.',
    equation: 'J_QWP = R(-θ) diag(e^{iπ/4}, e^{-iπ/4}) R(θ)',
    variables: 'δ = π/2 retardance, fast axis offset ±45°',
    hint: 'Select Quarter-Wave Plate and align its angle 45° from Polarizer.',
    explanation: 'A π/2 phase shift between equal orthogonal field components makes the electric-field vector rotate in a circle.',
    evaluate: (s) => {
      const isQwp = s.polParams.wavePlate === 'qwp';
      const isCirc = s.polResult.afterWavePlate.kind === 'circular';
      return {
        completed: isQwp && isCirc,
        summary: isQwp && isCirc
          ? `Circular (${s.polResult.afterWavePlate.handedness}-handed) polarization achieved.`
          : 'Select Quarter-Wave Plate and orient fast axis 45° from polarizer.',
        checks: [
          { label: 'Quarter-Wave Plate inserted', done: isQwp },
          { label: 'Output state is circular', done: isCirc },
        ],
        resultMetric: s.polResult.afterWavePlate.kind,
      };
    },
  },
  {
    id: 'exp-14-calcite',
    number: 14,
    title: 'Calcite Birefringence',
    track: 'polarization',
    department: 'polarization',
    objective: 'Insert the birefringent calcite crystal to split orthogonal o-ray and e-ray states into elliptical light.',
    equation: 'Δn = |nₒ - nₑ| (CaCO₃ ≈ 0.172 at 588 nm)',
    variables: 'nₒ = ordinary index, nₑ = extraordinary index',
    hint: 'Select Calcite Crystal and rotate it away from 0°/90° axes.',
    explanation: 'Anisotropic calcite refracts orthogonal linear polarizations at different speeds, splitting and elliptically retarding the beam.',
    evaluate: (s) => {
      const isCal = s.polParams.wavePlate === 'calcite';
      const split = Math.abs(s.polResult.afterWavePlate.ellipticityDeg) > 10;
      return {
        completed: isCal && split,
        summary: isCal && split
          ? `Calcite walk-off active (${s.polResult.calciteSplitDeg.toFixed(1)}°), ellipticity ${s.polResult.afterWavePlate.ellipticityDeg.toFixed(1)}°.`
          : 'Select Calcite and angle fast axis between 15° and 75°.',
        checks: [
          { label: 'Calcite crystal inserted', done: isCal },
          { label: 'Ellipticity > 10°', done: split },
        ],
        resultMetric: `ε = ${s.polResult.afterWavePlate.ellipticityDeg.toFixed(1)}°`,
      };
    },
  },

  // ── Track 4: Photonics & Interferometry (4) ──
  {
    id: 'exp-15-michelson',
    number: 15,
    title: 'Michelson Interferometer',
    track: 'photonics',
    department: 'photonics',
    objective: 'Translate movable mirror M2 to shift at least 6 interference fringes while maintaining contrast ≥ 0.65.',
    equation: 'Δφ = 4π Δx / λ',
    variables: 'Δx = mirror displacement, OPD = 2Δx, λ = wavelength',
    hint: 'Shift M2 displacement past ~1.8 μm (green light) while keeping coherence length high.',
    explanation: 'Each half-wavelength mirror displacement adds one full wavelength of optical path difference, shifting the ring pattern by 1 fringe.',
    evaluate: (s) => {
      const shifted = Math.abs(s.michelsonResult.fringesShifted) >= 6;
      const cOk = s.michelsonResult.contrast >= 0.65;
      return {
        completed: shifted && cOk,
        summary: shifted && cOk
          ? `Shifted ${s.michelsonResult.fringesShifted.toFixed(1)} fringes at contrast ${s.michelsonResult.contrast.toFixed(2)}.`
          : 'Shift M2 by ≥ 6 fringes with fringe contrast ≥ 0.65.',
        checks: [
          { label: '|Fringes shifted| ≥ 6', done: shifted },
          { label: 'Contrast ≥ 0.65', done: cOk },
        ],
        resultMetric: `${s.michelsonResult.fringesShifted.toFixed(1)} fringes`,
      };
    },
  },
  {
    id: 'exp-16-fiber',
    number: 16,
    title: 'Fibre Numerical Aperture',
    track: 'photonics',
    department: 'photonics',
    objective: 'Achieve guided TIR fibre coupling with NA ≥ 0.25 and transmitted power ≥ 50%.',
    equation: 'NA = √(n_core² - n_clad²) ,  n₀ sin(θ_max) = NA',
    variables: 'n_core, n_clad = step-index media, θ_launch = input angle',
    hint: 'Keep launch angle inside θ_max and bend radius above 20 mm.',
    explanation: 'Rays launched within the acceptance cone strike the core/cladding boundary above the critical angle and guide by TIR.',
    evaluate: (s) => {
      const naOk = s.fiberResult.numericalAperture >= 0.25;
      const gOk = s.fiberResult.isGuided;
      const pOk = s.fiberResult.transmittedPowerFraction >= 0.5;
      return {
        completed: naOk && gOk && pOk,
        summary: naOk && gOk && pOk
          ? `Guided at NA=${s.fiberResult.numericalAperture.toFixed(3)}, T=${(s.fiberResult.transmittedPowerFraction * 100).toFixed(0)}%.`
          : 'Tune core/cladding for NA ≥ 0.25 and launch angle inside θ_max.',
        checks: [
          { label: 'NA ≥ 0.25', done: naOk },
          { label: 'Ray guided inside θ_max', done: gOk },
          { label: 'Transmitted power ≥ 50%', done: pOk },
        ],
        resultMetric: `NA = ${s.fiberResult.numericalAperture.toFixed(3)}`,
      };
    },
  },
  {
    id: 'exp-17-mach',
    number: 17,
    title: 'Mach-Zehnder Interferometer',
    track: 'photonics',
    department: 'photonics',
    objective: 'Adjust arm phase delay to route ≥ 95% of optical power exclusively into Detector 2.',
    equation: 'I₁ = cos²(Δφ/2) ,  I₂ = sin²(Δφ/2)',
    variables: 'Δφ = phase difference between upper and lower arms',
    hint: 'Shift arm difference near half a wavelength (Δφ ≈ π rad).',
    explanation: 'Dual 50/50 beam splitters turn path phase shifts directly into complementary power switching between outputs D1 and D2.',
    evaluate: (s) => {
      const ok = s.machResult.detector2Intensity >= 0.95;
      return {
        completed: ok,
        summary: ok
          ? `Routed ${(s.machResult.detector2Intensity * 100).toFixed(1)}% power to Detector 2 (sum = ${s.machResult.energySum.toFixed(2)}).`
          : 'Adjust arm path difference until Detector 2 receives ≥ 95%.',
        checks: [
          { label: 'D2 intensity ≥ 95%', done: ok },
        ],
        resultMetric: `D2 = ${(s.machResult.detector2Intensity * 100).toFixed(0)}%`,
      };
    },
  },
  {
    id: 'exp-18-resonator',
    number: 18,
    title: 'Laser Cavity Stability',
    track: 'photonics',
    department: 'photonics',
    objective: 'Place a two-mirror optical resonator into the stable region (0 < g₁·g₂ < 0.75) with FSR ≥ 250 MHz.',
    equation: 'g₁g₂ = (1 - L/R₁)(1 - L/R₂) ,  Δν = c / (2L)',
    variables: 'L = cavity length, R₁/R₂ = mirror radii of curvature',
    hint: 'Keep cavity length L ≤ 0.6 m and choose concave radii R₁, R₂ > L/2.',
    explanation: 'Only resonators satisfying 0 ≤ g₁g₂ ≤ 1 trap bouncing Gaussian modes over thousands of cavity round trips.',
    evaluate: (s) => {
      const stable = s.resonatorResult.isStable && s.resonatorResult.stabilityProduct > 0 && s.resonatorResult.stabilityProduct < 0.75;
      const fsrOk = s.resonatorResult.fsrMhz >= 250;
      return {
        completed: stable && fsrOk,
        summary: stable && fsrOk
          ? `Stable cavity: g₁g₂ = ${s.resonatorResult.stabilityProduct.toFixed(2)}, FSR = ${s.resonatorResult.fsrMhz.toFixed(0)} MHz.`
          : 'Adjust L, R₁, R₂ so 0 < g₁g₂ < 0.75 and FSR ≥ 250 MHz.',
        checks: [
          { label: '0 < g₁g₂ < 0.75 (stable)', done: stable },
          { label: 'FSR ≥ 250 MHz', done: fsrOk },
        ],
        resultMetric: `g₁g₂ = ${s.resonatorResult.stabilityProduct.toFixed(2)}`,
      };
    },
  },
];

export const TRACK_LABELS: Record<TrackId, string> = {
  geometric: 'Geometric Optics',
  wave: 'Wave Optics',
  polarization: 'Polarization',
  photonics: 'Photonics & Interferometry',
};
