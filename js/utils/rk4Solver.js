/**
 * Standardized ODE & symplectic integrators for Class 11+ physics modules.
 * Provides 4th-order Runge-Kutta (rk4Step) and Velocity Verlet (verletStep).
 */
export function rk4Step(state, t, dt, derivs) {
  const n = state.length;
  const k1 = derivs(state, t);
  const s2 = new Array(n);
  for (let i = 0; i < n; i++) s2[i] = state[i] + 0.5 * dt * k1[i];
  const k2 = derivs(s2, t + 0.5 * dt);
  const s3 = new Array(n);
  for (let i = 0; i < n; i++) s3[i] = state[i] + 0.5 * dt * k2[i];
  const k3 = derivs(s3, t + 0.5 * dt);
  const s4 = new Array(n);
  for (let i = 0; i < n; i++) s4[i] = state[i] + dt * k3[i];
  const k4 = derivs(s4, t + dt);

  const next = new Array(n);
  for (let i = 0; i < n; i++) {
    next[i] = state[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  }
  return next;
}

/**
 * Symplectic Velocity Verlet step for conservative orbits and oscillators.
 * @param {number[]} pos Position components
 * @param {number[]} vel Velocity components
 * @param {number} dt Timestep
 * @param {(p:number[])=>number[]} accelFn Computes acceleration vector from position
 */
export function verletStep(pos, vel, dt, accelFn) {
  const n = pos.length;
  const a0 = accelFn(pos);
  const halfV = new Array(n);
  const nextP = new Array(n);
  for (let i = 0; i < n; i++) {
    halfV[i] = vel[i] + 0.5 * dt * a0[i];
    nextP[i] = pos[i] + halfV[i] * dt;
  }
  const a1 = accelFn(nextP);
  const nextV = new Array(n);
  for (let i = 0; i < n; i++) {
    nextV[i] = halfV[i] + 0.5 * dt * a1[i];
  }
  return { pos: nextP, vel: nextV };
}

export function substepRK4(state, t, totalDt, maxSubDt, derivs) {
  const steps = Math.max(1, Math.ceil(Math.abs(totalDt) / maxSubDt));
  const h = totalDt / steps;
  let cur = state;
  let ct = t;
  for (let i = 0; i < steps; i++) {
    cur = rk4Step(cur, ct, h, derivs);
    ct += h;
  }
  return cur;
}
