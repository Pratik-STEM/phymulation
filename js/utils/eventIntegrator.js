import { rk4Step } from './rk4Solver.js';

/**
 * Event-driven RK4 wrapper with bisection root-finding.
 * Whenever eventFn(state, t) flips sign across a step, locates exact t*
 * to tolerance 1e-6 s and returns { state, t, triggered: true, eventTime }.
 */
export function rk4StepWithEvent(state, t, dt, derivs, eventFn, tol = 1e-6) {
  const g0 = eventFn(state, t);
  const next = rk4Step(state, t, dt, derivs);
  const g1 = eventFn(next, t + dt);

  if (g0 === 0 || g1 === 0 || g0 * g1 > 0) {
    return { state: next, t: t + dt, triggered: false, eventTime: null };
  }

  let lo = 0;
  let hi = dt;
  let gLo = g0;
  let bestState = next;
  let bestT = t + dt;

  for (let iter = 0; iter < 40; iter++) {
    const mid = 0.5 * (lo + hi);
    const sMid = rk4Step(state, t, mid, derivs);
    const gMid = eventFn(sMid, t + mid);
    bestState = sMid;
    bestT = t + mid;
    if (Math.abs(hi - lo) <= tol || Math.abs(gMid) <= 1e-9) break;
    if (gLo * gMid <= 0) {
      hi = mid;
    } else {
      lo = mid;
      gLo = gMid;
    }
  }

  return { state: bestState, t: bestT, triggered: true, eventTime: bestT };
}
