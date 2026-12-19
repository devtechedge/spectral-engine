import {
  SPECTRAL_BANDS,
  type ExperimentId,
  type LabConfig,
  type LabMode,
  type LensType,
  type OpticalGlassId,
} from '../optics/types';

export interface ShareParams {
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
}

const VALID_MODES = new Set<LabMode>(['explore', 'experiments', 'free']);
const VALID_EXPERIMENTS = new Set<ExperimentId>(['A', 'B', 'C']);
const VALID_GLASS = new Set<OpticalGlassId>(['crown', 'flint', 'fusedSilica', 'diamond']);
const VALID_LENS_TYPES = new Set<LensType>(['converging', 'diverging']);
const VALID_WAVELENGTHS = new Set<number>(SPECTRAL_BANDS.map((b) => b.wavelengthNm));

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

  const modeRaw = params.get('mode') as LabMode | null;
  if (modeRaw && VALID_MODES.has(modeRaw)) {
    out.mode = modeRaw;
  }

  const expRaw = params.get('exp')?.toUpperCase() as ExperimentId | undefined;
  if (expRaw && VALID_EXPERIMENTS.has(expRaw)) {
    out.experiment = expRaw;
  }

  const glassRaw = params.get('glass') as OpticalGlassId | null;
  if (glassRaw && VALID_GLASS.has(glassRaw)) {
    out.glassId = glassRaw;
  }

  const yaw = parseClampedFloat(params.get('yaw'), -35, 40);
  if (yaw !== undefined) out.prismYawDeg = yaw;

  const lensX = parseClampedFloat(params.get('lensX'), -1.6, 1.4);
  if (lensX !== undefined) out.lensX = lensX;

  const lensTypeRaw = params.get('lensType') as LensType | null;
  if (lensTypeRaw && VALID_LENS_TYPES.has(lensTypeRaw)) {
    out.lensType = lensTypeRaw;
  }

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

  return out;
}

/**
 * Serializes the active optical bench configuration into a compact, readable query string.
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

export function hasShareParams(params: ShareParams): boolean {
  return Object.keys(params).length > 0;
}
