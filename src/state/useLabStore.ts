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
import {
  traceOpticalGraph,
  type OpticalComponentNode,
  type OpticalGraphResult,
} from '../optics/core/components';
import type { OpticalMaterialId } from '../optics/core/materials';
import {
  computeWaveOptics,
  type WaveOpticsParams,
  type WaveOpticsResult,
} from '../optics/wave/diffraction';
import {
  computePolarizationLab,
  type PolarizationLabParams,
  type PolarizationLabResult,
} from '../optics/polarization/jones';
import {
  computeLaserResonator,
  computeMachZehnder,
  computeMichelson,
  computeOpticalFiber,
  type FiberParams,
  type FiberResult,
  type MachZehnderParams,
  type MachZehnderResult,
  type MichelsonParams,
  type MichelsonResult,
  type ResonatorParams,
  type ResonatorResult,
} from '../optics/photonics/photonics';
import {
  computeMicroscope,
  computeSpectrometer,
  computeTelescope,
  type MicroscopeParams,
  type MicroscopeResult,
  type REFERENCE_SPECTRA,
  type SpectrometerChannel,
  type SpectralLine,
  type TelescopeParams,
  type TelescopeResult,
} from '../optics/imaging/imaging';
import type { CameraPresetId } from '../cameras/presets';
import type {
  DepartmentId,
  ImagingStationId,
  PhotonicsStationId,
  QualityProfile,
} from '../labs/registry';
import {
  GRAND_EXPERIMENTS,
  type GrandLabSnapshot,
} from '../experiments/catalog';
import {
  WORKSPACE_SCHEMA_VERSION,
  loadPersistedBundle,
  savePersistedBundle,
  type LabNotebookEntry,
  type PersistedLabBundle,
  type SavedWorkspaceRecord,
  type SavedWorkspaceState,
} from '../utils/workspaces';
import type { ShareParams } from '../utils/shareState';

export type SpectrometerResult = {
  channels: SpectrometerChannel[];
  peaks: SpectralLine[];
  calibrationRmseNm: number;
};

// Default demo multi-element branching graph (beam splitter + glass block + mirror + 2 detectors)
export const DEFAULT_GRAPH_NODES: OpticalComponentNode[] = [
  {
    id: 'bs-1',
    label: '50/50 Beam Splitter',
    type: 'beamSplitter',
    position: { x: -0.4, y: 1.85, z: 0 },
    yawDeg: -135,
    width: 0.72,
    height: 0.72,
    splitRatio: 0.5,
    enabled: true,
  },
  {
    id: 'blk-1',
    label: 'Glass Block',
    type: 'glassBlock',
    position: { x: 1.15, y: 1.85, z: 0 },
    yawDeg: 18,
    width: 0.9,
    height: 0.72,
    thickness: 0.42,
    materialId: 'nbk7',
    enabled: true,
  },
  {
    id: 'det-t',
    label: 'Detector T',
    type: 'detector',
    position: { x: 2.6, y: 1.85, z: 0 },
    yawDeg: -90,
    width: 1.1,
    height: 0.9,
    enabled: true,
  },
  {
    id: 'det-r',
    label: 'Detector R',
    type: 'detector',
    position: { x: -0.4, y: 1.85, z: -2.1 },
    yawDeg: 0,
    width: 1.1,
    height: 0.9,
    enabled: true,
  },
];

const DEFAULT_WAVE: WaveOpticsParams = {
  apparatus: 'doubleSlit',
  model: 'fraunhofer',
  wavelengthNm: 532,
  slitWidthUm: 45,
  slitSeparationUm: 180,
  slitCount: 2,
  screenDistanceM: 1.2,
  coherence: 0.95,
  screenHalfWidthMm: 24,
  samples: 241,
};

const DEFAULT_POL: PolarizationLabParams = {
  sourceUnpolarized: true,
  polarizerAngleDeg: 0,
  wavePlate: 'qwp',
  wavePlateAngleDeg: 35,
  analyzerAngleDeg: 45,
  incidenceDeg: 42,
  interfaceN1: 1.0,
  interfaceN2: 1.5168,
};

const DEFAULT_FIBER: FiberParams = {
  nCore: 1.485,
  nCladding: 1.458,
  launchMediumN: 1.0,
  launchAngleDeg: 8,
  lengthKm: 0.5,
  attenuationDbPerKm: 1.8,
  bendRadiusMm: 35,
  coreDiameterUm: 50,
};

const DEFAULT_MICHELSON: MichelsonParams = {
  wavelengthNm: 532,
  mirrorDisplacementUm: 0.8,
  coherenceLengthUm: 18,
};

const DEFAULT_MACH: MachZehnderParams = {
  wavelengthNm: 532,
  armDeltaUm: 0.08,
  extraPhaseRad: 0,
};

const DEFAULT_RESONATOR: ResonatorParams = {
  lengthM: 0.45,
  r1M: 0.9,
  r2M: 0.9,
  wavelengthNm: 632.8,
};

const DEFAULT_TELESCOPE: TelescopeParams = {
  objectiveFocalM: 0.95,
  eyepieceFocalM: 0.032,
  objectiveDiameterMm: 90,
  wavelengthNm: 550,
};

