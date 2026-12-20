/**
 * Modified Nodal Analysis (MNA) DC circuit solver (Ax = z).
 * Uses Gaussian elimination with partial pivoting, handles floating islands
 * via 1e-12 S leak conductance, and flags short circuits (R < 0.01 Ohm).
 */
export function solveLinearSystem(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > maxAbs) {
        maxAbs = v;
        pivotRow = r;
      }
    }
    if (maxAbs < 1e-15) return null;
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }
    const diag = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / diag;
      for (let c = col; c <= n; c++) M[r][c] -= factor * M[col][c];
    }
  }

  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = M[r][n];
    for (let c = r + 1; c < n; c++) sum -= M[r][c] * x[c];
    x[r] = sum / M[r][r];
  }
  return x;
}

/**
 * Solve a DC network with node 0 as ground.
 * @param {number} numNodes Total non-ground nodes (indexed 1..numNodes).
 * @param {Array<{a:number, b:number, R:number}>} resistors
 * @param {Array<{pos:number, neg:number, V:number, rInternal?:number}>} sources
 */
export function solveMNA(numNodes, resistors = [], sources = []) {
  const shortCircuit = resistors.some((res) => res.R < 0.01);
  if (shortCircuit) {
    return {
      shortCircuit: true,
      voltages: new Array(numNodes + 1).fill(0),
      sourceCurrents: sources.map(() => 0),
    };
  }

  const m = sources.length;
  const dim = numNodes + m;
  const A = Array.from({ length: dim }, () => new Array(dim).fill(0));
  const z = new Array(dim).fill(0);

  // Tiny leak conductance to prevent singular floating islands
  for (let i = 0; i < numNodes; i++) A[i][i] += 1e-12;

  for (const res of resistors) {
    const g = 1 / Math.max(0.01, res.R);
    if (res.a > 0) A[res.a - 1][res.a - 1] += g;
    if (res.b > 0) A[res.b - 1][res.b - 1] += g;
    if (res.a > 0 && res.b > 0) {
      A[res.a - 1][res.b - 1] -= g;
      A[res.b - 1][res.a - 1] -= g;
    }
  }

  sources.forEach((src, k) => {
    const idx = numNodes + k;
    if (src.pos > 0) {
      A[src.pos - 1][idx] += 1;
      A[idx][src.pos - 1] += 1;
    }
    if (src.neg > 0) {
      A[src.neg - 1][idx] -= 1;
      A[idx][src.neg - 1] -= 1;
    }
    if (src.rInternal && src.rInternal > 0) {
      A[idx][idx] -= src.rInternal;
    }
    z[idx] = src.V;
  });

  const sol = solveLinearSystem(A, z);
  if (!sol) {
    return {
      shortCircuit: true,
      voltages: new Array(numNodes + 1).fill(0),
      sourceCurrents: sources.map(() => 0),
    };
  }

  const voltages = [0, ...sol.slice(0, numNodes)];
  const sourceCurrents = sol.slice(numNodes).map((i) => -i);
  return { shortCircuit: false, voltages, sourceCurrents };
}
