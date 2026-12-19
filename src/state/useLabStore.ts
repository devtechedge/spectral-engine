'use client';

import { create } from 'zustand';
import {
  SPECTRAL_BANDS,
  type ExperimentId,
  type LabConfig,
  type LabMode,
  type LensType,
  type OpticalComponentId,
  type OpticalGlassId,
  type SimulationResult,
} from '../optics/types';
import { createPresetConfig, traceOpticalSystem } from '../optics/tracer';
import type { CameraPresetId } from '../cameras/presets';
import type { ShareParams } from '../utils/shareState';

interface LabStore {
  config: LabConfig;
  simulation: SimulationResult;
  selectedId: OpticalComponentId;
  activeCamera: CameraPresetId;
  cameraRequestNonce: number;
  showRays: boolean;
  showLabels: boolean;
  dockOpen: boolean;
  soundEnabled: boolean;
  sceneReady: boolean;

  setMode: (mode: LabMode) => void;
  setExperiment: (exp: ExperimentId) => void;
  setSelectedId: (id: OpticalComponentId) => void;
  setCameraPreset: (preset: CameraPresetId) => void;
  setGlassId: (glassId: OpticalGlassId) => void;
  setPrismYawDeg: (deg: number) => void;
  setSourceAperture: (meters: number) => void;
  setSourceIntensity: (value: number) => void;
  setLensX: (x: number) => void;
  setLensType: (type: LensType) => void;
  setLensFocalLength: (f: number) => void;
  setScreenBX: (x: number) => void;
  setMirrorAYawDeg: (deg: number) => void;
  setMirrorBYawDeg: (deg: number) => void;
  setConcaveMirrorYawDeg: (deg: number) => void;
  toggleWavelength: (wavelengthNm: number) => void;
  setAllWavelengths: (enabled: boolean) => void;
  toggleRays: () => void;
  toggleLabels: () => void;
  toggleDock: () => void;
  setDockOpen: (open: boolean) => void;
  toggleSound: () => void;
  setSceneReady: (ready: boolean) => void;
  applyShareParams: (params: ShareParams) => void;
  resetCurrent: () => void;
}

const initialConfig = createPresetConfig('explore', 'A');
const initialSim = traceOpticalSystem(initialConfig);

function recompute(config: LabConfig) {
  return { config, simulation: traceOpticalSystem(config) };
}

