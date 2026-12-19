import {
  SPECTRAL_BANDS,
  type ExperimentId,
  type LabConfig,
  type LabMode,
  type LensType,
  type OpticalGlassId,
} from '../optics/types';
import type {
  DepartmentId,
  ImagingStationId,
  PhotonicsStationId,
} from '../labs/registry';
import type { OpticalMaterialId } from '../optics/core/materials';
import type {
  DiffractionApparatus,
  DiffractionModel,
  WaveOpticsParams,
} from '../optics/wave/diffraction';
import type { PolarizationLabParams, WavePlateMode } from '../optics/polarization/jones';
import type {
  FiberParams,
  MachZehnderParams,
  MichelsonParams,
  ResonatorParams,
} from '../optics/photonics/photonics';
import type {
  MicroscopeParams,
  REFERENCE_SPECTRA,
  TelescopeParams,
} from '../optics/imaging/imaging';

export interface ShareParams {
  // v1 Geometric Optics params (preserved for full backward compatibility)
  mode?: LabMode;
  experiment?: ExperimentId;
  glassId?: OpticalGlassId;
  prismYawDeg?: number;
  lensX?: number;
  lensType?: LensType;
  lensFocalLength?: number;
  screenBX?: number;
  mirrorAYawDeg?: number;
  mirrorBYawDeg?: number;
  concaveMirrorYawDeg?: number;
  enabledWavelengths?: number[];

  // v2 Grand Optical Laboratory params
  department?: DepartmentId;
  photonicsStation?: PhotonicsStationId;
  imagingStation?: ImagingStationId;
  materialId?: OpticalMaterialId;
  compareMaterialId?: OpticalMaterialId;
  grandExperimentId?: string;

  // Wave optics
  waveApparatus?: DiffractionApparatus;
  waveModel?: DiffractionModel;
  waveWl?: number;
  waveSlitA?: number;
  waveSlitD?: number;
  waveN?: number;
  waveL?: number;
  waveCoh?: number;

  // Polarization
  polP?: number;
  polWP?: WavePlateMode;
  polWPA?: number;
  polA?: number;
  polInc?: number;

  // Photonics
  fibNaCore?: number;
  fibNaClad?: number;
  fibAng?: number;
  fibBend?: number;
  michX?: number;
  michCoh?: number;
  machD?: number;
  resL?: number;
  resR1?: number;
  resR2?: number;

  // Imaging
  telFo?: number;
  telFe?: number;
  telD?: number;
  micFo?: number;
  micNA?: number;
  specSrc?: keyof typeof REFERENCE_SPECTRA;
}

export interface FullShareState {
  department: DepartmentId;
  photonicsStation: PhotonicsStationId;
  imagingStation: ImagingStationId;
  materialId: OpticalMaterialId;
  compareMaterialId: OpticalMaterialId;
  activeGrandExpId: string | null;
  geometric: LabConfig;
  wave: WaveOpticsParams;
  polarization: PolarizationLabParams;
  fiber: FiberParams;
  michelson: MichelsonParams;
  machZehnder: MachZehnderParams;
  resonator: ResonatorParams;
  telescope: TelescopeParams;
  microscope: MicroscopeParams;
  spectrometerSource: keyof typeof REFERENCE_SPECTRA;
}

const VALID_MODES = new Set<LabMode>(['explore', 'experiments', 'free']);
const VALID_EXPERIMENTS = new Set<ExperimentId>(['A', 'B', 'C']);
const VALID_GLASS = new Set<OpticalGlassId>(['crown', 'flint', 'fusedSilica', 'diamond']);
const VALID_LENS_TYPES = new Set<LensType>(['converging', 'diverging']);
const VALID_WAVELENGTHS = new Set<number>(SPECTRAL_BANDS.map((b) => b.wavelengthNm));

const VALID_DEPTS = new Set<DepartmentId>([
  'geometric',
  'wave',
  'polarization',
  'photonics',
  'imaging',
]);
const VALID_PHOTONICS = new Set<PhotonicsStationId>([
  'michelson',
  'machZehnder',
  'fiber',
  'resonator',
]);
const VALID_IMAGING = new Set<ImagingStationId>([
  'telescope',
  'microscope',
  'spectrometer',
]);
const VALID_MATERIALS = new Set<OpticalMaterialId>([
  'nbk7',
  'nsf11',
  'fusedSilica',
  'borofloat',
  'diamond',
  'sapphire',
  'calcite',
  'pmma',
  'water',
  'air',
]);
const VALID_WAVE_APP = new Set<DiffractionApparatus>([
  'singleSlit',
  'doubleSlit',
  'grating',
]);
const VALID_WAVE_MODEL = new Set<DiffractionModel>(['fraunhofer', 'fresnelApprox']);
const VALID_WP = new Set<WavePlateMode>(['none', 'qwp', 'hwp', 'calcite']);
const VALID_SPEC = new Set<keyof typeof REFERENCE_SPECTRA>([
  'hydrogen',
  'sodium',
  'mercury',
  'mystery',
]);

