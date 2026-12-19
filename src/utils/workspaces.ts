import type { DepartmentId, ImagingStationId, PhotonicsStationId } from '../labs/registry';
import type { OpticalMaterialId } from '../optics/core/materials';
import type { LabConfig } from '../optics/types';
import type { WaveOpticsParams } from '../optics/wave/diffraction';
import type { PolarizationLabParams } from '../optics/polarization/jones';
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

export const WORKSPACE_SCHEMA_VERSION = 2;

export interface SavedWorkspaceState {
  department: DepartmentId;
  photonicsStation: PhotonicsStationId;
  imagingStation: ImagingStationId;
  materialId: OpticalMaterialId;
  compareMaterialId: OpticalMaterialId;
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

export interface SavedWorkspaceRecord {
  schemaVersion: number;
  id: string;
  name: string;
  updatedAt: string;
  state: SavedWorkspaceState;
}

export interface LabNotebookEntry {
  id: string;
  experimentId: string;
  experimentTitle: string;
  department: DepartmentId;
  completed: boolean;
  resultMetric: string;
  notes: string;
  recordedAt: string;
}

export interface PersistedLabBundle {
  schemaVersion: number;
  workspaces: SavedWorkspaceRecord[];
  notebook: LabNotebookEntry[];
  completedExperimentIds: string[];
}

const STORAGE_KEY = 'spectral-engine-grand-lab-v2';

export function createEmptyBundle(): PersistedLabBundle {
  return {
    schemaVersion: WORKSPACE_SCHEMA_VERSION,
    workspaces: [],
    notebook: [],
    completedExperimentIds: [],
  };
}

/**
 * Validates and migrates any persisted or imported bundle from older schemas.
 * Returns a clean empty bundle on malformed input rather than throwing.
 */
export function migratePersistedBundle(raw: unknown): PersistedLabBundle {
  if (!raw || typeof raw !== 'object') return createEmptyBundle();
  const obj = raw as Record<string, unknown>;
  const workspaces = Array.isArray(obj.workspaces)
    ? obj.workspaces.filter(
        (w): w is SavedWorkspaceRecord =>
          Boolean(w && typeof w === 'object' && typeof (w as SavedWorkspaceRecord).id === 'string' && typeof (w as SavedWorkspaceRecord).name === 'string' && (w as SavedWorkspaceRecord).state)
      )
    : [];
  const notebook = Array.isArray(obj.notebook)
    ? obj.notebook.filter(
        (n): n is LabNotebookEntry =>
          Boolean(n && typeof n === 'object' && typeof (n as LabNotebookEntry).id === 'string' && typeof (n as LabNotebookEntry).experimentTitle === 'string')
      )
    : [];
  const completedExperimentIds = Array.isArray(obj.completedExperimentIds)
    ? Array.from(new Set(obj.completedExperimentIds.filter((x): x is string => typeof x === 'string')))
    : [];

  return {
    schemaVersion: WORKSPACE_SCHEMA_VERSION,
    workspaces: workspaces.slice(0, 40),
    notebook: notebook.slice(0, 200),
    completedExperimentIds,
  };
}

export function loadPersistedBundle(): PersistedLabBundle {
  if (typeof window === 'undefined') return createEmptyBundle();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyBundle();
    return migratePersistedBundle(JSON.parse(raw));
  } catch {
    return createEmptyBundle();
  }
}

export function savePersistedBundle(bundle: PersistedLabBundle): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bundle));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function validateImportedWorkspaceJson(jsonText: string): SavedWorkspaceRecord | null {
  try {
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.name !== 'string' || !parsed.state || typeof parsed.state !== 'object') {
      return null;
    }
    const state = parsed.state as SavedWorkspaceState;
    const validDepts = new Set(['geometric', 'wave', 'polarization', 'photonics', 'imaging']);
    if (!validDepts.has(state.department)) return null;
    return {
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      id: `ws-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: parsed.name.trim().slice(0, 64) || 'Imported Workspace',
      updatedAt: new Date().toISOString(),
      state,
    };
  } catch {
    return null;
  }
}

function escapeCsvCell(value: string): string {
  const safe = value.replaceAll('"', '""');
  return `"${safe}"`;
}

export function exportNotebookToCsv(entries: LabNotebookEntry[]): string {
  const header = ['Timestamp', 'Experiment', 'Department', 'Completed', 'Result', 'Notes'].join(',');
  const rows = entries.map((e) =>
    [
      escapeCsvCell(e.recordedAt),
      escapeCsvCell(e.experimentTitle),
      escapeCsvCell(e.department),
      escapeCsvCell(e.completed ? 'Yes' : 'No'),
      escapeCsvCell(e.resultMetric),
      escapeCsvCell(e.notes),
    ].join(',')
  );
  return [header, ...rows].join('\n');
}