const DEFAULT_MICROSCOPE: MicroscopeParams = {
  objectiveFocalMm: 8,
  eyepieceFocalMm: 25,
  tubeLengthMm: 160,
  numericalAperture: 0.65,
  wavelengthNm: 550,
};

function recomputeGeo(config: LabConfig) {
  return { config, simulation: traceOpticalSystem(config) };
}

function mapMaterialToLegacyGlass(matId: OpticalMaterialId): OpticalGlassId | null {
  if (matId === 'nbk7') return 'crown';
  if (matId === 'nsf11') return 'flint';
  if (matId === 'fusedSilica') return 'fusedSilica';
  if (matId === 'diamond') return 'diamond';
  return null;
}

function mapLegacyGlassToMaterial(glassId: OpticalGlassId): OpticalMaterialId {
  if (glassId === 'crown') return 'nbk7';
  if (glassId === 'flint') return 'nsf11';
  if (glassId === 'fusedSilica') return 'fusedSilica';
  return 'diamond';
}

interface LabStore {
  // Core navigation & viewport
  department: DepartmentId;
  photonicsStation: PhotonicsStationId;
  imagingStation: ImagingStationId;
  qualityProfile: QualityProfile;
  departmentRequestNonce: number;

  // v1 Geometric Optics state (fully preserved)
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

  // Material database comparison
  materialId: OpticalMaterialId;
  compareMaterialId: OpticalMaterialId;
  graphResult: OpticalGraphResult;
  showGraphOverlay: boolean;

  // Grand experiment tracking
  activeGrandExpId: string | null;

  // Department B: Wave Optics
  waveParams: WaveOpticsParams;
  waveResult: WaveOpticsResult;

  // Department C: Polarization
  polParams: PolarizationLabParams;
  polResult: PolarizationLabResult;

  // Department D: Photonics
  fiberParams: FiberParams;
  fiberResult: FiberResult;
  michelsonParams: MichelsonParams;
  michelsonResult: MichelsonResult;
  machParams: MachZehnderParams;
  machResult: MachZehnderResult;
  resonatorParams: ResonatorParams;
  resonatorResult: ResonatorResult;

  // Department E: Imaging & Spectroscopy
  telescopeParams: TelescopeParams;
  telescopeResult: TelescopeResult;
  microscopeParams: MicroscopeParams;
  microscopeResult: MicroscopeResult;
  spectrometerSource: keyof typeof REFERENCE_SPECTRA;
  spectrometerResolutionNm: number;
  spectrometerOffsetNm: number;
  spectrometerResult: SpectrometerResult;

  // Local persistence (hydrated strictly client-side)
  workspaces: SavedWorkspaceRecord[];
  notebook: LabNotebookEntry[];
  completedExperimentIds: string[];

  // Department & Quality actions
  setDepartment: (dept: DepartmentId) => void;
  setPhotonicsStation: (station: PhotonicsStationId) => void;
  setImagingStation: (station: ImagingStationId) => void;
  setQualityProfile: (profile: QualityProfile) => void;
  setMaterialId: (matId: OpticalMaterialId) => void;
  setCompareMaterialId: (matId: OpticalMaterialId) => void;
  toggleGraphOverlay: () => void;

  // v1 actions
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

  // New physics patch actions
  updateWaveParams: (patch: Partial<WaveOpticsParams>) => void;
  updatePolParams: (patch: Partial<PolarizationLabParams>) => void;
  updateFiberParams: (patch: Partial<FiberParams>) => void;
  updateMichelsonParams: (patch: Partial<MichelsonParams>) => void;
  updateMachParams: (patch: Partial<MachZehnderParams>) => void;
  updateResonatorParams: (patch: Partial<ResonatorParams>) => void;
  updateTelescopeParams: (patch: Partial<TelescopeParams>) => void;
  updateMicroscopeParams: (patch: Partial<MicroscopeParams>) => void;
  setSpectrometer: (
    source: keyof typeof REFERENCE_SPECTRA,
    resolutionNm?: number,
    offsetNm?: number
  ) => void;

  // Experiments & Snapshot
  selectGrandExperiment: (expId: string) => void;
  clearGrandExperiment: () => void;
  getGrandSnapshot: () => GrandLabSnapshot;
  markExperimentCompleted: (expId: string) => void;

  // Persistence actions
  hydratePersistence: () => void;
  saveWorkspace: (name: string) => SavedWorkspaceRecord;
  loadWorkspace: (id: string) => void;
  duplicateWorkspace: (id: string) => void;
  renameWorkspace: (id: string, name: string) => void;
  deleteWorkspace: (id: string) => void;
  importWorkspace: (record: SavedWorkspaceRecord) => void;
  addNotebookEntry: (notes: string) => void;
  deleteNotebookEntry: (id: string) => void;
}

const initialConfig = createPresetConfig('explore', 'A');
const initialSim = traceOpticalSystem(initialConfig);
const initialGraph = traceOpticalGraph(
  DEFAULT_GRAPH_NODES,
  { x: -3.1, y: 1.85, z: 0 },
  { x: 1, y: 0, z: 0 },
  550,
  1.0
);

