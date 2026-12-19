export type DiffractionApparatus = 'singleSlit' | 'doubleSlit' | 'grating';
export type DiffractionModel = 'fraunhofer' | 'fresnelApprox';

export interface WaveOpticsParams {
  apparatus: DiffractionApparatus;
  model: DiffractionModel;
  /** Wavelength in nanometers (380..750 nm) */
  wavelengthNm: number;
  /** Slit width a in micrometers (10..200 um) */
  slitWidthUm: number;
  /** Slit center-to-center separation d in micrometers (40..500 um) */
  slitSeparationUm: number;
  /** Number of slits for multi-slit grating (2..24) */
  slitCount: number;
  /** Distance L from slit plane to screen in meters (0.4..3.0 m) */
  screenDistanceM: number;
  /** Temporal/spatial coherence factor (0 = incoherent, 1 = fully coherent) */
  coherence: number;
  /** Screen half-width sampled in millimeters */
  screenHalfWidthMm?: number;
  /** Sample resolution */
  samples?: number;
}

export interface WaveIntensitySample {
  xMm: number;
  thetaRad: number;
  intensity: number; // normalized 0..1
  envelope: number; // single-slit diffraction envelope 0..1
}

export interface WaveOpticsResult {
  samples: WaveIntensitySample[];
  firstMinimumMm: number;
  fringeSpacingMm: number;
  fresnelNumber: number;
  regime: 'Fraunhofer (far-field)' | 'Fresnel (near-field approx)';
  gratingOrdersDeg: { order: number; angleDeg: number; screenMm: number }[];
  visibility: number;
  peakIntensity: number;
  modelNote: string;
}

/**
 * Numerically stable sinc(x) = sin(x) / x with exact sinc(0) = 1 limit.
 */
export function sinc(x: number): number {
  if (Math.abs(x) < 1e-7) {
    return 1 - (x * x) / 6;
  }
  return Math.sin(x) / x;
}

/**
 * Computes single-slit Fraunhofer intensity factor: (sin(beta) / beta)^2
 * where beta = pi * a * sin(theta) / lambda.
 */
export function singleSlitEnvelope(
  thetaRad: number,
  slitWidthM: number,
  wavelengthM: number
): number {
  const beta = (Math.PI * slitWidthM * Math.sin(thetaRad)) / Math.max(1e-12, wavelengthM);
  const s = sinc(beta);
  return s * s;
}

/**
 * Computes coherent multi-slit interference factor normalized to 0..1:
 * ((sin(N * delta) / sin(delta)) / N)^2 where delta = pi * d * sin(theta) / lambda.
 */
export function multiSlitInterference(
  thetaRad: number,
  slitSeparationM: number,
  wavelengthM: number,
  slitCount: number
): number {
  const N = Math.max(1, Math.round(slitCount));
  if (N === 1) return 1;
  const delta = (Math.PI * slitSeparationM * Math.sin(thetaRad)) / Math.max(1e-12, wavelengthM);
  const denom = Math.sin(delta);
  if (Math.abs(denom) < 1e-7) return 1;
  const ratio = Math.sin(N * delta) / (N * denom);
  return ratio * ratio;
}

/**
 * Pure analytical wave-optics simulation for single-slit, double-slit, and multi-slit grating.
 * Includes coherent/incoherent visibility blending and a simplified Fresnel near-field correction.
 */
export function computeWaveOptics(params: WaveOpticsParams): WaveOpticsResult {
  const wlM = Math.max(380, Math.min(780, params.wavelengthNm)) * 1e-9;
  const aM = Math.max(2, params.slitWidthUm) * 1e-6;
  const dM = Math.max(params.slitWidthUm * 1.1, params.slitSeparationUm) * 1e-6;
  const L = Math.max(0.25, params.screenDistanceM);
  const coherence = Math.min(1, Math.max(0, params.coherence));
  const halfWidthMm = params.screenHalfWidthMm ?? 24;
  const count = Math.max(65, params.samples ?? 241);

  const N = params.apparatus === 'singleSlit' ? 1 : params.apparatus === 'doubleSlit' ? 2 : Math.max(2, Math.min(40, Math.round(params.slitCount)));

  // Fresnel number F = a^2 / (lambda * L)
  const fresnelNumber = (aM * aM) / (wlM * L);
  const useFresnelApprox = params.model === 'fresnelApprox';

  const samples: WaveIntensitySample[] = [];
  let maxVal = 1e-9;

  for (let i = 0; i < count; i++) {
    const xMm = -halfWidthMm + (2 * halfWidthMm * i) / (count - 1);
    const xM = xMm * 1e-3;
    const thetaRad = Math.atan2(xM, L);

    const envRaw = singleSlitEnvelope(thetaRad, aM, wlM);
    // Simplified Fresnel near-field smoothing lifts dark minima proportionally to F/(1+F)
    const nearFieldLift = useFresnelApprox ? Math.min(0.32, fresnelNumber * 0.65) : 0;
    const envelope = envRaw * (1 - nearFieldLift) + nearFieldLift * Math.exp(-(xMm * xMm) / (halfWidthMm * halfWidthMm * 0.35));

    let intensity = envelope;
    if (N >= 2) {
      const interf =
        N === 2
          ? Math.pow(
              Math.cos((Math.PI * dM * Math.sin(thetaRad)) / wlM),
              2
            )
          : multiSlitInterference(thetaRad, dM, wlM, N);
      // Partial coherence blends coherent interference with incoherent flat average (0.5 for double slit, 1/N for grating)
      const incoherentAvg = N === 2 ? 0.5 : 1 / N;
      intensity = envelope * (coherence * interf + (1 - coherence) * incoherentAvg);
    }

    if (intensity > maxVal) maxVal = intensity;
    samples.push({ xMm, thetaRad, intensity, envelope });
  }

  for (const s of samples) {
    s.intensity = Math.max(0, Math.min(1, s.intensity / maxVal));
  }

  const firstMinimumMm = (wlM * L / aM) * 1000;
  const fringeSpacingMm = N >= 2 ? (wlM * L / dM) * 1000 : 0;

  // Grating principal maxima: d sin(theta) = m * lambda
  const gratingOrdersDeg: WaveOpticsResult['gratingOrdersDeg'] = [];
  if (N >= 2) {
    const maxOrder = Math.min(4, Math.floor(dM / wlM));
    for (let m = -maxOrder; m <= maxOrder; m++) {
      const sinT = (m * wlM) / dM;
      if (Math.abs(sinT) < 0.98) {
        const theta = Math.asin(sinT);
        gratingOrdersDeg.push({
          order: m,
          angleDeg: (theta * 180) / Math.PI,
          screenMm: Math.tan(theta) * L * 1000,
        });
      }
    }
  }

  return {
    samples,
    firstMinimumMm,
    fringeSpacingMm,
    fresnelNumber,
    regime: useFresnelApprox ? 'Fresnel (near-field approx)' : 'Fraunhofer (far-field)',
    gratingOrdersDeg,
    visibility: N >= 2 ? coherence : 0,
    peakIntensity: 1,
    modelNote: useFresnelApprox
      ? 'Analytical scalar Fraunhofer profile with a simplified Fresnel-number contrast softening for near-field pedagogy.'
      : 'Exact scalar Fraunhofer far-field analytical model assuming monochromatic plane-wave illumination (valid when F ≪ 1).',
  };
}
