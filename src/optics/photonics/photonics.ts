/**
 * Photonics & Interferometry mathematical models:
 * - Step-index optical fibre coupling (NA, acceptance angle, TIR, attenuation, bend loss)
 * - Michelson interferometer (OPD, phase difference, concentric fringes)
 * - Mach-Zehnder interferometer (dual beam splitters, energy conservation)
 * - Two-mirror laser resonator stability (g1 * g2 criterion & mode spacing)
 */

export const SPEED_OF_LIGHT = 299_792_458; // m/s

export interface FiberParams {
  nCore: number;
  nCladding: number;
  launchMediumN?: number;
  launchAngleDeg: number;
  lengthKm: number;
  attenuationDbPerKm: number;
  bendRadiusMm: number;
  coreDiameterUm: number;
}

export interface FiberResult {
  numericalAperture: number;
  acceptanceAngleDeg: number;
  criticalAngleDeg: number;
  isGuided: boolean;
  couplingEfficiency: number;
  transmittedPowerFraction: number;
  lossDb: number;
  bendLossDb: number;
  vNumber: number; // normalized frequency at 633 nm
  modeRegime: 'single-mode' | 'multi-mode';
  bounceCountPerMeter: number;
}

export function computeOpticalFiber(params: FiberParams): FiberResult {
  const n1 = Math.max(1.01, params.nCore);
  const n2 = Math.min(n1 - 1e-4, Math.max(1.0, params.nCladding));
  const n0 = Math.max(1.0, params.launchMediumN ?? 1.0);

  const na = Math.sqrt(Math.max(0, n1 * n1 - n2 * n2));
  const acceptanceAngleDeg = (Math.asin(Math.min(1, na / n0)) * 180) / Math.PI;
  const criticalAngleDeg = (Math.asin(Math.min(1, n2 / n1)) * 180) / Math.PI;

  const isGuided = Math.abs(params.launchAngleDeg) <= acceptanceAngleDeg;
  const ratio = Math.abs(params.launchAngleDeg) / Math.max(0.1, acceptanceAngleDeg);
  const couplingEfficiency = isGuided ? Math.max(0.15, 1 - 0.18 * ratio * ratio) : Math.max(0, 0.08 * Math.exp(-(ratio - 1) * 4));

  const fiberLossDb = Math.max(0, params.lengthKm) * Math.max(0, params.attenuationDbPerKm);
  // Conceptual macro-bend loss rises sharply below ~20 mm bend radius
  const bendLossDb =
    params.bendRadiusMm < 40
      ? Math.min(18, 2.6 * Math.exp((18 - Math.max(4, params.bendRadiusMm)) / 8))
      : 0;
  const totalLossDb = fiberLossDb + bendLossDb;
  const transmittedPowerFraction = couplingEfficiency * Math.pow(10, -totalLossDb / 10);

  const vNumber =
    (Math.PI * params.coreDiameterUm * 1e-6 * na) / (633e-9);
  const internalRad = Math.asin(
    Math.min(0.99, (n0 * Math.sin((Math.abs(params.launchAngleDeg) * Math.PI) / 180)) / n1)
  );
  const bounceCountPerMeter =
    params.coreDiameterUm > 1
      ? Math.tan(internalRad) / (params.coreDiameterUm * 1e-6)
      : 0;

  return {
    numericalAperture: na,
    acceptanceAngleDeg,
    criticalAngleDeg,
    isGuided,
    couplingEfficiency,
    transmittedPowerFraction,
    lossDb: totalLossDb,
    bendLossDb,
    vNumber,
    modeRegime: vNumber < 2.405 ? 'single-mode' : 'multi-mode',
    bounceCountPerMeter,
  };
}

export interface MichelsonParams {
  /** Wavelength in nm */
  wavelengthNm: number;
  /** Mirror M2 displacement from zero-OPD in micrometers */
  mirrorDisplacementUm: number;
  /** Source coherence length in micrometers */
  coherenceLengthUm: number;
}

