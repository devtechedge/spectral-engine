export type DispersionModel = 'sellmeier' | 'cauchy' | 'constant';

export type OpticalMaterialId =
  | 'nbk7'
  | 'nsf11'
  | 'fusedSilica'
  | 'borofloat'
  | 'diamond'
  | 'sapphire'
  | 'calcite'
  | 'pmma'
  | 'water'
  | 'air';

export interface SellmeierCoefficients {
  B1: number;
  B2: number;
  B3: number;
  C1: number; // um^2
  C2: number; // um^2
  C3: number; // um^2
}

export interface OpticalMaterialEntry {
  id: OpticalMaterialId;
  name: string;
  designation: string;
  model: DispersionModel;
  sellmeier?: SellmeierCoefficients;
  cauchy?: { A: number; B: number; C?: number };
  constantN?: number;
  /** Extraordinary ray Sellmeier coefficients for birefringent crystals (e.g. Calcite) */
  extraordinarySellmeier?: SellmeierCoefficients;
  /** Valid wavelength range in nm */
  validRangeNm: [number, number];
  /** Reference index at sodium d-line (587.6 nm) */
  nd: number;
  abbeNumber: number | null;
  tintHex: string;
  birefringent?: boolean;
  notes: string;
  source: string;
}

/**
 * Verified published optical dispersion coefficients (wavelength in micrometers).
 * Sellmeier form: n^2(lambda) = 1 + sum_i (B_i * lambda^2) / (lambda^2 - C_i)
 * Cauchy form:    n(lambda)   = A + B / lambda^2 + C / lambda^4
 */
