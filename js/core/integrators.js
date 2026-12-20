/**
 * High-Precision Numerical Integrators
 * Strictly avoids naive Euler integration for oscillatory, orbital, or chaotic systems.
 */

/**
 * 4th-Order Runge-Kutta (RK4) single step for an N-dimensional state array.
 * Mutates and returns a new Float64Array (or writes into out).
 *
 * @param {number[]|Float64Array} y - Current state vector
 * @param {number} t - Current time
 * @param {number} dt - Time step
 * @param {(y: Float64Array, t: number, dydt: Float64Array) => void} derivFn - Derivative evaluator
 * @param {Float64Array} [scratch] - Optional reusable buffer of length 5 * n
 * @returns {Float64Array} Updated state vector
 */
export function rk4Step(y, t, dt, derivFn, scratch = null) {
  const n = y.length;
  const buf = scratch && scratch.length >= n * 6 ? scratch : new Float64Array(n * 6);

  const k1 = buf.subarray(0, n);
  const k2 = buf.subarray(n, n * 2);
  const k3 = buf.subarray(n * 2, n * 3);
  const k4 = buf.subarray(n * 3, n * 4);
  const tmp = buf.subarray(n * 4, n * 5);
  const out = buf.subarray(n * 5, n * 6);

  // k1 = f(t, y)
  derivFn(y, t, k1);

  // k2 = f(t + dt/2, y + dt/2 * k1)
  const halfDt = 0.5 * dt;
  for (let i = 0; i < n; i++) tmp[i] = y[i] + halfDt * k1[i];
  derivFn(tmp, t + halfDt, k2);

  // k3 = f(t + dt/2, y + dt/2 * k2)
  for (let i = 0; i < n; i++) tmp[i] = y[i] + halfDt * k2[i];
  derivFn(tmp, t + halfDt, k3);

  // k4 = f(t + dt, y + dt * k3)
  for (let i = 0; i < n; i++) tmp[i] = y[i] + dt * k3[i];
  derivFn(tmp, t + dt, k4);

  // y_{n+1} = y_n + (dt/6)(k1 + 2k2 + 2k3 + k4)
  const dt6 = dt / 6.0;
  for (let i = 0; i < n; i++) {
    out[i] = y[i] + dt6 * (k1[i] + 2.0 * k2[i] + 2.0 * k3[i] + k4[i]);
  }

  return new Float64Array(out);
}

/**
 * Symplectic Velocity Verlet step for a 3-component position/velocity/acceleration system.
 * Updates pos, vel, acc in place.
 *
 * @param {number[]|Float64Array} pos - [x, y, z]
 * @param {number[]|Float64Array} vel - [vx, vy, vz]
 * @param {number[]|Float64Array} acc - [ax, ay, az] (current acceleration)
 * @param {number} dt - Time step
 * @param {(pos: any, vel: any, outAcc: any) => void} accelFn
 */
export function velocityVerletStep3D(pos, vel, acc, dt, accelFn) {
  const halfDt = 0.5 * dt;
  const halfDt2 = 0.5 * dt * dt;

  // x(t + dt) = x(t) + v(t)dt + 0.5 a(t)dt^2
  pos[0] += vel[0] * dt + acc[0] * halfDt2;
  pos[1] += vel[1] * dt + acc[1] * halfDt2;
  pos[2] += vel[2] * dt + acc[2] * halfDt2;

  // Half-step velocity v(t + dt/2)
  const vxHalf = vel[0] + acc[0] * halfDt;
  const vyHalf = vel[1] + acc[1] * halfDt;
  const vzHalf = vel[2] + acc[2] * halfDt;

  // Compute new acceleration a(t + dt)
  const newAcc = [0, 0, 0];
  accelFn(pos, [vxHalf, vyHalf, vzHalf], newAcc);

  // v(t + dt) = v(t + dt/2) + 0.5 a(t + dt)dt
  vel[0] = vxHalf + newAcc[0] * halfDt;
  vel[1] = vyHalf + newAcc[1] * halfDt;
  vel[2] = vzHalf + newAcc[2] * halfDt;

  acc[0] = newAcc[0];
  acc[1] = newAcc[1];
  acc[2] = newAcc[2];
}

/**
 * Fixed-substep execution helper.
 * Splits totalDt into uniform substeps <= maxSubDt for numerical stability.
 *
 * @param {number} totalDt
 * @param {number} maxSubDt
 * @param {(subDt: number, stepIndex: number) => void} stepFn
 */
export function substepLoop(totalDt, maxSubDt, stepFn) {
  if (totalDt <= 0) return;
  const steps = Math.max(1, Math.ceil(totalDt / maxSubDt));
  const subDt = totalDt / steps;
  for (let i = 0; i < steps; i++) {
    stepFn(subDt, i);
  }
}
