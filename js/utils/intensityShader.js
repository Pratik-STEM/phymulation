/**
 * Spectral RGB mapping & analytical Fraunhofer interference/diffraction kernel.
 */
export function wavelengthToRgb(nm) {
  let r = 0, g = 0, b = 0;
  if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; b = 1; }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
  else if (nm <= 780) { r = 1; }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

export function ydseIntensity(sinTheta, lambdaNm, slitWidthUm, slitSepUm, doubleSlit = true) {
  const lam = Math.max(1e-9, lambdaNm * 1e-9);
  const a = Math.max(1e-9, slitWidthUm * 1e-6);
  const d = Math.max(1e-9, slitSepUm * 1e-6);
  const alpha = (Math.PI * a * sinTheta) / lam;
  const sinc = Math.abs(alpha) < 1e-6 ? 1 : Math.sin(alpha) / alpha;
  if (!doubleSlit) return sinc * sinc;
  const beta = (Math.PI * d * sinTheta) / lam;
  return Math.cos(beta) * Math.cos(beta) * sinc * sinc;
}