export interface MichelsonResult {
  opdUm: number;
  phaseShiftRad: number;
  fringesShifted: number;
  contrast: number;
  centerIntensity: number; // 0..1
  ringProfile: { r: number; intensity: number }[];
}

export function computeMichelson(params: MichelsonParams): MichelsonResult {
  const wlUm = Math.max(0.38, params.wavelengthNm / 1000);
  const opdUm = 2 * params.mirrorDisplacementUm;
  const phaseShiftRad = (2 * Math.PI * opdUm) / wlUm;
  const fringesShifted = opdUm / wlUm;
  const coh = Math.max(2, params.coherenceLengthUm);
  const contrast = Math.exp(-Math.abs(opdUm) / coh);

  const ringProfile: { r: number; intensity: number }[] = [];
  for (let i = 0; i <= 60; i++) {
    const r = i / 60; // normalized screen radius 0..1
    const phase = phaseShiftRad - 6 * Math.PI * r * r;
    const intensity = 0.5 * (1 + contrast * Math.cos(phase));
    ringProfile.push({ r, intensity });
  }

  return {
    opdUm,
    phaseShiftRad,
    fringesShifted,
    contrast,
    centerIntensity: 0.5 * (1 + contrast * Math.cos(phaseShiftRad)),
    ringProfile,
  };
}

export interface MachZehnderParams {
  wavelengthNm: number;
  armDeltaUm: number;
  extraPhaseRad?: number;
}

export interface MachZehnderResult {
  phaseDiffRad: number;
  detector1Intensity: number;
  detector2Intensity: number;
  energySum: number;
}

export function computeMachZehnder(params: MachZehnderParams): MachZehnderResult {
  const wlUm = Math.max(0.38, params.wavelengthNm / 1000);
  const phaseDiffRad = (2 * Math.PI * params.armDeltaUm) / wlUm + (params.extraPhaseRad ?? 0);
  const d1 = Math.pow(Math.cos(phaseDiffRad * 0.5), 2);
  const d2 = Math.pow(Math.sin(phaseDiffRad * 0.5), 2);
  return {
    phaseDiffRad,
    detector1Intensity: d1,
    detector2Intensity: d2,
    energySum: d1 + d2,
  };
}

export interface ResonatorParams {
  /** Cavity length L in meters */
  lengthM: number;
  /** Radius of curvature R1 in meters (Infinity = flat) */
  r1M: number;
  /** Radius of curvature R2 in meters */
  r2M: number;
  /** Wavelength in nm */
  wavelengthNm: number;
}

export interface ResonatorResult {
  g1: number;
  g2: number;
  stabilityProduct: number;
  isStable: boolean;
  fsrMhz: number;
  waistRadiusMm: number | null;
}

export function computeLaserResonator(params: ResonatorParams): ResonatorResult {
  const L = Math.max(0.05, params.lengthM);
  const g1 = Number.isFinite(params.r1M) && Math.abs(params.r1M) > 1e-4 ? 1 - L / params.r1M : 1;
  const g2 = Number.isFinite(params.r2M) && Math.abs(params.r2M) > 1e-4 ? 1 - L / params.r2M : 1;
  const stabilityProduct = g1 * g2;
  const isStable = stabilityProduct >= 0 && stabilityProduct <= 1;
  const fsrMhz = (SPEED_OF_LIGHT / (2 * L)) / 1e6;

  let waistRadiusMm: number | null = null;
  if (isStable && stabilityProduct > 1e-5 && stabilityProduct < 1 - 1e-5) {
    const wlM = params.wavelengthNm * 1e-9;
    const denom = g1 + g2 - 2 * stabilityProduct;
    if (Math.abs(denom) > 1e-5) {
      const w0Sq = (wlM * L / Math.PI) * Math.sqrt((stabilityProduct * (1 - stabilityProduct)) / (denom * denom));
      waistRadiusMm = Math.sqrt(Math.max(0, w0Sq)) * 1000;
    }
  }

  return {
    g1,
    g2,
    stabilityProduct,
    isStable,
    fsrMhz,
    waistRadiusMm,
  };
}
