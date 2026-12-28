import {
  evalResponseSpectrumSa,
  getSiteCoefficients,
  INDONESIAN_CITIES,
  PORTAL_SECTIONS,
  RISK_CATEGORIES,
  RiskCategoryId,
  SiteClass,
  STRUCTURAL_SYSTEMS,
  StructuralSystemId,
} from '../data/seismicIndonesia';

export interface QuakePortalInput {
  numBays: number;        // 1 to 2 (default 1 = 2 kolom 1 balok)
  numStories: number;     // 1 to 3 (default 1 = 2 kolom 1 balok)
  spanL: number;          // m (default 6)
  heightH: number;        // m (default 4)
  supportType: 'fixed' | 'pinned';
  beamSectionId: string;
  colSectionId: string;
  deadLoad: number;       // kN/m on beam
  liveLoad: number;       // kN/m on beam
  // Seismic parameters (SNI 1726)
  cityId: string;
  siteClass: SiteClass;
  systemId: StructuralSystemId;
  riskCategory: RiskCategoryId;
  dampingRatioPct: number; // 2% to 15% (default 5%)
  quakeScale: number;      // 0.5x to 2.0x intensity multiplier for live testing
}

export interface Node2D {
  id: number;
  x: number;
  y: number;
  story: number;
  bay: number;
  isSupport: boolean;
}

export interface Element2D {
  id: number;
  label: string;
  type: 'beam' | 'column';
  startNode: number;
  endNode: number;
  story: number;
  bay: number;
  L: number;
  E: number;
  A: number;
  I: number;
  phiMn: number;
  phiVn: number;
  phiPn: number;
}

export interface MemberDiagramPoint {
  x: number;
  M: number;
  V: number;
  N: number;
  defl: number;
}

export interface MemberAnalysis {
  elementId: number;
  label: string;
  type: 'beam' | 'column';
  L: number;
  startNode: number;
  endNode: number;
  maxAbsM: number;
  maxAbsV: number;
  maxCompN: number;
  dcr: number;
  hingeStart: boolean;
  hingeEnd: boolean;
  points: MemberDiagramPoint[];
}

export interface SpectrumPoint {
  T: number;
  Sa: number;
}

export interface TimeHistoryPoint {
  t: number;           // seconds
  accelG: number;      // ground acceleration (g)
  roofDispMm: number;  // roof lateral displacement (mm)
  storyDispMm: number[]; // per story displacement (mm)
  baseShearKn: number; // dynamic base shear (kN)
  stressFactor: number; // instantaneous normalized stress multiplier
}

export interface StoryDriftResult {
  story: number;
  lateralForceKn: number;
  elasticDispMm: number;
  inelasticDriftMm: number;
  driftRatioPct: number;
  allowableDriftMm: number;
  allowableRatioPct: number;
  safe: boolean;
}

export interface PushoverPoint {
  dispMm: number;
  baseShearKn: number;
  stage: string;
}

export interface QuakeAnalysisResult {
  nodes: Node2D[];
  elements: Element2D[];
  // SNI 1726 Seismic Summary
  seismic: {
    cityName: string;
    province: string;
    ss: number;
    s1: number;
    Fa: number;
    Fv: number;
    Sds: number;
    Sd1: number;
    T0: number;
    Ts: number;
    kds: 'A' | 'B' | 'C' | 'D';
    pgaG: number;
    T1: number;          // fundamental natural period (s)
    Cs: number;          // seismic response coefficient
    totalWeightKn: number;
    baseShearVKn: number;
    R: number;
    Cd: number;
    Ie: number;
  };
  spectrum: SpectrumPoint[];
  storyDrifts: StoryDriftResult[];
  members: MemberAnalysis[];
  reactions: { nodeId: number; label: string; Rx: number; Ry: number; Mz: number }[];
  timeHistory: TimeHistoryPoint[];
  pushover: PushoverPoint[];
  summary: {
    maxMoment: number;
    maxShear: number;
    maxColAxial: number;
    maxRoofDriftMm: number;
    maxDriftRatioPct: number;
    allowableDriftRatioPct: number;
    maxDcr: number;
    peakDynamicDispMm: number;
    performanceLevel: 'IO (Immediate Occupancy)' | 'LS (Life Safety)' | 'CP (Collapse Prevention)' | 'Bahaya (Over-Drift / Collapse)';
    overallSafe: boolean;
  };
}

