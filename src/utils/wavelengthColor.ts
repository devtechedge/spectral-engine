/**
 * Approximate perceptual sRGB hex color for visible wavelengths (380..750 nm)
 * based on Dan Bruton's piecewise linear spectral approximation with smooth edge falloff.
 */
export function wavelengthToHex(wavelengthNm: number): string {
  const wl = Math.max(380, Math.min(750, wavelengthNm));
  let r = 0;
  let g = 0;
  let b = 0;

  if (wl < 440) {
    r = -(wl - 440) / (440 - 380);
    g = 0;
    b = 1;
  } else if (wl < 490) {
    r = 0;
    g = (wl - 440) / (490 - 440);
    b = 1;
  } else if (wl < 510) {
    r = 0;
    g = 1;
    b = -(wl - 510) / (510 - 490);
  } else if (wl < 580) {
    r = (wl - 510) / (580 - 510);
    g = 1;
    b = 0;
  } else if (wl < 645) {
    r = 1;
    g = -(wl - 645) / (645 - 580);
    b = 0;
  } else {
    r = 1;
    g = 0;
    b = 0;
  }

  let factor = 1;
  if (wl < 420) {
    factor = 0.45 + (0.55 * (wl - 380)) / (420 - 380);
  } else if (wl > 700) {
    factor = 0.45 + (0.55 * (750 - wl)) / (750 - 700);
  }

  const toHex = (v: number) =>
    Math.round(Math.pow(Math.max(0, Math.min(1, v * factor)), 0.8) * 255)
      .toString(16)
      .padStart(2, '0');

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
