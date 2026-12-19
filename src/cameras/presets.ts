export type CameraPresetId =
  | 'overview'
  | 'apparatus'
  | 'workbench'
  | 'rayPath'
  | 'free';

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export const CAMERA_PRESETS: readonly CameraPreset[] = [
  {
    id: 'overview',
    label: 'Overview',
    position: [-0.85, 3.65, 6.15],
    target: [0.0, 1.9, -0.25],
    fov: 54,
  },
  {
    id: 'apparatus',
    label: 'Apparatus',
    position: [-1.45, 2.38, 2.65],
    target: [0.0, 2.02, 0.3],
    fov: 44,
  },
  {
    id: 'workbench',
    label: 'Workbench',
    position: [-0.15, 3.55, 4.95],
    target: [0.15, 1.65, 0.0],
    fov: 50,
  },
  {
    id: 'rayPath',
    label: 'Ray Path',
    position: [-0.05, 6.75, 3.85],
    target: [-0.05, 1.55, 0.55],
    fov: 56,
  },
  {
    id: 'free',
    label: 'Free View',
    position: [5.2, 3.35, 5.4],
    target: [0.0, 1.82, -0.15],
    fov: 52,
  },
] as const;

export function getCameraPreset(id: CameraPresetId): CameraPreset {
  return CAMERA_PRESETS.find((p) => p.id === id) ?? CAMERA_PRESETS[0];
}
