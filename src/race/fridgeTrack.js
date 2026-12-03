// Frosty Fridge centreline: an oval inside a giant fridge.
// Top glass shelf (high, full grip) -> frosty chute bend down into the freezer (frost) -> freezer run with two icy chicanes (ice)
// -> crisper ramp bend back up (frost). Half-track sections (one side broken off) sit on the OUTSIDE of slippery bends.
import { V3, sm01, finishTable } from './ribbon.js';

export const FRIDGE_CFG = {
  R_END: 55, R_CH: 40, TH_CH: 38 * Math.PI / 180,   // end bends; chicane radius and angle
  Y_TOP: 14, Y_FRZ: 3,                                // top shelf and freezer deck heights
  HW: 8, STEP: 0.5, BANK: 0.12,
  GRIP: { glass: 1, frost: 0.65, ice: 0.35 },
};

export function buildFridgeTable() {
  const C = FRIDGE_CFG, th = C.TH_CH, Rc = C.R_CH, ARC = Math.PI * C.R_END;
  const chicane = [{ t: 'a', R: Rc, ang: th }, { t: 'a', R: Rc, ang: -2 * th }, { t: 'a', R: Rc, ang: th }];
  const frz = [{ t: 'l', n: 15 }, ...chicane, { t: 'l', n: 20 }, ...chicane.map(q => ({ ...q, ang: -q.ang })), { t: 'l', n: 15 }];
  const frzFwd = 50 + 2 * 4 * Rc * Math.sin(th) * 1;   // straights + two chicanes (each moves 4 R sin(th) forward)
  const L1 = frzFwd;
  const segs = [{ t: 'l', n: L1, zone: 'glass' }, { t: 'a', R: C.R_END, ang: -Math.PI, zone: 'frost' }, ...frz.map(q => ({ ...q, zone: 'ice' })), { t: 'a', R: C.R_END, ang: -Math.PI, zone: 'frost' }];
  segs.forEach(q => { if (q.t === 'a') q.n = q.R * Math.abs(q.ang); });
  const evalSeg = (s0, q, d) => {
    if (q.t === 'l') return { x: s0.x + Math.cos(s0.psi) * d, z: s0.z + Math.sin(s0.psi) * d, psi: s0.psi };
    const k = Math.sign(q.ang), dpsi = k * d / q.R, nx = -Math.sin(s0.psi) * k, nz = Math.cos(s0.psi) * k, cx = s0.x + nx * q.R, cz = s0.z + nz * q.R, a1 = Math.atan2(-nz, -nx) + dpsi;
    return { x: cx + Math.cos(a1) * q.R, z: cz + Math.sin(a1) * q.R, psi: s0.psi + dpsi };
  };
  const st = [{ x: -L1 / 2, z: C.R_END, psi: 0, b: 0 }];
  for (let i = 0; i < segs.length; i++) { const e = evalSeg(st[i], segs[i], segs[i].n); st.push({ x: e.x, z: e.z, psi: e.psi, b: st[i].b + segs[i].n }); }
  const BL = st[segs.length].b;
  const segAt = b => { if (b < 0 || b >= BL) b = ((b % BL) + BL) % BL; let i = 0; while (i < segs.length - 1 && b >= st[i + 1].b) i++; return i; };
  const baseAt = b => { if (b < 0 || b >= BL) b = ((b % BL) + BL) % BL; const i = segAt(b); return evalSeg(st[i], segs[i], b - st[i].b); };
  const A1 = st[1].b, A1e = st[2].b, A2 = st[segs.length - 1].b;
  const elev = b => b < A1 ? C.Y_TOP : b < A1e ? C.Y_TOP + (C.Y_FRZ - C.Y_TOP) * sm01((b - A1) / (A1e - A1)) : b < A2 ? C.Y_FRZ : C.Y_FRZ + (C.Y_TOP - C.Y_FRZ) * sm01((b - A2) / (BL - A2));
  const gripAt = b => { const i = segAt(b), g0 = C.GRIP[segs[i].zone], bb = b - st[i].b, pi = (i - 1 + segs.length) % segs.length, ni = (i + 1) % segs.length;
    if (bb < 6) return g0 + (C.GRIP[segs[pi].zone] - g0) * (1 - sm01(bb / 6) ) * 0.5; if (segs[i].n - bb < 6) return g0 + (C.GRIP[segs[ni].zone] - g0) * (1 - sm01((segs[i].n - bb) / 6)) * 0.5; return g0; };
  const raw = [], RB = []; for (let b = 0; b < BL - 1e-6; b += 0.25) { const q = baseAt(b); raw.push({ p: V3(q.x, elev(b), q.z), lp: -1, li: -1, Ua: null }); RB.push(b); }
  const cum = [0]; for (let i = 1; i <= raw.length; i++) { const a = raw[i - 1].p, c = raw[i % raw.length].p; cum.push(cum[i - 1] + Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z)); }
  const dOf = b => cum[Math.round(b / 0.25)];
  const r = finishTable(raw, C), LAP = r.LAPLEN;
  let j = 0; for (const t of r.TABLE) { while (j < raw.length - 1 && cum[j + 1] < t.d) j++; t.b = RB[j]; t.grip = gripAt(RB[j]); t.zone = segs[segAt(RB[j])].zone; }
  // half tracks: middle of the chute bend (broken glass edge) and the middle of each chicane's long bend + the last short bend of each chicane
  const halfs = []; const addHalf = (si, f0, f1, kind) => { const s0 = st[si].b, n = segs[si].n, b0 = s0 + n * f0, b1 = s0 + n * f1, k = Math.sign(segs[si].ang), out = k < 0 ? 1 : -1;   // turning left (k<0 here) slides right
    const hw = C.HW; halfs.push({ a: dOf(b0) / LAP, b: dOf(b1) / LAP, l0: out > 0 ? 0.6 : -hw - 1.5, l1: out > 0 ? hw + 1.5 : -0.6, half: true, safe: -out * hw * 0.45, out, kind }); };
  addHalf(1, 0.35, 0.55, 'glass');
  const iCh1 = 3, iCh2 = 7;   // indices of the long (-2th) bends of each chicane in segs
  addHalf(iCh1, 0.3, 0.7, 'ice'); addHalf(iCh1 + 1, 0.2, 0.8, 'ice'); addHalf(iCh2, 0.3, 0.7, 'ice');
  return { ...r, loops: [], gaps: halfs, levels: C, zones: segs.map((q, i) => ({ zone: q.zone, a: dOf(st[i].b) / LAP, b: dOf(st[i + 1].b === BL ? BL - 0.25 : st[i + 1].b) / LAP })) };
}