export const OPTICAL_MATERIALS: Record<OpticalMaterialId, OpticalMaterialEntry> = {
  nbk7: {
    id: 'nbk7',
    name: 'Crown Glass',
    designation: 'N-BK7',
    model: 'sellmeier',
    sellmeier: {
      B1: 1.03961212,
      B2: 0.231792344,
      B3: 1.01046945,
      C1: 0.00600069867,
      C2: 0.0200179144,
      C3: 103.560653,
    },
    validRangeNm: [300, 2500],
    nd: 1.5168,
    abbeNumber: 64.17,
    tintHex: '#e4f0f5',
    notes: 'High internal transmission across visible/NIR; standard precision prism & lens glass.',
    source: 'SCHOTT Optical Glass Data Sheet (N-BK7)',
  },
  nsf11: {
    id: 'nsf11',
    name: 'Dense Flint',
    designation: 'N-SF11',
    model: 'sellmeier',
    sellmeier: {
      B1: 1.73759695,
      B2: 0.313747346,
      B3: 1.89878101,
      C1: 0.013188707,
      C2: 0.0623068142,
      C3: 155.23629,
    },
    validRangeNm: [370, 2500],
    nd: 1.7847,
    abbeNumber: 25.68,
    tintHex: '#f5eedc',
    notes: 'Lead-free high-index flint glass producing wide angular spectral dispersion.',
    source: 'SCHOTT Optical Glass Data Sheet (N-SF11)',
  },
  fusedSilica: {
    id: 'fusedSilica',
    name: 'Fused Silica',
    designation: 'SiO₂',
    model: 'sellmeier',
    sellmeier: {
      B1: 0.6961663,
      B2: 0.4079426,
      B3: 0.8974794,
      C1: 0.0684043 * 0.0684043,
      C2: 0.1162414 * 0.1162414,
      C3: 9.896161 * 9.896161,
    },
    validRangeNm: [210, 3700],
    nd: 1.4585,
    abbeNumber: 67.82,
    tintHex: '#edf5ff',
    notes: 'Low thermal expansion synthetic quartz; exceptional UV-to-IR transmission.',
    source: 'Malitson (1965), J. Opt. Soc. Am. 55, 1205',
  },
  borofloat: {
    id: 'borofloat',
    name: 'Borosilicate',
    designation: 'Borofloat 33',
    model: 'cauchy',
    cauchy: { A: 1.458, B: 0.00354 },
    validRangeNm: [350, 2000],
    nd: 1.4714,
    abbeNumber: 65.4,
    tintHex: '#eaf2ef',
    notes: 'Thermal-shock-resistant borosilicate glass (simplified two-term Cauchy fit).',
    source: 'SCHOTT Borofloat 33 Technical Properties (Cauchy approximation)',
  },
  diamond: {
    id: 'diamond',
    name: 'Optical Diamond',
    designation: 'C-Ref',
    model: 'sellmeier',
    sellmeier: {
      B1: 0.3306,
      B2: 4.3356,
      B3: 0,
      C1: 0.175 * 0.175,
      C2: 0.106 * 0.106,
      C3: 1,
    },
    validRangeNm: [230, 25000],
    nd: 2.4175,
    abbeNumber: 55.3,
    tintHex: '#f6fbff',
    notes: 'Extreme refractive index yielding strong deviation and tight critical angle (~24.4°).',
    source: 'Peter (1923), Z. Phys. 15, 358',
  },
  sapphire: {
    id: 'sapphire',
    name: 'Sapphire (o-ray)',
    designation: 'Al₂O₃',
    model: 'sellmeier',
    sellmeier: {
      B1: 1.4313493,
      B2: 0.65054713,
      B3: 5.3414021,
      C1: 0.0726631 * 0.0726631,
      C2: 0.1193242 * 0.1193242,
      C3: 18.028251 * 18.028251,
    },
    validRangeNm: [200, 5000],
    nd: 1.7682,
    abbeNumber: 72.2,
    tintHex: '#e6eff8',
    notes: 'Hard crystalline window material with wide UV–MWIR transmission (ordinary ray).',
    source: 'Malitson (1962), J. Opt. Soc. Am. 52, 1377',
  },
  calcite: {
    id: 'calcite',
    name: 'Calcite (Birefringent)',
    designation: 'CaCO₃',
    model: 'sellmeier',
    birefringent: true,
    sellmeier: {
      // Ordinary ray (o-ray)
      B1: 0.73358749,
      B2: 0.96464345,
      B3: 1.82831454,
      C1: 0.02359783,
      C2: 0.01101146,
      C3: 100,
    },
    extraordinarySellmeier: {
      // Extraordinary ray (e-ray)
      B1: 0.73765,
      B2: 0.44367,
      B3: 0.59472,
      C1: 0.011068,
      C2: 0.01493,
      C3: 100,
    },
    validRangeNm: [350, 2200],
    nd: 1.6584,
    abbeNumber: 46.7,
    tintHex: '#f4f0e8',
    notes: 'Strong negative uniaxial birefringence (n_o ≈ 1.658, n_e ≈ 1.486 at 588 nm).',
    source: 'Ghosh (1999), Optics Communications 163, 95 (room temp fit)',
  },
  pmma: {
    id: 'pmma',
    name: 'PMMA Acrylic',
    designation: 'PMMA',
    model: 'cauchy',
    cauchy: { A: 1.481, B: 0.00442 },
    validRangeNm: [400, 1100],
    nd: 1.4917,
    abbeNumber: 57.2,
    tintHex: '#eef5f8',
    notes: 'Lightweight optical polymer common in educational lenses and plastic light guides.',
    source: 'Sultanova, Kasarova & Nikolov (2009), Acta Phys. Pol. A 116',
  },
  water: {
    id: 'water',
    name: 'Distilled Water (20 °C)',
    designation: 'H₂O',
    model: 'sellmeier',
    sellmeier: {
      B1: 0.5684027565,
      B2: 0.1726177391,
      B3: 0.02086189578,
      C1: 0.005101829712,
      C2: 0.01821153936,
      C3: 0.02620722293,
    },
    validRangeNm: [200, 1100],
    nd: 1.333,
    abbeNumber: 55.7,
    tintHex: '#dff2fb',
    notes: 'Liquid reference medium at 20 °C; classic Brewster angle air→water ≈ 53.1°.',
    source: 'Daimon & Masumura (2007), Applied Optics 46, 3811',
  },
  air: {
    id: 'air',
    name: 'Dry Air (STP)',
    designation: 'Air',
    model: 'constant',
    constantN: 1.000277,
    validRangeNm: [250, 2000],
    nd: 1.0003,
    abbeNumber: null,
    tintHex: '#ffffff',
    notes: 'Ambient reference medium (constant approximation for standard laboratory STP).',
    source: 'Edlén standard dry-air reference at 588 nm, 15 °C, 1 atm',
  },
};

