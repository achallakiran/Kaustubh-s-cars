// Sofa Hills centreline: an oval that climbs three levels of a giant sofa and slides back down.
// Seat (low, wide, pillowy bumps) -> cushion climb 1 -> armrest (higher, narrower) -> cushion climb 2 -> backrest top (highest)
// -> long blanket slide back to the seat. Each climb is a gap with a higher far side; bounce cushions cover part of the width.
import { V3, sm01, finishTable } from './ribbon.js';

export const SOFA_CFG = {
  L: 230, R: 56,                   // oval: straight length, end radius
  Y_SEAT: 4, Y_ARM: 12, Y_BACK: 21, // deck heights of the three levels
  HW_SEAT: 9, HW_UP: 7.5,          // half widths: wide seat, narrower armrest and backrest
  GAP: 9,                          // gap length at each climb
  STEP: 0.5, BANK: 0.16, HW: 9,
};

export function buildSofaTable() {
  const C = SOFA_CFG, ARC = Math.PI * C.R;
  const segs = [{ t: 'l', n: C.L }, { t: 'a', n: ARC }, { t: 'l', n: C.L }, { t: 'a', n: ARC }];
  const BL = segs.reduce((s, q) => s + q.n, 0);
  const segStart = [{ x: -C.L / 2, z: C.R, psi: 0, b: 0 }];
  const evalSeg = (s0, q, d) => {
    if (q.t === 'l') return { x: s0.x + Math.cos(s0.psi) * d, z: s0.z + Math.sin(s0.psi) * d, psi: s0.psi };
    const k = -1, dpsi = k * d / C.R, nx = -Math.sin(s0.psi) * k, nz = Math.cos(s0.psi) * k, cx = s0.x + nx * C.R, cz = s0.z + nz * C.R, a1 = Math.atan2(-nz, -nx) + dpsi;
    return { x: cx + Math.cos(a1) * C.R, z: cz + Math.sin(a1) * C.R, psi: s0.psi + dpsi };
  };
  for (let i = 0; i < 3; i++) { const e = evalSeg(segStart[i], segs[i], segs[i].n); segStart.push({ x: e.x, z: e.z, psi: e.psi, b: segStart[i].b + segs[i].n }); }
  const baseAt = b => { if (b < 0 || b >= BL) b = ((b % BL) + BL) % BL; let i = 0; while (i < 3 && b >= segStart[i + 1].b) i++; return evalSeg(segStart[i], segs[i], b - segStart[i].b); };
  // climbs (in base metres) and the slide
  const G1 = 150, G2 = C.L + ARC + 22, S0 = C.L + ARC + 150, S1 = C.L + ARC + C.L + ARC * 0.75;
  const step = (b, g, h) => b <= g ? 0 : b >= g + C.GAP ? h : h * sm01((b - g - C.GAP * 0.25) / (C.GAP * 0.5));   // the height jump happens inside the gap
  const bumps = b => (b < G1 - 30 || b > S1 + 10) ? 0.75 * Math.sin(b * Math.PI * 2 / 26) * Math.min(1, Math.min(Math.abs(b - (G1 - 30)), Math.abs(b - (S1 + 10))) / 15) : 0;   // pillowy bumps on the seat
  const elev = b => {
    if (b >= S0) { const f = sm01((b - S0) / (S1 - S0)); return C.Y_BACK + (C.Y_SEAT - C.Y_BACK) * f + bumps(b); }
    return C.Y_SEAT + step(b, G1, C.Y_ARM - C.Y_SEAT) + step(b, G2, C.Y_BACK - C.Y_ARM) + bumps(b);
  };
  const hwAt = b => b < G1 + C.GAP * 0.5 ? C.HW_SEAT : b < S0 ? C.HW_UP : C.HW_UP + (C.HW_SEAT - C.HW_UP) * sm01((b - S0) / (S1 - S0));
  const lam = b => b < G1 - 20 ? 5 * Math.sin(b / (G1 - 20) * Math.PI * 2) : 0;   // a gentle S on the first seat straight
  const raw = [], RB = [];
  for (let b = 0; b < BL - 1e-6; b += 0.25) { const q = baseAt(b), L = lam(b); raw.push({ p: V3(q.x - Math.sin(q.psi) * L, elev(b), q.z + Math.cos(q.psi) * L), lp: -1, li: -1, Ua: null }); RB.push(b); }
  // cumulative distance along raw (same rule as finishTable) so base metres map to lap metres
  const cum = [0]; for (let i = 1; i <= raw.length; i++) { const a = raw[i - 1].p, c = raw[i % raw.length].p; cum.push(cum[i - 1] + Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z)); }
  const dOf = b => cum[Math.round(b / 0.25)];
  const r = finishTable(raw, C), LAP = r.LAPLEN;
  // widths per level
  let j = 0; for (const t of r.TABLE) { while (j < raw.length - 1 && cum[j + 1] < t.d) j++; t.hw = hwAt(RB[j]); t.b = RB[j]; }
  // gaps: climb 1 has one cushion on the right half; climb 2 has two cushions with a gap in the middle
  const gA1 = dOf(G1), gB1 = dOf(G1 + C.GAP), gA2 = dOf(G2), gB2 = dOf(G2 + C.GAP);
  const gaps = [
    { a: gA1 / LAP, b: gB1 / LAP, l0: 0.8, l1: C.HW_SEAT - 1.0, k: 'cushion', vy: 28, up: C.Y_ARM - C.Y_SEAT },
    { a: gA2 / LAP, b: gB2 / LAP, l0: -C.HW_UP + 1.0, l1: -2.0, k: 'cushion', vy: 29, up: C.Y_BACK - C.Y_ARM },
    { a: gA2 / LAP, b: gB2 / LAP, l0: 2.0, l1: C.HW_UP - 1.0, k: 'cushion', vy: 29, up: C.Y_BACK - C.Y_ARM },
  ];
  return { ...r, loops: [], gaps, slide: [dOf(S0) / LAP, dOf(S1) / LAP], levels: C };
}
