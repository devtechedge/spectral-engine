export interface TelescopeParams {
  objectiveFocalM: number;
  eyepieceFocalM: number;
  objectiveDiameterMm: number;
  wavelengthNm: number;
}

export interface TelescopeResult {
  angularMagnification: number; // magnitude
  tubeLengthM: number;
  rayleighLimitArcsec: number;
  rayleighLimitRad: number;
  exitPupilMm: number;
}

export function computeTelescope(params: TelescopeParams): TelescopeResult {
  const fO = Math.max(0.1, params.objectiveFocalM);
  const fE = Math.max(0.01, params.eyepieceFocalM);
  const D = Math.max(5, params.objectiveDiameterMm) * 1e-3;
  const wl = Math.max(380, params.wavelengthNm) * 1e-9;

  const angularMagnification = fO / fE;
  const rayleighLimitRad = (1.22 * wl) / D;
  const rayleighLimitArcsec = (rayleighLimitRad * 180 * 3600) / Math.PI;
  const exitPupilMm = (D * 1000) / angularMagnification;

  return {
    angularMagnification,
    tubeLengthM: fO + fE,
    rayleighLimitArcsec,
    rayleighLimitRad,
    exitPupilMm,
  };
}

export interface MicroscopeParams {
  objectiveFocalMm: number;
  eyepieceFocalMm: number;
  tubeLengthMm: number;
  numericalAperture: number;
  wavelengthNm: number;
}

export interface MicroscopeResult {
  objectiveMag: number;
  eyepieceMag: number;
  totalMag: number;
  resolutionUm: number; // Abbe / Rayleigh limit 0.61 * lambda / NA
}

export function computeMicroscope(params: MicroscopeParams): MicroscopeResult {
  const fO = Math.max(1, params.objectiveFocalMm);
  const fE = Math.max(5, params.eyepieceFocalMm);
  const L = Math.max(60, params.tubeLengthMm);
  const na = Math.max(0.05, Math.min(1.4, params.numericalAperture));
  const wlUm = Math.max(380, params.wavelengthNm) / 1000;

  const objectiveMag = L / fO;
  const eyepieceMag = 250 / fE; // standard 25 cm near point
  const resolutionUm = (0.61 * wlUm) / na;

  return {
    objectiveMag,
    eyepieceMag,
    totalMag: objectiveMag * eyepieceMag,
    resolutionUm,
  };
}

export interface SpectralLine {
  label: string;
  wavelengthNm: number;
  intensity: number;
}

export const REFERENCE_SPECTRA: Record<'hydrogen' | 'sodium' | 'mercury' | 'mystery', {
  label: string;
  lines: SpectralLine[];
}> = {
  hydrogen: {
    label: 'Hydrogen Balmer Series',
    lines: [
      { label: 'H-α', wavelengthNm: 656.3, intensity: 1.0 },
      { label: 'H-β', wavelengthNm: 486.1, intensity: 0.65 },
      { label: 'H-γ', wavelengthNm: 434.0, intensity: 0.42 },
      { label: 'H-δ', wavelengthNm: 410.2, intensity: 0.25 },
    ],
  },
  sodium: {
    label: 'Sodium Doublet',
    lines: [
      { label: 'Na-D1', wavelengthNm: 589.6, intensity: 0.92 },
      { label: 'Na-D2', wavelengthNm: 589.0, intensity: 1.0 },
    ],
  },
  mercury: {
    label: 'Mercury Vapor Lamp',
    lines: [
      { label: 'Hg-Yellow', wavelengthNm: 578.0, intensity: 0.85 },
      { label: 'Hg-Green', wavelengthNm: 546.1, intensity: 1.0 },
      { label: 'Hg-Blue', wavelengthNm: 435.8, intensity: 0.78 },
      { label: 'Hg-Violet', wavelengthNm: 404.7, intensity: 0.55 },
    ],
  },
  mystery: {
    label: 'Unknown Mixed Source (H + Na)',
    lines: [
      { label: 'Peak 1', wavelengthNm: 656.3, intensity: 0.95 },
      { label: 'Peak 2', wavelengthNm: 589.3, intensity: 0.88 },
      { label: 'Peak 3', wavelengthNm: 486.1, intensity: 0.6 },
      { label: 'Peak 4', wavelengthNm: 434.0, intensity: 0.38 },
    ],
  },
};

export interface SpectrometerChannel {
  wavelengthNm: number;
  intensity: number;
}

/**
 * Generates a 128-channel spectrometer detector array readout with Gaussian instrument broadening.
 */
export function computeSpectrometer(
  sourceId: keyof typeof REFERENCE_SPECTRA,
  resolutionNm = 4.5,
  calibrationOffsetNm = 0,
  channels = 128
): { channels: SpectrometerChannel[]; peaks: SpectralLine[]; calibrationRmseNm: number } {
  const src = REFERENCE_SPECTRA[sourceId];
  const minNm = 390;
  const maxNm = 700;
  const sigma = Math.max(1.2, resolutionNm);
  const out: SpectrometerChannel[] = [];

  for (let i = 0; i < channels; i++) {
    const wl = minNm + ((maxNm - minNm) * i) / (channels - 1);
    let intensity = 0.015; // dark baseline
    for (const line of src.lines) {
      const d = wl - (line.wavelengthNm + calibrationOffsetNm);
      intensity += line.intensity * Math.exp(-(d * d) / (2 * sigma * sigma));
    }
    out.push({ wavelengthNm: wl, intensity: Math.min(1, intensity) });
  }

  return {
    channels: out,
    peaks: src.lines,
    calibrationRmseNm: Math.abs(calibrationOffsetNm),
  };
}
