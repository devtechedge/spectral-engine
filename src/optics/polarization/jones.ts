export interface Complex {
  re: number;
  im: number;
}

export type JonesVector = [Complex, Complex];
export type JonesMatrix = [[Complex, Complex], [Complex, Complex]];
export type StokesVector = [number, number, number, number];

export const cAdd = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im });
export const cSub = (a: Complex, b: Complex): Complex => ({ re: a.re - b.re, im: a.im - b.im });
export const cMul = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
export const cConj = (a: Complex): Complex => ({ re: a.re, im: -a.im });
export const cAbsSq = (a: Complex): number => a.re * a.re + a.im * a.im;
export const cAbs = (a: Complex): number => Math.sqrt(cAbsSq(a));
export const cExpI = (phi: number): Complex => ({ re: Math.cos(phi), im: Math.sin(phi) });

export function applyJones(m: JonesMatrix, v: JonesVector): JonesVector {
  return [
    cAdd(cMul(m[0][0], v[0]), cMul(m[0][1], v[1])),
    cAdd(cMul(m[1][0], v[0]), cMul(m[1][1], v[1])),
  ];
}

export function jonesIntensity(v: JonesVector): number {
  return cAbsSq(v[0]) + cAbsSq(v[1]);
}

export function linearPolarizerMatrix(angleDeg: number): JonesMatrix {
  const th = (angleDeg * Math.PI) / 180;
  const c = Math.cos(th);
  const s = Math.sin(th);
  return [
    [{ re: c * c, im: 0 }, { re: c * s, im: 0 }],
    [{ re: c * s, im: 0 }, { re: s * s, im: 0 }],
  ];
}

/**
 * General wave-plate retarder matrix with fast axis at angleDeg and retardance deltaRad
 * (pi/2 = quarter-wave plate, pi = half-wave plate).
 */
export function wavePlateMatrix(angleDeg: number, retardanceRad: number): JonesMatrix {
  const th = (angleDeg * Math.PI) / 180;
  const c = Math.cos(th);
  const s = Math.sin(th);
  const pFast = cExpI(retardanceRad * 0.5);
  const pSlow = cExpI(-retardanceRad * 0.5);
  const c2 = { re: c * c, im: 0 };
  const s2 = { re: s * s, im: 0 };
  const cs = { re: c * s, im: 0 };

  return [
    [cAdd(cMul(c2, pFast), cMul(s2, pSlow)), cMul(cs, cSub(pFast, pSlow))],
    [cMul(cs, cSub(pFast, pSlow)), cAdd(cMul(s2, pFast), cMul(c2, pSlow))],
  ];
}

export function jonesToStokes(v: JonesVector): StokesVector {
  const ex = v[0];
  const ey = v[1];
  const s0 = cAbsSq(ex) + cAbsSq(ey);
  const s1 = cAbsSq(ex) - cAbsSq(ey);
  const cross = cMul(ex, cConj(ey));
  const s2 = 2 * cross.re;
  const s3 = -2 * cross.im;
  return [s0, s1, s2, s3];
}

export interface PolarizationStateDescriptor {
  intensity: number;
  stokes: StokesVector;
  dop: number; // degree of polarization 0..1
  azimuthDeg: number;
  ellipticityDeg: number;
  kind: 'unpolarized' | 'linear' | 'circular' | 'elliptical';
  handedness: 'none' | 'right' | 'left';
}

export function describeStokes(stokes: StokesVector): PolarizationStateDescriptor {
  const [s0, s1, s2, s3] = stokes;
  if (s0 < 1e-6) {
    return {
      intensity: 0,
      stokes: [0, 0, 0, 0],
      dop: 0,
      azimuthDeg: 0,
      ellipticityDeg: 0,
      kind: 'unpolarized',
      handedness: 'none',
    };
  }
  const polMag = Math.sqrt(s1 * s1 + s2 * s2 + s3 * s3);
  const dop = Math.min(1, polMag / s0);
  if (dop < 0.05) {
    return {
      intensity: s0,
      stokes,
      dop,
      azimuthDeg: 0,
      ellipticityDeg: 0,
      kind: 'unpolarized',
      handedness: 'none',
    };
  }

  const azimuthDeg = (0.5 * Math.atan2(s2, s1) * 180) / Math.PI;
  const ellipticityDeg =
    (0.5 * Math.asin(Math.max(-1, Math.min(1, s3 / Math.max(1e-6, polMag)))) * 180) / Math.PI;
  const absEll = Math.abs(ellipticityDeg);
  const kind = absEll < 5 ? 'linear' : absEll > 40 ? 'circular' : 'elliptical';
  const handedness = kind === 'linear' ? 'none' : s3 >= 0 ? 'right' : 'left';

  return {
    intensity: s0,
    stokes,
    dop,
    azimuthDeg,
    ellipticityDeg,
    kind,
    handedness,
  };
}