function parseClampedFloat(raw: string | null, min: number, max: number): number | undefined {
  if (raw === null || raw.trim() === '') return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n)) return undefined;
  return Math.max(min, Math.min(max, n));
}

function round(n: number, decimals = 2): string {
  return Number(n.toFixed(decimals)).toString();
}

/**
 * Parses and strictly validates shareable URL query parameters into a safe partial config.
 * Invalid, non-finite, or unknown values are ignored; numeric values are clamped to physical bounds.
 */
export function parseShareParams(search: string): ShareParams {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const out: ShareParams = {};

  const deptRaw = params.get('dept') as DepartmentId | null;
  if (deptRaw && VALID_DEPTS.has(deptRaw)) out.department = deptRaw;

  const psRaw = params.get('ps') as PhotonicsStationId | null;
  if (psRaw && VALID_PHOTONICS.has(psRaw)) out.photonicsStation = psRaw;

  const isRaw = params.get('is') as ImagingStationId | null;
  if (isRaw && VALID_IMAGING.has(isRaw)) out.imagingStation = isRaw;

  const matRaw = params.get('mat') as OpticalMaterialId | null;
  if (matRaw && VALID_MATERIALS.has(matRaw)) out.materialId = matRaw;

  const cmatRaw = params.get('cmat') as OpticalMaterialId | null;
  if (cmatRaw && VALID_MATERIALS.has(cmatRaw)) out.compareMaterialId = cmatRaw;

  const gexpRaw = params.get('gexp');
  if (gexpRaw && /^exp-\d{2}-[a-z0-9-]+$/i.test(gexpRaw)) {
    out.grandExperimentId = gexpRaw.toLowerCase();
  }

  // Geometric v1
  const modeRaw = params.get('mode') as LabMode | null;
  if (modeRaw && VALID_MODES.has(modeRaw)) out.mode = modeRaw;

  const expRaw = params.get('exp')?.toUpperCase() as ExperimentId | undefined;
  if (expRaw && VALID_EXPERIMENTS.has(expRaw)) out.experiment = expRaw;

  const glassRaw = params.get('glass') as OpticalGlassId | null;
  if (glassRaw && VALID_GLASS.has(glassRaw)) out.glassId = glassRaw;

  const yaw = parseClampedFloat(params.get('yaw'), -35, 40);
  if (yaw !== undefined) out.prismYawDeg = yaw;

  const lensX = parseClampedFloat(params.get('lensX'), -1.6, 1.4);
  if (lensX !== undefined) out.lensX = lensX;

  const lensTypeRaw = params.get('lensType') as LensType | null;
  if (lensTypeRaw && VALID_LENS_TYPES.has(lensTypeRaw)) out.lensType = lensTypeRaw;

  const f = parseClampedFloat(params.get('f'), 0.7, 2.0);
  if (f !== undefined) out.lensFocalLength = f;

  const screenBX = parseClampedFloat(params.get('screenBX'), 0.2, 3.55);
  if (screenBX !== undefined) out.screenBX = screenBX;

  const mA = parseClampedFloat(params.get('mA'), -180, 0);
  if (mA !== undefined) out.mirrorAYawDeg = mA;

  const mB = parseClampedFloat(params.get('mB'), -45, 120);
  if (mB !== undefined) out.mirrorBYawDeg = mB;

  const cm = parseClampedFloat(params.get('cm'), -180, -60);
  if (cm !== undefined) out.concaveMirrorYawDeg = cm;

  const wlRaw = params.get('wl');
  if (wlRaw !== null) {
    const parsed = Array.from(
      new Set(
        wlRaw
          .split(',')
          .map((token) => Number(token.trim()))
          .filter((nm) => Number.isFinite(nm) && VALID_WAVELENGTHS.has(nm))
      )
    ).sort((a, b) => b - a);
    if (wlRaw.trim() === '' || parsed.length > 0) {
      out.enabledWavelengths = parsed;
    }
  }

  // Wave optics
  const wApp = params.get('wApp') as DiffractionApparatus | null;
  if (wApp && VALID_WAVE_APP.has(wApp)) out.waveApparatus = wApp;
  const wMod = params.get('wMod') as DiffractionModel | null;
  if (wMod && VALID_WAVE_MODEL.has(wMod)) out.waveModel = wMod;
  const wWl = parseClampedFloat(params.get('wWl'), 380, 750);
  if (wWl !== undefined) out.waveWl = wWl;
  const wA = parseClampedFloat(params.get('wA'), 10, 200);
  if (wA !== undefined) out.waveSlitA = wA;
  const wD = parseClampedFloat(params.get('wD'), 40, 500);
  if (wD !== undefined) out.waveSlitD = wD;
  const wN = parseClampedFloat(params.get('wN'), 2, 24);
  if (wN !== undefined) out.waveN = Math.round(wN);
  const wL = parseClampedFloat(params.get('wL'), 0.4, 3.0);
  if (wL !== undefined) out.waveL = wL;
  const wCoh = parseClampedFloat(params.get('wCoh'), 0, 1);
  if (wCoh !== undefined) out.waveCoh = wCoh;

  // Polarization
  const polP = parseClampedFloat(params.get('polP'), 0, 180);
  if (polP !== undefined) out.polP = polP;
  const polWP = params.get('polWP') as WavePlateMode | null;
  if (polWP && VALID_WP.has(polWP)) out.polWP = polWP;
  const polWPA = parseClampedFloat(params.get('polWPA'), 0, 180);
  if (polWPA !== undefined) out.polWPA = polWPA;
  const polA = parseClampedFloat(params.get('polA'), 0, 180);
  if (polA !== undefined) out.polA = polA;
  const polInc = parseClampedFloat(params.get('polInc'), 0, 88);
  if (polInc !== undefined) out.polInc = polInc;

  // Photonics
  const fibC = parseClampedFloat(params.get('fibC'), 1.4, 1.65);
  if (fibC !== undefined) out.fibNaCore = fibC;
  const fibCl = parseClampedFloat(params.get('fibCl'), 1.3, 1.6);
  if (fibCl !== undefined) out.fibNaClad = fibCl;
  const fibAng = parseClampedFloat(params.get('fibAng'), 0, 45);
  if (fibAng !== undefined) out.fibAng = fibAng;
  const fibBend = parseClampedFloat(params.get('fibBend'), 6, 80);
  if (fibBend !== undefined) out.fibBend = fibBend;

  const michX = parseClampedFloat(params.get('michX'), -4, 4);
  if (michX !== undefined) out.michX = michX;
  const michCoh = parseClampedFloat(params.get('michCoh'), 2, 40);
  if (michCoh !== undefined) out.michCoh = michCoh;
  const machD = parseClampedFloat(params.get('machD'), -2, 2);
  if (machD !== undefined) out.machD = machD;
  const resL = parseClampedFloat(params.get('resL'), 0.15, 1.2);
  if (resL !== undefined) out.resL = resL;
  const resR1 = parseClampedFloat(params.get('resR1'), 0.15, 2.5);
  if (resR1 !== undefined) out.resR1 = resR1;
  const resR2 = parseClampedFloat(params.get('resR2'), 0.15, 2.5);
  if (resR2 !== undefined) out.resR2 = resR2;

  // Imaging
  const telFo = parseClampedFloat(params.get('telFo'), 0.4, 2.0);
  if (telFo !== undefined) out.telFo = telFo;
  const telFe = parseClampedFloat(params.get('telFe'), 0.015, 0.08);
  if (telFe !== undefined) out.telFe = telFe;
  const telD = parseClampedFloat(params.get('telD'), 20, 200);
  if (telD !== undefined) out.telD = telD;
  const micFo = parseClampedFloat(params.get('micFo'), 2, 40);
  if (micFo !== undefined) out.micFo = micFo;
  const micNA = parseClampedFloat(params.get('micNA'), 0.1, 1.3);
  if (micNA !== undefined) out.micNA = micNA;
  const specSrc = params.get('specSrc') as keyof typeof REFERENCE_SPECTRA | null;
  if (specSrc && VALID_SPEC.has(specSrc)) out.specSrc = specSrc;

  return out;
}

