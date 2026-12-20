/**
 * Complex AC Phasor & Impedance Engine for series LCR circuits and transients.
 */
export function lcrImpedance(R, L, C, omega) {
  const safeW = Math.max(1e-3, omega);
  const safeC = Math.max(1e-12, C);
  const XL = safeW * L;
  const XC = 1 / (safeW * safeC);
  const netX = XL - XC;
  const Z = Math.hypot(R, netX);
  const phiRad = Math.atan2(netX, Math.max(1e-6, R));
  const cosPhi = R / Math.max(1e-6, Z);
  const omega0 = 1 / Math.sqrt(Math.max(1e-12, L * safeC));
  const Q = (1 / Math.max(1e-6, R)) * Math.sqrt(L / safeC);
  const bandwidth = R / Math.max(1e-6, L);
  return { XL, XC, netX, Z, phiRad, cosPhi, omega0, Q, bandwidth };
}

export function rcChargeFraction(t, R, C) {
  return 1 - Math.exp(-t / Math.max(1e-6, R * C));
}

export function lrCurrentFraction(t, R, L) {
  return 1 - Math.exp((-R * t) / Math.max(1e-6, L));
}
