export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type OpticalGlassId = 'crown' | 'flint' | 'fusedSilica' | 'diamond';

export interface OpticalGlassPreset {
  id: OpticalGlassId;
  name: string;
  code: string;
  /** Cauchy coefficient A (dimensionless) */
  A: number;
  /** Cauchy coefficient B (um^2) */
  B: number;
  /** Approximate Abbe number V_d */
  abbeNumber: number;
  /** Tint hex for glass visual subtle attenuation */
  tintHex: string;
  description: string;
}

export const OPTICAL_GLASS_PRESETS: Record<OpticalGlassId, OpticalGlassPreset> = {
  crown: {
    id: 'crown',
    name: 'Crown Glass',
    code: 'N-BK7',
    A: 1.5046,
    B: 0.0042,
    abbeNumber: 64.2,
    tintHex: '#e4f0f5',
    description: 'Low-dispersion borosilicate optical crown standard for laboratory prisms.',
  },
  flint: {
    id: 'flint',
    name: 'Dense Flint',
    code: 'N-SF11',
    A: 1.728,
    B: 0.01342,
    abbeNumber: 25.8,
    tintHex: '#f5eedc',
    description: 'High-index lead-free flint producing dramatic wide spectral separation.',
  },
  fusedSilica: {
    id: 'fusedSilica',
    name: 'Fused Silica',
    code: 'SiO₂',
    A: 1.4492,
    B: 0.00354,
    abbeNumber: 67.8,
    tintHex: '#edf5ff',
    description: 'Ultra-pure synthetic quartz with minimal dispersion and high UV transmission.',
  },
  diamond: {
    id: 'diamond',
    name: 'Optical Diamond',
    code: 'C-Ref',
    A: 2.382,
    B: 0.0129,
    abbeNumber: 55.3,
    tintHex: '#f6fbff',
    description: 'Extreme refractive index demonstrating steep deviation and total internal reflection.',
  },
};

export interface SpectralBand {
  id: string;
  name: string;
  wavelengthNm: number;
  color: string;
}

export const SPECTRAL_BANDS: readonly SpectralBand[] = [
  { id: 'red', name: 'Red', wavelengthNm: 680, color: '#ff3434' },
  { id: 'orange', name: 'Orange', wavelengthNm: 615, color: '#ff7d1a' },
  { id: 'yellow', name: 'Yellow', wavelengthNm: 580, color: '#ffd93b' },
  { id: 'green', name: 'Green', wavelengthNm: 530, color: '#38f56a' },
  { id: 'cyan', name: 'Cyan', wavelengthNm: 490, color: '#1ee0ff' },
  { id: 'blue', name: 'Blue', wavelengthNm: 450, color: '#3d7bff' },
  { id: 'violet', name: 'Violet', wavelengthNm: 410, color: '#a24dff' },
] as const;

export type LabMode = 'explore' | 'experiments' | 'free';
export type ExperimentId = 'A' | 'B' | 'C';

export type OpticalComponentId =
  | 'source'
  | 'prism'
  | 'lens'
  | 'mirrorA'
  | 'mirrorB'
  | 'concaveMirror'
  | 'screenA'
  | 'screenB'
  | 'screenC';

export type LensType = 'converging' | 'diverging';

export interface RaySegment {
  start: Vec3;
  end: Vec3;
  wavelengthNm: number;
  color: string;
  intensity: number;
  kind: 'white' | 'spectral' | 'internal' | 'reflected';
  hitId?: string;
  isTir?: boolean;
}

export interface ScreenHit {
  screenId: 'screenA' | 'screenB' | 'screenC';
  wavelengthNm: number;
  color: string;
  point: Vec3;
  /** Horizontal offset on screen face in meters (-width/2 .. +width/2) */
  localU: number;
  /** Vertical offset on screen face in meters */
  localV: number;
  intensity: number;
}

export interface ApertureStatus {
  id: 'aperture1' | 'aperture2';
  position: Vec3;
  normal: Vec3;
  radius: number;
  passed: boolean;
}

export interface ThinLensResult {
  objectDistance: number;
  imageDistance: number;
  focalLength: number;
  magnification: number;
  isReal: boolean;
  isVirtual: boolean;
  isAtInfinity: boolean;
  screenDistance: number;
  idealImageX: number;
  blurRadius: number;
  focusError: number;
}

export interface PrismMetrics {
  apexAngleDeg: number;
  incidenceDeg: number;
  minDeviationDeg: number;
  redDeviationDeg: number;
  violetDeviationDeg: number;
  angularSpreadDeg: number;
  redIndex: number;
  yellowIndex: number;
  violetIndex: number;
  totalInternalReflection: boolean;
}

export interface ExperimentProgress {
  completed: boolean;
  score: number; // 0..1
  summary: string;
  checks: { label: string; done: boolean }[];
}

export interface LabConfig {
  mode: LabMode;
  activeExperiment: ExperimentId;
  glassId: OpticalGlassId;
  sourcePos: Vec3;
  sourceYawDeg: number;
  sourceAperture: number; // 0.04..0.28 meters
  sourceIntensity: number; // 0.25..1.5
  prismPos: Vec3;
  prismYawDeg: number;
  prismApexDeg: number;
  prismRadius: number;
  lensPos: Vec3;
  lensType: LensType;
  lensFocalLength: number; // positive magnitude in meters (0.6..2.2)
  lensRadius: number;
  mirrorAPos: Vec3;
  mirrorAYawDeg: number;
  mirrorBPos: Vec3;
  mirrorBYawDeg: number;
  concaveMirrorPos: Vec3;
  concaveMirrorYawDeg: number;
  concaveMirrorRadius: number; // radius of curvature
  screenAPos: Vec3;
  screenAYawDeg: number;
  screenBPos: Vec3;
  screenBYawDeg: number;
  screenCPos: Vec3;
  screenCYawDeg: number;
  enabledWavelengths: number[];
}

export interface SimulationResult {
  segments: RaySegment[];
  screenHits: ScreenHit[];
  apertures: ApertureStatus[];
  prismMetrics: PrismMetrics;
  thinLens: ThinLensResult;
  experimentA: ExperimentProgress;
  experimentB: ExperimentProgress;
  experimentC: ExperimentProgress;
  tirOccurred: boolean;
  totalRayCount: number;
}