/**
 * Serializes the active geometric optics config (backward-compatible v1 helper).
 */
export function serializeShareParams(config: LabConfig): string {
  const params = new URLSearchParams();
  params.set('mode', config.mode);

  if (config.mode === 'experiments') {
    params.set('exp', config.activeExperiment);
    if (config.activeExperiment === 'A') {
      params.set('glass', config.glassId);
      params.set('yaw', round(config.prismYawDeg, 1));
    } else if (config.activeExperiment === 'B') {
      params.set('lensX', round(config.lensPos.x, 2));
      params.set('f', round(config.lensFocalLength, 2));
      params.set('screenBX', round(config.screenBPos.x, 2));
    } else {
      params.set('mA', round(config.mirrorAYawDeg, 1));
      params.set('mB', round(config.mirrorBYawDeg, 1));
    }
  } else {
    params.set('glass', config.glassId);
    params.set('yaw', round(config.prismYawDeg, 1));
    if (config.mode === 'free') {
      params.set('lensX', round(config.lensPos.x, 2));
      params.set('lensType', config.lensType);
      params.set('f', round(config.lensFocalLength, 2));
      params.set('mA', round(config.mirrorAYawDeg, 1));
      params.set('mB', round(config.mirrorBYawDeg, 1));
      params.set('cm', round(config.concaveMirrorYawDeg, 1));
    }
    if (config.enabledWavelengths.length < SPECTRAL_BANDS.length) {
      params.set('wl', config.enabledWavelengths.join(','));
    }
  }

  return `?${params.toString()}`;
}