function solveLinear(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > maxVal) {
        maxVal = Math.abs(M[r][col]);
        pivotRow = r;
      }
    }
    if (maxVal < 1e-12) continue;
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }
    const piv = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const f = M[r][col] / piv;
      if (Math.abs(f) < 1e-15) continue;
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = M[i][n];
    for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j];
    x[i] = Math.abs(M[i][i]) > 1e-12 ? s / M[i][i] : 0;
  }
  return x;
}

function localStiff(E: number, A: number, I: number, L: number): number[][] {
  const eaL = (E * A) / L;
  const c1 = (12 * E * I) / (L * L * L);
  const c2 = (6 * E * I) / (L * L);
  const c3 = (4 * E * I) / L;
  const c4 = (2 * E * I) / L;
  return [
    [eaL, 0, 0, -eaL, 0, 0],
    [0, c1, c2, 0, -c1, c2],
    [0, c2, c3, 0, -c2, c4],
    [-eaL, 0, 0, eaL, 0, 0],
    [0, -c1, -c2, 0, c1, -c2],
    [0, c2, c4, 0, -c2, c3],
  ];
}

function transMat(c: number, s: number): number[][] {
  return [
    [c, s, 0, 0, 0, 0],
    [-s, c, 0, 0, 0, 0],
    [0, 0, 1, 0, 0, 0],
    [0, 0, 0, c, s, 0],
    [0, 0, 0, -s, c, 0],
    [0, 0, 0, 0, 0, 1],
  ];
}

function matMul(A: number[][], B: number[][]): number[][] {
  const r = A.length, c = B[0].length, kLen = B.length;
  const out = Array.from({ length: r }, () => new Array(c).fill(0));
  for (let i = 0; i < r; i++) {
    for (let k = 0; k < kLen; k++) {
      if (A[i][k] === 0) continue;
      for (let j = 0; j < c; j++) out[i][j] += A[i][k] * B[k][j];
    }
  }
  return out;
}

function matT(A: number[][]): number[][] {
  return A[0].map((_, j) => A.map((row) => row[j]));
}

function matVec(A: number[][], v: number[]): number[] {
  return A.map((row) => row.reduce((acc, x, i) => acc + x * v[i], 0));
}

function solve2DFrame(
  nodes: Node2D[],
  elements: Element2D[],
  supportType: 'fixed' | 'pinned',
  beamUniformLoadKnM: number,
  storyLateralForcesKn: number[]
) {
  const nDof = nodes.length * 3;
  const K = Array.from({ length: nDof }, () => new Array(nDof).fill(0));
  const F = new Array(nDof).fill(0);

  // Apply lateral story forces to left node of each story
  for (let s = 1; s <= storyLateralForcesKn.length; s++) {
    const leftNode = nodes.find((n) => n.story === s && n.bay === 0);
    if (leftNode) {
      F[leftNode.id * 3] += storyLateralForcesKn[s - 1];
    }
  }

  const meta = elements.map((el) => {
    const n1 = nodes[el.startNode];
    const n2 = nodes[el.endNode];
    const dx = n2.x - n1.x;
    const dy = n2.y - n1.y;
    const L = Math.hypot(dx, dy);
    const c = dx / L;
    const s = dy / L;
    const kL = localStiff(el.E, el.A, el.I, L);
    const T = transMat(c, s);
    const Tt = matT(T);
    const kG = matMul(matMul(Tt, kL), T);

    const qY = el.type === 'beam' ? -beamUniformLoadKnM : 0;
    const fFix: [number, number, number, number, number, number] = [
      0,
      -(qY * L) / 2,
      -(qY * L * L) / 12,
      0,
      -(qY * L) / 2,
      (qY * L * L) / 12,
    ];
    const eqG = matVec(Tt, fFix.map((v) => -v));
    const dof = [
      el.startNode * 3,
      el.startNode * 3 + 1,
      el.startNode * 3 + 2,
      el.endNode * 3,
      el.endNode * 3 + 1,
      el.endNode * 3 + 2,
    ];
    for (let i = 0; i < 6; i++) {
      F[dof[i]] += eqG[i];
      for (let j = 0; j < 6; j++) K[dof[i]][dof[j]] += kG[i][j];
    }
    return { el, L, kL, T, dof, fFix, qY };
  });

  const restrained = new Set<number>();
  for (const n of nodes) {
    if (n.isSupport) {
      restrained.add(n.id * 3);
      restrained.add(n.id * 3 + 1);
      if (supportType === 'fixed') restrained.add(n.id * 3 + 2);
    }
  }

  const free: number[] = [];
  for (let i = 0; i < nDof; i++) if (!restrained.has(i)) free.push(i);

  const Kff = free.map((r) => free.map((c) => K[r][c]));
  const Ff = free.map((r) => F[r]);
  const uf = solveLinear(Kff, Ff);

  const uG = new Array(nDof).fill(0);
  free.forEach((d, idx) => (uG[d] = uf[idx]));

  const R = new Array(nDof).fill(0);
  for (let i = 0; i < nDof; i++) {
    let ku = 0;
    for (let j = 0; j < nDof; j++) ku += K[i][j] * uG[j];
    R[i] = ku - F[i];
  }

  return { uG, R, meta };
}

