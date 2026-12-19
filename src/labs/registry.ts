export type DepartmentId =
  | 'geometric'
  | 'wave'
  | 'polarization'
  | 'photonics'
  | 'imaging';

export type PhotonicsStationId = 'michelson' | 'machZehnder' | 'fiber' | 'resonator';
export type ImagingStationId = 'telescope' | 'microscope' | 'spectrometer';
export type QualityProfile = 'high' | 'balanced' | 'performance';

export interface DepartmentDefinition {
  id: DepartmentId;
  shortLabel: string;
  label: string;
  subtitle: string;
  accentHex: string;
  summary: string;
  camera: {
    position: [number, number, number];
    target: [number, number, number];
    fov: number;
  };
  assumptions: string;
}

export const DEPARTMENTS: readonly DepartmentDefinition[] = [
  {
    id: 'geometric',
    shortLabel: 'Geometric',
    label: 'Geometric Optics Gallery',
    subtitle: 'Dept. A · Rays, Prisms & Lenses',
    accentHex: '#d4ad64',
    summary:
      'Snell’s law refraction, Cauchy/Sellmeier dispersion, total internal reflection, thin-lens imaging, and branching multi-element mirror routing.',
    camera: {
      position: [-0.85, 3.65, 6.15],
      target: [0.0, 1.9, -0.25],
      fov: 54,
    },
    assumptions: 'Geometric ray optics with paraxial thin-lens imaging; volumetric glow is stylized.',
  },
  {
    id: 'wave',
    shortLabel: 'Wave',
    label: 'Wave Optics Chamber',
    subtitle: 'Dept. B · Diffraction & Interference',
    accentHex: '#4ec9f5',
    summary:
      'Single-slit diffraction, Young’s double-slit interference, multi-slit diffraction gratings, coherence visibility, and far-field vs near-field regimes.',
    camera: {
      position: [-0.75, 3.0, 5.55],
      target: [0.45, 1.88, 0.0],
      fov: 48,
    },
    assumptions: 'Scalar Fraunhofer far-field analytical model with simplified Fresnel-number contrast adjustment.',
  },
  {
    id: 'polarization',
    shortLabel: 'Polarization',
    label: 'Polarization Laboratory',
    subtitle: 'Dept. C · Jones & Stokes Calculus',
    accentHex: '#c88cff',
    summary:
      'Malus’s law polarizer/analyzer trains, quarter-wave & half-wave retarders, Brewster’s angle Fresnel reflection, and birefringent calcite crystals.',
    camera: {
      position: [-1.05, 2.95, 5.45],
      target: [0.45, 1.88, 0.0],
      fov: 48,
    },
    assumptions: 'Ideal thin polarizers/retarders evaluated via 2×2 complex Jones calculus and Stokes vectors.',
  },
  {
    id: 'photonics',
    shortLabel: 'Photonics',
    label: 'Photonics & Interferometry Wing',
    subtitle: 'Dept. D · Interferometers, Fibres & Cavities',
    accentHex: '#5ee8a2',
    summary:
      'Michelson and Mach-Zehnder interferometers, step-index optical fibre numerical aperture coupling, and two-mirror laser resonator stability.',
    camera: {
      position: [0.15, 4.95, 4.6],
      target: [0.05, 1.75, 0.0],
      fov: 50,
    },
    assumptions: 'Monochromatic coherent scalar phase superposition; conceptual attenuation and macro-bend loss.',
  },
  {
    id: 'imaging',
    shortLabel: 'Imaging',
    label: 'Imaging & Spectroscopy Observatory',
    subtitle: 'Dept. E · Telescopes, Microscopes & Spectra',
    accentHex: '#ff9d5c',
    summary:
      'Refracting telescope angular magnification & Rayleigh limit, compound microscope resolution, and a 128-channel prism/grating spectrometer.',
    camera: {
      position: [0.5, 3.15, 5.7],
      target: [0.0, 1.88, 0.0],
      fov: 48,
    },
    assumptions: 'Diffraction-limited Airy/Rayleigh criterion and Gaussian instrument-broadened spectral channels.',
  },
] as const;

export function getDepartment(id: DepartmentId): DepartmentDefinition {
  return DEPARTMENTS.find((d) => d.id === id) ?? DEPARTMENTS[0];
}