/**
 * Serializes the full Grand Optical Laboratory state into a compact, department-scoped query string.
 */
export function serializeFullShareParams(state: FullShareState): string {
  if (state.department === 'geometric' && !state.activeGrandExpId) {
    return serializeShareParams(state.geometric);
  }
  const params = new URLSearchParams();
  params.set('dept', state.department);
  if (state.activeGrandExpId) {
    params.set('gexp', state.activeGrandExpId);
  }
  params.set('mat', state.materialId);

  if (state.department === 'geometric') {
    const geo = new URLSearchParams(serializeShareParams(state.geometric).slice(1));
    geo.forEach((v, k) => params.set(k, v));
  } else if (state.department === 'wave') {
    params.set('wApp', state.wave.apparatus);
    params.set('wMod', state.wave.model);
    params.set('wWl', round(state.wave.wavelengthNm, 0));
    params.set('wA', round(state.wave.slitWidthUm, 0));
    params.set('wD', round(state.wave.slitSeparationUm, 0));
    params.set('wN', String(state.wave.slitCount));
    params.set('wL', round(state.wave.screenDistanceM, 2));
    params.set('wCoh', round(state.wave.coherence, 2));
  } else if (state.department === 'polarization') {
    params.set('polP', round(state.polarization.polarizerAngleDeg, 0));
    params.set('polWP', state.polarization.wavePlate);
    params.set('polWPA', round(state.polarization.wavePlateAngleDeg, 0));
    params.set('polA', round(state.polarization.analyzerAngleDeg, 0));
    params.set('polInc', round(state.polarization.incidenceDeg, 1));
  } else if (state.department === 'photonics') {
    params.set('ps', state.photonicsStation);
    if (state.photonicsStation === 'fiber') {
      params.set('fibC', round(state.fiber.nCore, 3));
      params.set('fibCl', round(state.fiber.nCladding, 3));
      params.set('fibAng', round(state.fiber.launchAngleDeg, 1));
      params.set('fibBend', round(state.fiber.bendRadiusMm, 0));
    } else if (state.photonicsStation === 'michelson') {
      params.set('michX', round(state.michelson.mirrorDisplacementUm, 2));
      params.set('michCoh', round(state.michelson.coherenceLengthUm, 1));
    } else if (state.photonicsStation === 'machZehnder') {
      params.set('machD', round(state.machZehnder.armDeltaUm, 3));
    } else {
      params.set('resL', round(state.resonator.lengthM, 2));
      params.set('resR1', round(state.resonator.r1M, 2));
      params.set('resR2', round(state.resonator.r2M, 2));
    }
  } else if (state.department === 'imaging') {
    params.set('is', state.imagingStation);
    if (state.imagingStation === 'telescope') {
      params.set('telFo', round(state.telescope.objectiveFocalM, 2));
      params.set('telFe', round(state.telescope.eyepieceFocalM, 3));
      params.set('telD', round(state.telescope.objectiveDiameterMm, 0));
    } else if (state.imagingStation === 'microscope') {
      params.set('micFo', round(state.microscope.objectiveFocalMm, 1));
      params.set('micNA', round(state.microscope.numericalAperture, 2));
    } else {
      params.set('specSrc', state.spectrometerSource);
    }
  }

  return `?${params.toString()}`;
}

export function hasShareParams(params: ShareParams): boolean {
  return Object.keys(params).length > 0;
}