export const MATERIAL_LIST: readonly OpticalMaterialEntry[] = Object.values(OPTICAL_MATERIALS);

export function evalSellmeier(lambdaUm: number, c: SellmeierCoefficients): number {
  const l2 = lambdaUm * lambdaUm;
  const denom = (val: number) => (Math.abs(val) < 1e-6 ? (val >= 0 ? 1e-6 : -1e-6) : val);
  const n2 =
    1 +
    (c.B1 * l2) / denom(l2 - c.C1) +
    (c.B2 * l2) / denom(l2 - c.C2) +
    (c.B3 * l2) / denom(l2 - c.C3);
  return Math.sqrt(Math.max(1, n2));
}

/**
 * Evaluates refractive index at wavelengthNm (clamped safely to the material's valid optical band).
 */
export function computeRefractiveIndex(
  wavelengthNm: number,
  materialIdOrEntry: OpticalMaterialId | OpticalMaterialEntry,
  ray: 'ordinary' | 'extraordinary' = 'ordinary'
): number {
  const mat =
    typeof materialIdOrEntry === 'string'
      ? OPTICAL_MATERIALS[materialIdOrEntry]
      : materialIdOrEntry;
  const clampedNm = Math.min(mat.validRangeNm[1], Math.max(mat.validRangeNm[0], wavelengthNm));
  const lUm = clampedNm / 1000;

  if (ray === 'extraordinary' && mat.extraordinarySellmeier) {
    return evalSellmeier(lUm, mat.extraordinarySellmeier);
  }
  if (mat.model === 'sellmeier' && mat.sellmeier) {
    return evalSellmeier(lUm, mat.sellmeier);
  }
  if (mat.model === 'cauchy' && mat.cauchy) {
    const l2 = lUm * lUm;
    return mat.cauchy.A + mat.cauchy.B / l2 + (mat.cauchy.C ? mat.cauchy.C / (l2 * l2) : 0);
  }
  return mat.constantN ?? 1.0;
}

/**
 * Exact Abbe number V_d = (n_d - 1) / (n_F - n_C)
 * where d = 587.56 nm, F = 486.13 nm, C = 656.27 nm.
 */
export function computeAbbeNumber(materialId: OpticalMaterialId): number {
  const nd = computeRefractiveIndex(587.56, materialId);
  const nF = computeRefractiveIndex(486.13, materialId);
  const nC = computeRefractiveIndex(656.27, materialId);
  const denom = nF - nC;
  if (Math.abs(denom) < 1e-6) return Infinity;
  return (nd - 1) / denom;
}

export interface DispersionPoint {
  wavelengthNm: number;
  n: number;
  nExtra?: number;
}

export function computeDispersionCurve(
  materialId: OpticalMaterialId,
  startNm = 400,
  endNm = 700,
  samples = 31
): DispersionPoint[] {
  const mat = OPTICAL_MATERIALS[materialId];
  const count = Math.max(2, samples);
  const pts: DispersionPoint[] = [];
  for (let i = 0; i < count; i++) {
    const wl = startNm + ((endNm - startNm) * i) / (count - 1);
    const point: DispersionPoint = {
      wavelengthNm: wl,
      n: computeRefractiveIndex(wl, mat, 'ordinary'),
    };
    if (mat.birefringent && mat.extraordinarySellmeier) {
      point.nExtra = computeRefractiveIndex(wl, mat, 'extraordinary');
    }
    pts.push(point);
  }
  return pts;
}

export function computeBrewsterAngleDeg(n1: number, n2: number): number {
  return (Math.atan2(n2, Math.max(1e-6, n1)) * 180) / Math.PI;
}

export function computeCriticalAngleDeg(n1: number, n2: number): number | null {
  if (n1 <= n2) return null;
  return (Math.asin(Math.min(1, Math.max(0, n2 / n1))) * 180) / Math.PI;
}