export const useLabStore = create<LabStore>((set, get) => ({
  config: initialConfig,
  simulation: initialSim,
  selectedId: 'prism',
  activeCamera: 'overview',
  cameraRequestNonce: 0,
  showRays: true,
  showLabels: false,
  dockOpen: true,
  soundEnabled: false,
  sceneReady: false,

  setMode: (mode) => {
    const exp = get().config.activeExperiment;
    const cfg = createPresetConfig(mode, exp);
    const defaultSel: OpticalComponentId =
      mode === 'experiments'
        ? exp === 'B'
          ? 'lens'
          : exp === 'C'
          ? 'mirrorA'
          : 'prism'
        : 'prism';
    const nextCam: CameraPresetId =
      mode === 'experiments' && exp === 'B'
        ? 'workbench'
        : mode === 'experiments' && exp === 'C'
        ? 'rayPath'
        : 'overview';
    set((s) => ({
      ...recompute(cfg),
      selectedId: defaultSel,
      activeCamera: nextCam,
      cameraRequestNonce: s.cameraRequestNonce + 1,
    }));
  },

  setExperiment: (exp) => {
    const cfg = createPresetConfig('experiments', exp);
    const defaultSel: OpticalComponentId =
      exp === 'A' ? 'prism' : exp === 'B' ? 'lens' : 'mirrorA';
    const nextCam: CameraPresetId =
      exp === 'A' ? 'overview' : exp === 'B' ? 'workbench' : 'rayPath';
    set((s) => ({
      ...recompute(cfg),
      selectedId: defaultSel,
      activeCamera: nextCam,
      cameraRequestNonce: s.cameraRequestNonce + 1,
    }));
  },

  setSelectedId: (selectedId) => set({ selectedId }),

  setCameraPreset: (activeCamera) =>
    set((s) => ({ activeCamera, cameraRequestNonce: s.cameraRequestNonce + 1 })),

  setGlassId: (glassId) =>
    set((s) => recompute({ ...s.config, glassId })),

  setPrismYawDeg: (prismYawDeg) =>
    set((s) => recompute({ ...s.config, prismYawDeg })),

  setSourceAperture: (sourceAperture) =>
    set((s) => recompute({ ...s.config, sourceAperture })),

  setSourceIntensity: (sourceIntensity) =>
    set((s) => recompute({ ...s.config, sourceIntensity })),

  setLensX: (x) =>
    set((s) =>
      recompute({
        ...s.config,
        lensPos: { ...s.config.lensPos, x: Math.max(-1.6, Math.min(1.4, x)) },
      })
    ),

  setLensType: (lensType) =>
    set((s) => recompute({ ...s.config, lensType })),

  setLensFocalLength: (lensFocalLength) =>
    set((s) => recompute({ ...s.config, lensFocalLength })),

  setScreenBX: (x) =>
    set((s) =>
      recompute({
        ...s.config,
        screenBPos: { ...s.config.screenBPos, x: Math.max(0.2, Math.min(3.55, x)) },
      })
    ),

  setMirrorAYawDeg: (mirrorAYawDeg) =>
    set((s) => recompute({ ...s.config, mirrorAYawDeg })),

  setMirrorBYawDeg: (mirrorBYawDeg) =>
    set((s) => recompute({ ...s.config, mirrorBYawDeg })),

  setConcaveMirrorYawDeg: (concaveMirrorYawDeg) =>
    set((s) => recompute({ ...s.config, concaveMirrorYawDeg })),

  toggleWavelength: (wavelengthNm) =>
    set((s) => {
      const exists = s.config.enabledWavelengths.includes(wavelengthNm);
      const next = exists
        ? s.config.enabledWavelengths.filter((w) => w !== wavelengthNm)
        : [...s.config.enabledWavelengths, wavelengthNm].sort((a, b) => b - a);
      return recompute({ ...s.config, enabledWavelengths: next });
    }),

  setAllWavelengths: (enabled) =>
    set((s) =>
      recompute({
        ...s.config,
        enabledWavelengths: enabled
          ? SPECTRAL_BANDS.map((b) => b.wavelengthNm)
          : [],
      })
    ),

  toggleRays: () => set((s) => ({ showRays: !s.showRays })),
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
  toggleDock: () => set((s) => ({ dockOpen: !s.dockOpen })),
  setDockOpen: (dockOpen) => set({ dockOpen }),
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  setSceneReady: (sceneReady) => set({ sceneReady }),

  applyShareParams: (params) => {
    const mode = params.mode ?? get().config.mode;
    const exp = params.experiment ?? get().config.activeExperiment;
    const base = createPresetConfig(mode, exp);
    const nextCfg: LabConfig = {
      ...base,
      glassId: params.glassId ?? base.glassId,
      prismYawDeg: params.prismYawDeg ?? base.prismYawDeg,
      lensPos: {
        ...base.lensPos,
        x: params.lensX ?? base.lensPos.x,
      },
      lensType: params.lensType ?? base.lensType,
      lensFocalLength: params.lensFocalLength ?? base.lensFocalLength,
      screenBPos: {
        ...base.screenBPos,
        x: params.screenBX ?? base.screenBPos.x,
      },
      mirrorAYawDeg: params.mirrorAYawDeg ?? base.mirrorAYawDeg,
      mirrorBYawDeg: params.mirrorBYawDeg ?? base.mirrorBYawDeg,
      concaveMirrorYawDeg: params.concaveMirrorYawDeg ?? base.concaveMirrorYawDeg,
      enabledWavelengths: params.enabledWavelengths ?? base.enabledWavelengths,
    };
    const defaultSel: OpticalComponentId =
      mode === 'experiments'
        ? exp === 'B'
          ? 'lens'
          : exp === 'C'
          ? 'mirrorA'
          : 'prism'
        : 'prism';
    const nextCam: CameraPresetId =
      mode === 'experiments' && exp === 'B'
        ? 'workbench'
        : mode === 'experiments' && exp === 'C'
        ? 'rayPath'
        : 'overview';
    set((s) => ({
      ...recompute(nextCfg),
      selectedId: defaultSel,
      activeCamera: nextCam,
      cameraRequestNonce: s.cameraRequestNonce + 1,
    }));
  },

  resetCurrent: () => {
    const { mode, activeExperiment } = get().config;
    const cfg = createPresetConfig(mode, activeExperiment);
    set((s) => ({
      ...recompute(cfg),
      activeCamera:
        mode === 'experiments' && activeExperiment === 'B'
          ? 'workbench'
          : mode === 'experiments' && activeExperiment === 'C'
          ? 'rayPath'
          : 'overview',
      cameraRequestNonce: s.cameraRequestNonce + 1,
    }));
  },
}));