/** Malus's law: I = I0 * cos^2(theta) */
export function malusLaw(i0: number, deltaAngleDeg: number): number {
  const c = Math.cos((deltaAngleDeg * Math.PI) / 180);
  return i0 * c * c;
}

/**
 * Fresnel intensity reflectance R_s and R_p for an interface n1 -> n2 at incidence angleDeg.
 */
export function fresnelReflectance(
  angleDeg: number,
  n1: number,
  n2: number
): { rs: number; rp: number; ts: number; tp: number; brewsterDeg: number; tir: boolean } {
  const brewsterDeg = (Math.atan2(n2, Math.max(1e-6, n1)) * 180) / Math.PI;
  const thI = (Math.max(0, Math.min(89.9, angleDeg)) * Math.PI) / 180;
  const sinI = Math.sin(thI);
  const cosI = Math.cos(thI);
  const sinT = (n1 / Math.max(1e-6, n2)) * sinI;

  if (sinT >= 1) {
    return { rs: 1, rp: 1, ts: 0, tp: 0, brewsterDeg, tir: true };
  }

  const cosT = Math.sqrt(Math.max(0, 1 - sinT * sinT));
  const rsAmp = (n1 * cosI - n2 * cosT) / (n1 * cosI + n2 * cosT);
  const rpAmp = (n1 * cosT - n2 * cosI) / (n1 * cosT + n2 * cosI);
  const rs = rsAmp * rsAmp;
  const rp = rpAmp * rpAmp;
  return { rs, rp, ts: 1 - rs, tp: 1 - rp, brewsterDeg, tir: false };
}

export type WavePlateMode = 'none' | 'qwp' | 'hwp' | 'calcite';

export interface PolarizationLabParams {
  sourceUnpolarized: boolean;
  polarizerAngleDeg: number;
  wavePlate: WavePlateMode;
  wavePlateAngleDeg: number;
  analyzerAngleDeg: number;
  incidenceDeg: number;
  interfaceN1: number;
  interfaceN2: number;
}

export interface PolarizationLabResult {
  afterPolarizer: PolarizationStateDescriptor;
  afterWavePlate: PolarizationStateDescriptor;
  afterAnalyzer: PolarizationStateDescriptor;
  jonesAfterWavePlate: JonesVector;
  fresnel: ReturnType<typeof fresnelReflectance>;
  malusFraction: number;
  calciteSplitDeg: number;
}

/**
 * Full polarization bench evaluation combining Jones calculus, Stokes descriptors,
 * Malus's law, Fresnel reflection, and calcite uniaxial birefringence.
 */
export function computePolarizationLab(params: PolarizationLabParams): PolarizationLabResult {
  const startIntensity = params.sourceUnpolarized ? 0.5 : 1.0;
  const pRad = (params.polarizerAngleDeg * Math.PI) / 180;
  const vAfterPol: JonesVector = [
    { re: Math.sqrt(startIntensity) * Math.cos(pRad), im: 0 },
    { re: Math.sqrt(startIntensity) * Math.sin(pRad), im: 0 },
  ];

  let vAfterWP = vAfterPol;
  let calciteSplitDeg = 0;

  if (params.wavePlate === 'qwp') {
    vAfterWP = applyJones(wavePlateMatrix(params.wavePlateAngleDeg, Math.PI * 0.5), vAfterPol);
  } else if (params.wavePlate === 'hwp') {
    vAfterWP = applyJones(wavePlateMatrix(params.wavePlateAngleDeg, Math.PI), vAfterPol);
  } else if (params.wavePlate === 'calcite') {
    // Representative calcite birefringent retardance & walk-off separation (n_o = 1.658, n_e = 1.486)
    vAfterWP = applyJones(wavePlateMatrix(params.wavePlateAngleDeg, 1.85), vAfterPol);
    calciteSplitDeg = 6.2; // classic calcite ordinary/extraordinary walk-off angle
  }

  const vAfterAnalyzer = applyJones(linearPolarizerMatrix(params.analyzerAngleDeg), vAfterWP);

  const afterPolarizer = describeStokes(jonesToStokes(vAfterPol));
  const afterWavePlate = describeStokes(jonesToStokes(vAfterWP));
  const afterAnalyzer = describeStokes(jonesToStokes(vAfterAnalyzer));
  const malusFraction =
    afterPolarizer.intensity > 1e-6
      ? afterAnalyzer.intensity / afterPolarizer.intensity
      : 0;

  return {
    afterPolarizer,
    afterWavePlate,
    afterAnalyzer,
    jonesAfterWavePlate: vAfterWP,
    fresnel: fresnelReflectance(params.incidenceDeg, params.interfaceN1, params.interfaceN2),
    malusFraction,
    calciteSplitDeg,
  };
}