export function analyzeQuakePortal(input: QuakePortalInput): QuakeAnalysisResult {
  const city = INDONESIAN_CITIES.find((c) => c.id === input.cityId) ?? INDONESIAN_CITIES[2];
  const system = STRUCTURAL_SYSTEMS.find((s) => s.id === input.systemId) ?? STRUCTURAL_SYSTEMS[0];
  const risk = RISK_CATEGORIES.find((r) => r.id === input.riskCategory) ?? RISK_CATEGORIES[0];
  const beamSec = PORTAL_SECTIONS.find((s) => s.id === input.beamSectionId) ?? PORTAL_SECTIONS[1];
  const colSec = PORTAL_SECTIONS.find((s) => s.id === input.colSectionId) ?? PORTAL_SECTIONS[4];

  // Build nodes & elements
  const nodes: Node2D[] = [];
  for (let s = 0; s <= input.numStories; s++) {
    for (let b = 0; b <= input.numBays; b++) {
      nodes.push({
        id: s * (input.numBays + 1) + b,
        x: b * input.spanL,
        y: s * input.heightH,
        story: s,
        bay: b,
        isSupport: s === 0,
      });
    }
  }

  const elements: Element2D[] = [];
  let eid = 1;
  for (let s = 0; s < input.numStories; s++) {
    for (let b = 0; b <= input.numBays; b++) {
      const startNode = s * (input.numBays + 1) + b;
      const endNode = (s + 1) * (input.numBays + 1) + b;
      const label =
        input.numBays === 1 && input.numStories === 1
          ? b === 0
            ? 'Kolom Kiri (K1)'
            : 'Kolom Kanan (K2)'
          : `Kolom K${b + 1}-Lt${s + 1}`;
      elements.push({
        id: eid++,
        label,
        type: 'column',
        startNode,
        endNode,
        story: s + 1,
        bay: b,
        L: input.heightH,
        E: colSec.E,
        A: colSec.A,
        I: colSec.I,
        phiMn: colSec.ZxOrMn,
        phiVn: colSec.phiVn,
        phiPn: colSec.phiPn,
      });
    }
  }
  for (let s = 1; s <= input.numStories; s++) {
    for (let b = 0; b < input.numBays; b++) {
      const startNode = s * (input.numBays + 1) + b;
      const endNode = s * (input.numBays + 1) + (b + 1);
      const label =
        input.numBays === 1 && input.numStories === 1
          ? 'Balok Utama (B1)'
          : `Balok B${b + 1}-Lt${s}`;
      elements.push({
        id: eid++,
        label,
        type: 'beam',
        startNode,
        endNode,
        story: s,
        bay: b,
        L: input.spanL,
        E: beamSec.E,
        A: beamSec.A,
        I: beamSec.I,
        phiMn: beamSec.ZxOrMn,
        phiVn: beamSec.phiVn,
        phiPn: beamSec.phiPn,
      });
    }
  }

  // Seismic effective weight per story W_i (Dead + 25% Live + self-weight)
  const storyWeightKn: number[] = [];
  for (let s = 1; s <= input.numStories; s++) {
    const beamLen = input.numBays * input.spanL;
    const colLen = (input.numBays + 1) * input.heightH;
    const swKn = ((beamLen * beamSec.massPerM + colLen * colSec.massPerM) * 9.81) / 1000;
    const wi = beamLen * (input.deadLoad + 0.25 * input.liveLoad) + swKn;
    storyWeightKn.push(wi);
  }
  const totalWeightKn = storyWeightKn.reduce((a, b) => a + b, 0);

  // Estimate fundamental period T1 via unit lateral stiffness test (Rayleigh quotient)
  const unitForces = storyWeightKn.map((_, idx) => (idx + 1) * 10);
  const testLateral = solve2DFrame(nodes, elements, input.supportType, 0, unitForces);
  let numRay = 0;
  let denRay = 0;
  for (let s = 1; s <= input.numStories; s++) {
    const nd = nodes.find((n) => n.story === s && n.bay === 0)!;
    const dxM = Math.max(Math.abs(testLateral.uG[nd.id * 3]), 1e-6);
    const mi = storyWeightKn[s - 1] / 9.81; // tonnes (= kN / (m/s^2))
    numRay += mi * dxM * dxM;
    denRay += unitForces[s - 1] * dxM;
  }
  const T1Raw = 2 * Math.PI * Math.sqrt(Math.max(numRay / Math.max(denRay, 1e-6), 1e-5));
  const T1 = Number(Math.max(0.08, Math.min(3.0, T1Raw)).toFixed(3));

  // SNI 1726:2019 Spectrum
  const coef = getSiteCoefficients(input.siteClass, city.ss * input.quakeScale, city.s1 * input.quakeScale);
  const pgaG = 0.4 * coef.Sds;

  const spectrum: SpectrumPoint[] = [];
  for (let i = 0; i <= 50; i++) {
    const T = Number(((i * 3.0) / 50).toFixed(2));
    const Sa = Number(evalResponseSpectrumSa(T, coef.Sds, coef.Sd1, coef.T0, coef.Ts).toFixed(3));
    spectrum.push({ T, Sa });
  }

  // Seismic Response Coefficient Cs (SNI 1726 Ps. 7.8.1.1)
  const csBase = coef.Sds / (system.R / risk.Ie);
  const csMax = coef.Sd1 / (T1 * (system.R / risk.Ie));
  const csMin = Math.max(0.044 * coef.Sds * risk.Ie, 0.01);
  // Damping adjustment factor (if user adds viscous dampers beyond 5%)
  const dampFactor = Math.sqrt(10 / (5 + input.dampingRatioPct));
  const Cs = Math.max(csMin, Math.min(csBase, csMax)) * dampFactor;
  const baseShearVKn = Cs * totalWeightKn;

  // Vertical distribution F_x = C_vx * V
  const kExp = T1 <= 0.5 ? 1.0 : T1 >= 2.5 ? 2.0 : 1.0 + 0.5 * (T1 - 0.5);
  const whk = storyWeightKn.map((w, idx) => w * Math.pow((idx + 1) * input.heightH, kExp));
  const sumWhk = whk.reduce((a, b) => a + b, 0);
  const storyLateralForcesKn = whk.map((val) => (val / Math.max(sumWhk, 1e-6)) * baseShearVKn);

  // Solve 2D Frame under Combined Seismic Load (1.2D + 1.0L + 1.0E) AND pure Lateral E for drift
  const beamSwKnM = (beamSec.massPerM * 9.81) / 1000;
  const combBeamLoad = 1.2 * (input.deadLoad + beamSwKnM) + 1.0 * input.liveLoad;
  const combSolve = solve2DFrame(nodes, elements, input.supportType, combBeamLoad, storyLateralForcesKn);
  const pureESolve = solve2DFrame(nodes, elements, input.supportType, 0, storyLateralForcesKn);

  // Story drifts
  const storyDrifts: StoryDriftResult[] = [];
  let prevElasticMm = 0;
  for (let s = 1; s <= input.numStories; s++) {
    const nd = nodes.find((n) => n.story === s && n.bay === 0)!;
    const elasticDispMm = Math.abs(pureESolve.uG[nd.id * 3]) * 1000;
    const deltaElMm = Math.max(0, elasticDispMm - prevElasticMm);
    const inelasticDriftMm = (system.Cd * deltaElMm) / risk.Ie;
    const hMm = input.heightH * 1000;
    const driftRatioPct = (inelasticDriftMm / hMm) * 100;
    const allowableDriftMm = risk.driftLimitRatio * hMm;
    storyDrifts.push({
      story: s,
      lateralForceKn: Number(storyLateralForcesKn[s - 1].toFixed(2)),
      elasticDispMm: Number(elasticDispMm.toFixed(2)),
      inelasticDriftMm: Number(inelasticDriftMm.toFixed(2)),
      driftRatioPct: Number(driftRatioPct.toFixed(3)),
      allowableDriftMm: Number(allowableDriftMm.toFixed(1)),
      allowableRatioPct: Number((risk.driftLimitRatio * 100).toFixed(2)),
      safe: inelasticDriftMm <= allowableDriftMm,
    });
    prevElasticMm = elasticDispMm;
  }

  // Post-process members under 1.2D + 1.0L + 1.0E
  const members: MemberAnalysis[] = combSolve.meta.map((m) => {
    const uElG = m.dof.map((d) => combSolve.uG[d]);
    const uLoc = matVec(m.T, uElG);
    const kuLoc = matVec(m.kL, uLoc);
    const fLoc = kuLoc.map((val, i) => val + m.fFix[i]);

    const N1 = fLoc[0];
    const V1 = fLoc[1];
    const M1 = fLoc[2];
    const v1 = uLoc[1], th1 = uLoc[2], v2 = uLoc[4], th2 = uLoc[5];

    const samples = 20;
    const points: MemberDiagramPoint[] = [];
    let maxAbsM = 0, maxAbsV = 0, maxCompN = 0;

    for (let i = 0; i <= samples; i++) {
      const x = (m.L * i) / samples;
      const xi = x / m.L;
      const N = -N1;
      const V = V1 + m.qY * x;
      const M = -M1 + V1 * x + 0.5 * m.qY * x * x;

      const h1 = 1 - 3 * xi * xi + 2 * xi * xi * xi;
      const h2 = m.L * (xi - 2 * xi * xi + xi * xi * xi);
      const h3 = 3 * xi * xi - 2 * xi * xi * xi;
      const h4 = m.L * (-xi * xi + xi * xi * xi);
      const vPart = (m.qY * x * x * (m.L - x) * (m.L - x)) / (24 * m.el.E * m.el.I);
      const defl = (h1 * v1 + h2 * th1 + h3 * v2 + h4 * th2 + vPart) * 1000;

      if (Math.abs(M) > maxAbsM) maxAbsM = Math.abs(M);
      if (Math.abs(V) > maxAbsV) maxAbsV = Math.abs(V);
      if (-N > maxCompN) maxCompN = -N;

      points.push({
        x: Number(x.toFixed(2)),
        M: Number(M.toFixed(2)),
        V: Number(V.toFixed(2)),
        N: Number(N.toFixed(2)),
        defl: Number(defl.toFixed(2)),
      });
    }

    const dcrM = maxAbsM / m.el.phiMn;
    const dcrV = maxAbsV / m.el.phiVn;
    const dcrP = maxCompN / m.el.phiPn;
    const dcr = m.el.type === 'column' ? dcrP + (8 / 9) * dcrM : Math.max(dcrM, dcrV);

    const startM = Math.abs(points[0].M);
    const endM = Math.abs(points[points.length - 1].M);

    return {
      elementId: m.el.id,
      label: m.el.label,
      type: m.el.type,
      L: m.L,
      startNode: m.el.startNode,
      endNode: m.el.endNode,
      maxAbsM,
      maxAbsV,
      maxCompN,
      dcr: Number(dcr.toFixed(2)),
      hingeStart: startM / m.el.phiMn >= 0.85,
      hingeEnd: endM / m.el.phiMn >= 0.85,
      points,
    };
  });

  const reactions = nodes
    .filter((n) => n.isSupport)
    .map((n, idx) => ({
      nodeId: n.id,
      label: `Tumpuan ${String.fromCharCode(65 + idx)}`,
      Rx: Number(combSolve.R[n.id * 3].toFixed(2)),
      Ry: Number(combSolve.R[n.id * 3 + 1].toFixed(2)),
      Mz: Number(combSolve.R[n.id * 3 + 2].toFixed(2)),
    }));

  // Dynamic Time-History Simulation via Newmark-Beta integration (12 seconds, dt = 0.05s)
  const dt = 0.05;
  const nSteps = 240; // 12.0s
  const omega = (2 * Math.PI) / T1;
  const zeta = input.dampingRatioPct / 100;
  const mEff = totalWeightKn / 9.81; // effective modal mass (tonnes)
  const kEff = mEff * omega * omega; // kN/m
  const cEff = 2 * zeta * mEff * omega;

  // Deterministic multi-harmonic synthetic earthquake matching city PGA & soil dominant period Ts
  const fSoil = 1 / Math.max(coef.Ts, 0.25);
  const fStruct = 1 / T1;
  const accelHistoryG: number[] = [];
  for (let i = 0; i <= nSteps; i++) {
    const t = i * dt;
    // Jennings-type seismic envelope: rise 0-2s, strong motion 2-7.5s, decay 7.5-12s
    const env =
      t < 1.8
        ? Math.pow(t / 1.8, 1.8)
        : t < 7.2
          ? 1.0
          : Math.exp(-0.55 * (t - 7.2));
    const wave =
      0.55 * Math.sin(2 * Math.PI * fSoil * t + 0.3) +
      0.32 * Math.sin(2 * Math.PI * (fStruct * 0.92) * t + 1.4) +
      0.22 * Math.sin(2 * Math.PI * 3.7 * t + 2.1) +
      0.14 * Math.cos(2 * Math.PI * 5.9 * t + 0.8);
    accelHistoryG.push(env * wave * pgaG * 1.15);
  }

  // Newmark average acceleration (gamma=0.5, beta=0.25)
  const gamma = 0.5;
  const beta = 0.25;
  const a0 = 1 / (beta * dt * dt);
  const a1 = gamma / (beta * dt);
  const a2 = 1 / (beta * dt);
  const a3 = 1 / (2 * beta) - 1;
  const a4 = gamma / beta - 1;
  const a5 = (dt / 2) * (gamma / beta - 2);
  const kHat = kEff + a0 * mEff + a1 * cEff;

  let u = 0, v = 0, a = 0;
  const maxElasticRoofMm = Math.max(storyDrifts[storyDrifts.length - 1]?.elasticDispMm ?? 1, 0.5);
  const modeShape = storyDrifts.map((sd) => sd.elasticDispMm / maxElasticRoofMm);

  const timeHistory: TimeHistoryPoint[] = [];
  let peakDynamicDispMm = 0;

  for (let i = 0; i <= nSteps; i++) {
    const t = Number((i * dt).toFixed(2));
    const agG = accelHistoryG[i];
    const pForce = -mEff * agG * 9.81; // kN

    if (i > 0) {
      const pHat =
        pForce +
        mEff * (a0 * u + a2 * v + a3 * a) +
        cEff * (a1 * u + a4 * v + a5 * a);
      const uNext = pHat / kHat;
      const aNext = a0 * (uNext - u) - a2 * v - a3 * a;
      const vNext = v + dt * ((1 - gamma) * a + gamma * aNext);
      u = uNext;
      v = vNext;
      a = aNext;
    }

    const roofDispMm = u * 1000;
    if (Math.abs(roofDispMm) > peakDynamicDispMm) {
      peakDynamicDispMm = Math.abs(roofDispMm);
    }

    const baseShearDynKn = kEff * u;
    const stressFactor = Math.min(2.2, Math.abs(roofDispMm) / Math.max(maxElasticRoofMm, 1));

    timeHistory.push({
      t,
      accelG: Number(agG.toFixed(3)),
      roofDispMm: Number(roofDispMm.toFixed(2)),
      storyDispMm: modeShape.map((phi) => Number((roofDispMm * phi).toFixed(2))),
      baseShearKn: Number(baseShearDynKn.toFixed(1)),
      stressFactor: Number(stressFactor.toFixed(2)),
    });
  }

  // Simplified Bilinear Pushover Capacity Curve (Base Shear vs Roof Displacement)
  const maxDcr = Math.max(...members.map((m) => m.dcr), 0.1);
  const yieldShearKn = baseShearVKn / Math.max(maxDcr, 0.25) * 1.15;
  const yieldDispMm = (yieldShearKn / Math.max(kEff, 1)) * 1000;
  const ultDispMm = yieldDispMm * (1 + 0.55 * system.R);
  const ultShearKn = yieldShearKn * 1.18;

  const pushover: PushoverPoint[] = [
    { dispMm: 0, baseShearKn: 0, stage: 'Awal' },
    { dispMm: Number((yieldDispMm * 0.5).toFixed(1)), baseShearKn: Number((yieldShearKn * 0.5).toFixed(1)), stage: 'Elastik' },
    { dispMm: Number(yieldDispMm.toFixed(1)), baseShearKn: Number(yieldShearKn.toFixed(1)), stage: 'Leleh Pertama (IO)' },
    { dispMm: Number((yieldDispMm + (ultDispMm - yieldDispMm) * 0.45).toFixed(1)), baseShearKn: Number((yieldShearKn * 1.1).toFixed(1)), stage: 'Life Safety (LS)' },
    { dispMm: Number((yieldDispMm + (ultDispMm - yieldDispMm) * 0.85).toFixed(1)), baseShearKn: Number(ultShearKn.toFixed(1)), stage: 'Collapse Prevention (CP)' },
    { dispMm: Number(ultDispMm.toFixed(1)), baseShearKn: Number((ultShearKn * 0.92).toFixed(1)), stage: 'Batas Runtuh' },
  ];

  const maxRoofDriftMm = storyDrifts[storyDrifts.length - 1]?.inelasticDriftMm ?? 0;
  const maxDriftRatioPct = Math.max(...storyDrifts.map((s) => s.driftRatioPct), 0);
  const allowableDriftRatioPct = risk.driftLimitRatio * 100;
  const allDriftsSafe = storyDrifts.every((s) => s.safe);
  const overallSafe = allDriftsSafe && maxDcr <= 1.0;

  let performanceLevel: QuakeAnalysisResult['summary']['performanceLevel'] = 'IO (Immediate Occupancy)';
  if (!overallSafe || maxDriftRatioPct > allowableDriftRatioPct) {
    performanceLevel = 'Bahaya (Over-Drift / Collapse)';
  } else if (maxDriftRatioPct > allowableDriftRatioPct * 0.75 || maxDcr > 0.85) {
    performanceLevel = 'CP (Collapse Prevention)';
  } else if (maxDriftRatioPct > allowableDriftRatioPct * 0.45 || maxDcr > 0.6) {
    performanceLevel = 'LS (Life Safety)';
  }

  return {
    nodes,
    elements,
    seismic: {
      cityName: city.name,
      province: city.province,
      ss: Number((city.ss * input.quakeScale).toFixed(2)),
      s1: Number((city.s1 * input.quakeScale).toFixed(2)),
      Fa: Number(coef.Fa.toFixed(2)),
      Fv: Number(coef.Fv.toFixed(2)),
      Sds: Number(coef.Sds.toFixed(3)),
      Sd1: Number(coef.Sd1.toFixed(3)),
      T0: Number(coef.T0.toFixed(3)),
      Ts: Number(coef.Ts.toFixed(3)),
      kds: coef.kds,
      pgaG: Number(pgaG.toFixed(3)),
      T1,
      Cs: Number(Cs.toFixed(4)),
      totalWeightKn: Number(totalWeightKn.toFixed(1)),
      baseShearVKn: Number(baseShearVKn.toFixed(2)),
      R: system.R,
      Cd: system.Cd,
      Ie: risk.Ie,
    },
    spectrum,
    storyDrifts,
    members,
    reactions,
    timeHistory,
    pushover,
    summary: {
      maxMoment: Math.max(...members.map((m) => m.maxAbsM), 0),
      maxShear: Math.max(...members.map((m) => m.maxAbsV), 0),
      maxColAxial: Math.max(...members.filter((m) => m.type === 'column').map((m) => m.maxCompN), 0),
      maxRoofDriftMm: Number(maxRoofDriftMm.toFixed(2)),
      maxDriftRatioPct: Number(maxDriftRatioPct.toFixed(3)),
      allowableDriftRatioPct: Number(allowableDriftRatioPct.toFixed(2)),
      maxDcr: Number(maxDcr.toFixed(2)),
      peakDynamicDispMm: Number(peakDynamicDispMm.toFixed(2)),
      performanceLevel,
      overallSafe,
    },
  };
}