function persist(get: () => LabStore) {
  const s = get();
  const bundle: PersistedLabBundle = {
    schemaVersion: WORKSPACE_SCHEMA_VERSION,
    workspaces: s.workspaces,
    notebook: s.notebook,
    completedExperimentIds: s.completedExperimentIds,
  };
  savePersistedBundle(bundle);
}

function captureWorkspaceState(s: LabStore): SavedWorkspaceState {
  return {
    department: s.department,
    photonicsStation: s.photonicsStation,
    imagingStation: s.imagingStation,
    materialId: s.materialId,
    compareMaterialId: s.compareMaterialId,
    geometric: s.config,
    wave: s.waveParams,
    polarization: s.polParams,
    fiber: s.fiberParams,
    michelson: s.michelsonParams,
    machZehnder: s.machParams,
    resonator: s.resonatorParams,
    telescope: s.telescopeParams,
    microscope: s.microscopeParams,
    spectrometerSource: s.spectrometerSource,
  };
}

export const useLabStore = create<LabStore>((set, get) => ({
  department: 'geometric',
  photonicsStation: 'michelson',
  imagingStation: 'telescope',
  qualityProfile: 'balanced',
  departmentRequestNonce: 0,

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

  materialId: 'nsf11',
  compareMaterialId: 'nbk7',
  graphResult: initialGraph,
  showGraphOverlay: false,
  activeGrandExpId: null,

  waveParams: DEFAULT_WAVE,
  waveResult: computeWaveOptics(DEFAULT_WAVE),

  polParams: DEFAULT_POL,
  polResult: computePolarizationLab(DEFAULT_POL),

  fiberParams: DEFAULT_FIBER,
  fiberResult: computeOpticalFiber(DEFAULT_FIBER),
  michelsonParams: DEFAULT_MICHELSON,
  michelsonResult: computeMichelson(DEFAULT_MICHELSON),
  machParams: DEFAULT_MACH,
  machResult: computeMachZehnder(DEFAULT_MACH),
  resonatorParams: DEFAULT_RESONATOR,
  resonatorResult: computeLaserResonator(DEFAULT_RESONATOR),

  telescopeParams: DEFAULT_TELESCOPE,
  telescopeResult: computeTelescope(DEFAULT_TELESCOPE),
  microscopeParams: DEFAULT_MICROSCOPE,
  microscopeResult: computeMicroscope(DEFAULT_MICROSCOPE),
  spectrometerSource: 'hydrogen',
  spectrometerResolutionNm: 4.5,
  spectrometerOffsetNm: 0,
  spectrometerResult: computeSpectrometer('hydrogen', 4.5, 0, 128),

  workspaces: [],
  notebook: [],
  completedExperimentIds: [],

  setDepartment: (department) =>
    set((s) => ({
      department,
      departmentRequestNonce: s.departmentRequestNonce + 1,
    })),

  setPhotonicsStation: (photonicsStation) => set({ photonicsStation }),
  setImagingStation: (imagingStation) => set({ imagingStation }),
  setQualityProfile: (qualityProfile) => set({ qualityProfile }),

  setMaterialId: (materialId) =>
    set((s) => {
      const legacy = mapMaterialToLegacyGlass(materialId);
      const nextGeo = legacy ? recomputeGeo({ ...s.config, glassId: legacy }) : {};
      const nextGraph = traceOpticalGraph(
        DEFAULT_GRAPH_NODES.map((n) =>
          n.id === 'blk-1' ? { ...n, materialId } : n
        ),
        { x: -3.1, y: 1.85, z: 0 },
        { x: 1, y: 0, z: 0 },
        550,
        1.0
      );
      return { materialId, graphResult: nextGraph, ...nextGeo };
    }),

  setCompareMaterialId: (compareMaterialId) => set({ compareMaterialId }),
  toggleGraphOverlay: () => set((s) => ({ showGraphOverlay: !s.showGraphOverlay })),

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
      department: 'geometric',
      ...recomputeGeo(cfg),
      selectedId: defaultSel,
      activeCamera: nextCam,
      cameraRequestNonce: s.cameraRequestNonce + 1,
      departmentRequestNonce:
        s.department !== 'geometric'
          ? s.departmentRequestNonce + 1
          : s.departmentRequestNonce,
    }));
  },

  setExperiment: (exp) => {
    const cfg = createPresetConfig('experiments', exp);
    const defaultSel: OpticalComponentId =
      exp === 'A' ? 'prism' : exp === 'B' ? 'lens' : 'mirrorA';
    const nextCam: CameraPresetId =
      exp === 'A' ? 'overview' : exp === 'B' ? 'workbench' : 'rayPath';
    set((s) => ({
      department: 'geometric',
      ...recomputeGeo(cfg),
      selectedId: defaultSel,
      activeCamera: nextCam,
      cameraRequestNonce: s.cameraRequestNonce + 1,
    }));
  },

  setSelectedId: (selectedId) => set({ selectedId }),

  setCameraPreset: (activeCamera) =>
    set((s) => ({ activeCamera, cameraRequestNonce: s.cameraRequestNonce + 1 })),

  setGlassId: (glassId) =>
    set((s) => ({
      ...recomputeGeo({ ...s.config, glassId }),
      materialId: mapLegacyGlassToMaterial(glassId),
    })),

  setPrismYawDeg: (prismYawDeg) =>
    set((s) => recomputeGeo({ ...s.config, prismYawDeg })),

  setSourceAperture: (sourceAperture) =>
    set((s) => recomputeGeo({ ...s.config, sourceAperture })),

  setSourceIntensity: (sourceIntensity) =>
    set((s) => recomputeGeo({ ...s.config, sourceIntensity })),

  setLensX: (x) =>
    set((s) =>
      recomputeGeo({
        ...s.config,
        lensPos: { ...s.config.lensPos, x: Math.max(-1.6, Math.min(1.4, x)) },
      })
    ),

  setLensType: (lensType) =>
    set((s) => recomputeGeo({ ...s.config, lensType })),

  setLensFocalLength: (lensFocalLength) =>
    set((s) => recomputeGeo({ ...s.config, lensFocalLength })),

  setScreenBX: (x) =>
    set((s) =>
      recomputeGeo({
        ...s.config,
        screenBPos: { ...s.config.screenBPos, x: Math.max(0.2, Math.min(3.55, x)) },
      })
    ),

  setMirrorAYawDeg: (mirrorAYawDeg) =>
    set((s) => recomputeGeo({ ...s.config, mirrorAYawDeg })),

  setMirrorBYawDeg: (mirrorBYawDeg) =>
    set((s) => recomputeGeo({ ...s.config, mirrorBYawDeg })),

  setConcaveMirrorYawDeg: (concaveMirrorYawDeg) =>
    set((s) => recomputeGeo({ ...s.config, concaveMirrorYawDeg })),

  toggleWavelength: (wavelengthNm) =>
    set((s) => {
      const exists = s.config.enabledWavelengths.includes(wavelengthNm);
      const next = exists
        ? s.config.enabledWavelengths.filter((w) => w !== wavelengthNm)
        : [...s.config.enabledWavelengths, wavelengthNm].sort((a, b) => b - a);
      return recomputeGeo({ ...s.config, enabledWavelengths: next });
    }),

  setAllWavelengths: (enabled) =>
    set((s) =>
      recomputeGeo({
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

  updateWaveParams: (patch) =>
    set((s) => {
      const next = { ...s.waveParams, ...patch };
      return { waveParams: next, waveResult: computeWaveOptics(next) };
    }),

  updatePolParams: (patch) =>
    set((s) => {
      const next = { ...s.polParams, ...patch };
      return { polParams: next, polResult: computePolarizationLab(next) };
    }),

  updateFiberParams: (patch) =>
    set((s) => {
      const next = { ...s.fiberParams, ...patch };
      return { fiberParams: next, fiberResult: computeOpticalFiber(next) };
    }),

  updateMichelsonParams: (patch) =>
    set((s) => {
      const next = { ...s.michelsonParams, ...patch };
      return { michelsonParams: next, michelsonResult: computeMichelson(next) };
    }),

  updateMachParams: (patch) =>
    set((s) => {
      const next = { ...s.machParams, ...patch };
      return { machParams: next, machResult: computeMachZehnder(next) };
    }),

  updateResonatorParams: (patch) =>
    set((s) => {
      const next = { ...s.resonatorParams, ...patch };
      return { resonatorParams: next, resonatorResult: computeLaserResonator(next) };
    }),

  updateTelescopeParams: (patch) =>
    set((s) => {
      const next = { ...s.telescopeParams, ...patch };
      return { telescopeParams: next, telescopeResult: computeTelescope(next) };
    }),

  updateMicroscopeParams: (patch) =>
    set((s) => {
      const next = { ...s.microscopeParams, ...patch };
      return { microscopeParams: next, microscopeResult: computeMicroscope(next) };
    }),

  setSpectrometer: (source, resolutionNm, offsetNm) =>
    set((s) => {
      const res = resolutionNm ?? s.spectrometerResolutionNm;
      const off = offsetNm ?? s.spectrometerOffsetNm;
      return {
        spectrometerSource: source,
        spectrometerResolutionNm: res,
        spectrometerOffsetNm: off,
        spectrometerResult: computeSpectrometer(source, res, off, 128),
      };
    }),

  selectGrandExperiment: (expId) => {
    const exp = GRAND_EXPERIMENTS.find((e) => e.id === expId);
    if (!exp) return;

    const s = get();
    const baseUpdate: Partial<LabStore> = {
      activeGrandExpId: exp.id,
      department: exp.department,
      departmentRequestNonce: s.departmentRequestNonce + 1,
    };

    // Configure each experiment to start in an instructive, unsolved state
    if (exp.id === 'exp-01-prism') {
      const cfg = createPresetConfig('experiments', 'A');
      set({ ...baseUpdate, ...recomputeGeo(cfg), selectedId: 'prism', activeCamera: 'overview', cameraRequestNonce: s.cameraRequestNonce + 1 });
    } else if (exp.id === 'exp-02-tir') {
      const cfg = { ...createPresetConfig('free', 'A'), prismYawDeg: 22, glassId: 'flint' as OpticalGlassId };
      set({ ...baseUpdate, ...recomputeGeo(cfg), selectedId: 'prism', activeCamera: 'overview', cameraRequestNonce: s.cameraRequestNonce + 1 });
    } else if (exp.id === 'exp-03-focus') {
      const cfg = createPresetConfig('experiments', 'B');
      set({ ...baseUpdate, ...recomputeGeo(cfg), selectedId: 'screenB', activeCamera: 'workbench', cameraRequestNonce: s.cameraRequestNonce + 1 });
    } else if (exp.id === 'exp-04-mirrors') {
      const cfg = createPresetConfig('experiments', 'C');
      set({ ...baseUpdate, ...recomputeGeo(cfg), selectedId: 'mirrorA', activeCamera: 'rayPath', cameraRequestNonce: s.cameraRequestNonce + 1 });
    } else if (exp.id === 'exp-05-telescope') {
      const tel: TelescopeParams = { objectiveFocalM: 0.7, eyepieceFocalM: 0.04, objectiveDiameterMm: 55, wavelengthNm: 550 };
      set({ ...baseUpdate, imagingStation: 'telescope', telescopeParams: tel, telescopeResult: computeTelescope(tel) });
    } else if (exp.id === 'exp-06-single-slit') {
      const w: WaveOpticsParams = { ...s.waveParams, apparatus: 'singleSlit', slitWidthUm: 95, screenDistanceM: 1.0, wavelengthNm: 532 };
      set({ ...baseUpdate, waveParams: w, waveResult: computeWaveOptics(w) });
    } else if (exp.id === 'exp-07-double-slit') {
      const w: WaveOpticsParams = { ...s.waveParams, apparatus: 'doubleSlit', slitWidthUm: 35, slitSeparationUm: 400, coherence: 0.5, screenDistanceM: 1.2, wavelengthNm: 532 };
      set({ ...baseUpdate, waveParams: w, waveResult: computeWaveOptics(w) });
    } else if (exp.id === 'exp-08-grating') {
      const w: WaveOpticsParams = { ...s.waveParams, apparatus: 'grating', slitCount: 4, slitSeparationUm: 120, slitWidthUm: 22, screenDistanceM: 1.0, wavelengthNm: 532, coherence: 1.0 };
      set({ ...baseUpdate, waveParams: w, waveResult: computeWaveOptics(w) });
    } else if (exp.id === 'exp-09-wavelength') {
      const w: WaveOpticsParams = { ...s.waveParams, apparatus: 'doubleSlit', slitSeparationUm: 160, slitWidthUm: 36, screenDistanceM: 1.0, wavelengthNm: 420, coherence: 1.0 };
      set({ ...baseUpdate, waveParams: w, waveResult: computeWaveOptics(w) });
    } else if (exp.id === 'exp-10-coherence') {
      const w: WaveOpticsParams = { ...s.waveParams, apparatus: 'doubleSlit', slitSeparationUm: 160, slitWidthUm: 36, screenDistanceM: 1.2, wavelengthNm: 532, coherence: 0.9 };
      set({ ...baseUpdate, waveParams: w, waveResult: computeWaveOptics(w) });
    } else if (exp.id === 'exp-11-malus') {
      const p: PolarizationLabParams = { ...s.polParams, wavePlate: 'none', polarizerAngleDeg: 0, analyzerAngleDeg: 25 };
      set({ ...baseUpdate, polParams: p, polResult: computePolarizationLab(p) });
    } else if (exp.id === 'exp-12-brewster') {
      const p: PolarizationLabParams = { ...s.polParams, incidenceDeg: 25, interfaceN1: 1.0, interfaceN2: 1.5168 };
      set({ ...baseUpdate, polParams: p, polResult: computePolarizationLab(p) });
    } else if (exp.id === 'exp-13-qwp') {
      const p: PolarizationLabParams = { ...s.polParams, wavePlate: 'qwp', polarizerAngleDeg: 0, wavePlateAngleDeg: 10, analyzerAngleDeg: 45 };
      set({ ...baseUpdate, polParams: p, polResult: computePolarizationLab(p) });
    } else if (exp.id === 'exp-14-calcite') {
      const p: PolarizationLabParams = { ...s.polParams, wavePlate: 'none', polarizerAngleDeg: 0, wavePlateAngleDeg: 0, analyzerAngleDeg: 45 };
      set({ ...baseUpdate, polParams: p, polResult: computePolarizationLab(p) });
    } else if (exp.id === 'exp-15-michelson') {
      const m: MichelsonParams = { wavelengthNm: 532, mirrorDisplacementUm: 0.25, coherenceLengthUm: 22 };
      set({ ...baseUpdate, photonicsStation: 'michelson', michelsonParams: m, michelsonResult: computeMichelson(m) });
    } else if (exp.id === 'exp-16-fiber') {
      const f: FiberParams = { ...DEFAULT_FIBER, launchAngleDeg: 26, nCore: 1.48, nCladding: 1.462 };
      set({ ...baseUpdate, photonicsStation: 'fiber', fiberParams: f, fiberResult: computeOpticalFiber(f) });
    } else if (exp.id === 'exp-17-mach') {
      const m: MachZehnderParams = { wavelengthNm: 532, armDeltaUm: 0.0, extraPhaseRad: 0 };
      set({ ...baseUpdate, photonicsStation: 'machZehnder', machParams: m, machResult: computeMachZehnder(m) });
    } else if (exp.id === 'exp-18-resonator') {
      const r: ResonatorParams = { lengthM: 0.95, r1M: 0.4, r2M: 0.4, wavelengthNm: 632.8 };
      set({ ...baseUpdate, photonicsStation: 'resonator', resonatorParams: r, resonatorResult: computeLaserResonator(r) });
    }
  },

  clearGrandExperiment: () => set({ activeGrandExpId: null }),

  getGrandSnapshot: () => {
    const s = get();
    return {
      geometric: s.simulation,
      waveParams: s.waveParams,
      waveResult: s.waveResult,
      polParams: s.polParams,
      polResult: s.polResult,
      fiberParams: s.fiberParams,
      fiberResult: s.fiberResult,
      michelsonParams: s.michelsonParams,
      michelsonResult: s.michelsonResult,
      machParams: s.machParams,
      machResult: s.machResult,
      resonatorParams: s.resonatorParams,
      resonatorResult: s.resonatorResult,
      telescopeParams: s.telescopeParams,
      telescopeResult: s.telescopeResult,
      microscopeParams: s.microscopeParams,
      microscopeResult: s.microscopeResult,
      photonicsStation: s.photonicsStation,
      imagingStation: s.imagingStation,
      glassMaterialId: s.materialId,
    };
  },

  markExperimentCompleted: (expId) => {
    const cur = get().completedExperimentIds;
    if (cur.includes(expId)) return;
    set({ completedExperimentIds: [...cur, expId] });
    persist(get);
  },

  applyShareParams: (params) => {
    const s = get();
    const dept = params.department ?? s.department;
    const mode = params.mode ?? s.config.mode;
    const exp = params.experiment ?? s.config.activeExperiment;
    const base = createPresetConfig(mode, exp);
    const nextCfg: LabConfig = {
      ...base,
      glassId: params.glassId ?? base.glassId,
      prismYawDeg: params.prismYawDeg ?? base.prismYawDeg,
      lensPos: { ...base.lensPos, x: params.lensX ?? base.lensPos.x },
      lensType: params.lensType ?? base.lensType,
      lensFocalLength: params.lensFocalLength ?? base.lensFocalLength,
      screenBPos: { ...base.screenBPos, x: params.screenBX ?? base.screenBPos.x },
      mirrorAYawDeg: params.mirrorAYawDeg ?? base.mirrorAYawDeg,
      mirrorBYawDeg: params.mirrorBYawDeg ?? base.mirrorBYawDeg,
      concaveMirrorYawDeg: params.concaveMirrorYawDeg ?? base.concaveMirrorYawDeg,
      enabledWavelengths: params.enabledWavelengths ?? base.enabledWavelengths,
    };

    const nextWave: WaveOpticsParams = {
      ...s.waveParams,
      apparatus: params.waveApparatus ?? s.waveParams.apparatus,
      model: params.waveModel ?? s.waveParams.model,
      wavelengthNm: params.waveWl ?? s.waveParams.wavelengthNm,
      slitWidthUm: params.waveSlitA ?? s.waveParams.slitWidthUm,
      slitSeparationUm: params.waveSlitD ?? s.waveParams.slitSeparationUm,
      slitCount: params.waveN ?? s.waveParams.slitCount,
      screenDistanceM: params.waveL ?? s.waveParams.screenDistanceM,
      coherence: params.waveCoh ?? s.waveParams.coherence,
    };

    const nextPol: PolarizationLabParams = {
      ...s.polParams,
      polarizerAngleDeg: params.polP ?? s.polParams.polarizerAngleDeg,
      wavePlate: params.polWP ?? s.polParams.wavePlate,
      wavePlateAngleDeg: params.polWPA ?? s.polParams.wavePlateAngleDeg,
      analyzerAngleDeg: params.polA ?? s.polParams.analyzerAngleDeg,
      incidenceDeg: params.polInc ?? s.polParams.incidenceDeg,
    };

    const nextFiber: FiberParams = {
      ...s.fiberParams,
      nCore: params.fibNaCore ?? s.fiberParams.nCore,
      nCladding: params.fibNaClad ?? s.fiberParams.nCladding,
      launchAngleDeg: params.fibAng ?? s.fiberParams.launchAngleDeg,
      bendRadiusMm: params.fibBend ?? s.fiberParams.bendRadiusMm,
    };

    const nextMich: MichelsonParams = {
      ...s.michelsonParams,
      mirrorDisplacementUm: params.michX ?? s.michelsonParams.mirrorDisplacementUm,
      coherenceLengthUm: params.michCoh ?? s.michelsonParams.coherenceLengthUm,
    };

    const nextMach: MachZehnderParams = {
      ...s.machParams,
      armDeltaUm: params.machD ?? s.machParams.armDeltaUm,
    };

    const nextRes: ResonatorParams = {
      ...s.resonatorParams,
      lengthM: params.resL ?? s.resonatorParams.lengthM,
      r1M: params.resR1 ?? s.resonatorParams.r1M,
      r2M: params.resR2 ?? s.resonatorParams.r2M,
    };

    const nextTel: TelescopeParams = {
      ...s.telescopeParams,
      objectiveFocalM: params.telFo ?? s.telescopeParams.objectiveFocalM,
      eyepieceFocalM: params.telFe ?? s.telescopeParams.eyepieceFocalM,
      objectiveDiameterMm: params.telD ?? s.telescopeParams.objectiveDiameterMm,
    };

    const nextMic: MicroscopeParams = {
      ...s.microscopeParams,
      objectiveFocalMm: params.micFo ?? s.microscopeParams.objectiveFocalMm,
      numericalAperture: params.micNA ?? s.microscopeParams.numericalAperture,
    };

    const nextSpecSrc = params.specSrc ?? s.spectrometerSource;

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

    set({
      department: dept,
      photonicsStation: params.photonicsStation ?? s.photonicsStation,
      imagingStation: params.imagingStation ?? s.imagingStation,
      materialId: params.materialId ?? s.materialId,
      compareMaterialId: params.compareMaterialId ?? s.compareMaterialId,
      activeGrandExpId: params.grandExperimentId ?? s.activeGrandExpId,
      ...recomputeGeo(nextCfg),
      waveParams: nextWave,
      waveResult: computeWaveOptics(nextWave),
      polParams: nextPol,
      polResult: computePolarizationLab(nextPol),
      fiberParams: nextFiber,
      fiberResult: computeOpticalFiber(nextFiber),
      michelsonParams: nextMich,
      michelsonResult: computeMichelson(nextMich),
      machParams: nextMach,
      machResult: computeMachZehnder(nextMach),
      resonatorParams: nextRes,
      resonatorResult: computeLaserResonator(nextRes),
      telescopeParams: nextTel,
      telescopeResult: computeTelescope(nextTel),
      microscopeParams: nextMic,
      microscopeResult: computeMicroscope(nextMic),
      spectrometerSource: nextSpecSrc,
      spectrometerResult: computeSpectrometer(
        nextSpecSrc,
        s.spectrometerResolutionNm,
        s.spectrometerOffsetNm,
        128
      ),
      selectedId: defaultSel,
      activeCamera: nextCam,
      cameraRequestNonce: s.cameraRequestNonce + 1,
      departmentRequestNonce: s.departmentRequestNonce + 1,
    });
  },

  resetCurrent: () => {
    const s = get();
    if (s.department === 'geometric') {
      const { mode, activeExperiment } = s.config;
      const cfg = createPresetConfig(mode, activeExperiment);
      set({
        ...recomputeGeo(cfg),
        activeCamera:
          mode === 'experiments' && activeExperiment === 'B'
            ? 'workbench'
            : mode === 'experiments' && activeExperiment === 'C'
            ? 'rayPath'
            : 'overview',
        cameraRequestNonce: s.cameraRequestNonce + 1,
      });
    } else if (s.department === 'wave') {
      set({ waveParams: DEFAULT_WAVE, waveResult: computeWaveOptics(DEFAULT_WAVE), departmentRequestNonce: s.departmentRequestNonce + 1 });
    } else if (s.department === 'polarization') {
      set({ polParams: DEFAULT_POL, polResult: computePolarizationLab(DEFAULT_POL), departmentRequestNonce: s.departmentRequestNonce + 1 });
    } else if (s.department === 'photonics') {
      set({
        fiberParams: DEFAULT_FIBER,
        fiberResult: computeOpticalFiber(DEFAULT_FIBER),
        michelsonParams: DEFAULT_MICHELSON,
        michelsonResult: computeMichelson(DEFAULT_MICHELSON),
        machParams: DEFAULT_MACH,
        machResult: computeMachZehnder(DEFAULT_MACH),
        resonatorParams: DEFAULT_RESONATOR,
        resonatorResult: computeLaserResonator(DEFAULT_RESONATOR),
        departmentRequestNonce: s.departmentRequestNonce + 1,
      });
    } else if (s.department === 'imaging') {
      set({
        telescopeParams: DEFAULT_TELESCOPE,
        telescopeResult: computeTelescope(DEFAULT_TELESCOPE),
        microscopeParams: DEFAULT_MICROSCOPE,
        microscopeResult: computeMicroscope(DEFAULT_MICROSCOPE),
        spectrometerSource: 'hydrogen',
        spectrometerResolutionNm: 4.5,
        spectrometerOffsetNm: 0,
        spectrometerResult: computeSpectrometer('hydrogen', 4.5, 0, 128),
        departmentRequestNonce: s.departmentRequestNonce + 1,
      });
    }
  },

  hydratePersistence: () => {
    const bundle = loadPersistedBundle();
    set({
      workspaces: bundle.workspaces,
      notebook: bundle.notebook,
      completedExperimentIds: bundle.completedExperimentIds,
    });
  },

  saveWorkspace: (name) => {
    const s = get();
    const record: SavedWorkspaceRecord = {
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      id: `ws-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim().slice(0, 64) || 'Untitled Bench',
      updatedAt: new Date().toISOString(),
      state: captureWorkspaceState(s),
    };
    set({ workspaces: [record, ...s.workspaces].slice(0, 40) });
    persist(get);
    return record;
  },

  loadWorkspace: (id) => {
    const s = get();
    const rec = s.workspaces.find((w) => w.id === id);
    if (!rec) return;
    const st = rec.state;
    set({
      department: st.department,
      photonicsStation: st.photonicsStation,
      imagingStation: st.imagingStation,
      materialId: st.materialId,
      compareMaterialId: st.compareMaterialId,
      ...recomputeGeo(st.geometric),
      waveParams: st.wave,
      waveResult: computeWaveOptics(st.wave),
      polParams: st.polarization,
      polResult: computePolarizationLab(st.polarization),
      fiberParams: st.fiber,
      fiberResult: computeOpticalFiber(st.fiber),
      michelsonParams: st.michelson,
      michelsonResult: computeMichelson(st.michelson),
      machParams: st.machZehnder,
      machResult: computeMachZehnder(st.machZehnder),
      resonatorParams: st.resonator,
      resonatorResult: computeLaserResonator(st.resonator),
      telescopeParams: st.telescope,
      telescopeResult: computeTelescope(st.telescope),
      microscopeParams: st.microscope,
      microscopeResult: computeMicroscope(st.microscope),
      spectrometerSource: st.spectrometerSource,
      spectrometerResult: computeSpectrometer(
        st.spectrometerSource,
        s.spectrometerResolutionNm,
        s.spectrometerOffsetNm,
        128
      ),
      departmentRequestNonce: s.departmentRequestNonce + 1,
    });
  },

  duplicateWorkspace: (id) => {
    const s = get();
    const rec = s.workspaces.find((w) => w.id === id);
    if (!rec) return;
    const copy: SavedWorkspaceRecord = {
      ...rec,
      id: `ws-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${rec.name} (Copy)`.slice(0, 64),
      updatedAt: new Date().toISOString(),
    };
    set({ workspaces: [copy, ...s.workspaces].slice(0, 40) });
    persist(get);
  },

  renameWorkspace: (id, name) => {
    const trimmed = name.trim().slice(0, 64);
    if (!trimmed) return;
    set((s) => ({
      workspaces: s.workspaces.map((w) =>
        w.id === id ? { ...w, name: trimmed, updatedAt: new Date().toISOString() } : w
      ),
    }));
    persist(get);
  },

  deleteWorkspace: (id) => {
    set((s) => ({ workspaces: s.workspaces.filter((w) => w.id !== id) }));
    persist(get);
  },

  importWorkspace: (record) => {
    set((s) => ({ workspaces: [record, ...s.workspaces].slice(0, 40) }));
    persist(get);
  },

  addNotebookEntry: (notes) => {
    const s = get();
    const snap = s.getGrandSnapshot();
    const exp = GRAND_EXPERIMENTS.find((e) => e.id === s.activeGrandExpId);
    const evalRes = exp ? exp.evaluate(snap) : null;

    let resultMetric = '';
    if (evalRes) {
      resultMetric = evalRes.resultMetric;
    } else if (s.department === 'geometric') {
      resultMetric = `Δθ = ${s.simulation.prismMetrics.angularSpreadDeg.toFixed(2)}°`;
    } else if (s.department === 'wave') {
      resultMetric = `y₁=${s.waveResult.firstMinimumMm.toFixed(1)}mm · Δy=${s.waveResult.fringeSpacingMm.toFixed(2)}mm`;
    } else if (s.department === 'polarization') {
      resultMetric = `T=${(s.polResult.malusFraction * 100).toFixed(1)}% · ${s.polResult.afterWavePlate.kind}`;
    } else if (s.department === 'photonics') {
      resultMetric =
        s.photonicsStation === 'michelson'
          ? `ΔOPD=${s.michelsonResult.opdUm.toFixed(2)}μm`
          : s.photonicsStation === 'machZehnder'
          ? `D1=${(s.machResult.detector1Intensity * 100).toFixed(0)}% D2=${(s.machResult.detector2Intensity * 100).toFixed(0)}%`
          : s.photonicsStation === 'fiber'
          ? `NA=${s.fiberResult.numericalAperture.toFixed(3)}`
          : `g₁g₂=${s.resonatorResult.stabilityProduct.toFixed(2)}`;
    } else {
      resultMetric =
        s.imagingStation === 'telescope'
          ? `M=${s.telescopeResult.angularMagnification.toFixed(1)}×`
          : s.imagingStation === 'microscope'
          ? `Res=${s.microscopeResult.resolutionUm.toFixed(2)}μm`
          : `Src=${s.spectrometerSource}`;
    }

    const entry: LabNotebookEntry = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      experimentId: exp?.id ?? `free-${s.department}`,
      experimentTitle: exp ? `${exp.number}. ${exp.title}` : `Free Observation (${s.department})`,
      department: s.department,
      completed: evalRes?.completed ?? false,
      resultMetric,
      notes: notes.trim().slice(0, 400),
      recordedAt: new Date().toISOString(),
    };
    set({ notebook: [entry, ...s.notebook].slice(0, 200) });
    persist(get);
  },

  deleteNotebookEntry: (id) => {
    set((s) => ({ notebook: s.notebook.filter((n) => n.id !== id) }));
    persist(get);
  },
}));
