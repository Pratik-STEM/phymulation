/**
 * 3D Electromagnetic Solver Core:
 * - Symplectic Boris Pusher (strictly conserves kinetic energy in pure B fields)
 * - Surface flux quadrature helper
 */
export function borisPush(pos, vel, qOverM, E, B, dt) {
  const halfDt = 0.5 * dt * qOverM;
  // Half electric acceleration: v- = v + (q/m) E dt/2
  const vmx = vel[0] + E[0] * halfDt;
  const vmy = vel[1] + E[1] * halfDt;
  const vmz = vel[2] + E[2] * halfDt;

  // Magnetic rotation vectors: t = (q/m) B dt/2, s = 2t / (1 + |t|^2)
  const tx = B[0] * halfDt;
  const ty = B[1] * halfDt;
  const tz = B[2] * halfDt;
  const t2 = tx * tx + ty * ty + tz * tz;
  const sFac = 2 / (1 + t2);
  const sx = tx * sFac;
  const sy = ty * sFac;
  const sz = tz * sFac;

  // v' = v- + v- x t
  const vpx = vmx + (vmy * tz - vmz * ty);
  const vpy = vmy + (vmz * tx - vmx * tz);
  const vpz = vmz + (vmx * ty - vmy * tx);

  // v+ = v- + v' x s
  const vxPlus = vmx + (vpy * sz - vpz * sy);
  const vyPlus = vmy + (vpz * sx - vpx * sz);
  const vzPlus = vmz + (vpx * sy - vpy * sx);

  // Final half electric acceleration
  const nextVel = [
    vxPlus + E[0] * halfDt,
    vyPlus + E[1] * halfDt,
    vzPlus + E[2] * halfDt,
  ];
  const nextPos = [
    pos[0] + nextVel[0] * dt,
    pos[1] + nextVel[1] * dt,
    pos[2] + nextVel[2] * dt,
  ];
  return { pos: nextPos, vel: nextVel };
}

export function sumFluxPatches(patches) {
  return patches.reduce(
    (acc, p) => acc + (p.Ex * p.nx + p.Ey * p.ny + p.Ez * p.nz) * p.area,
    0,
  );
}
