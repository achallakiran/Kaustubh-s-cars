// Loop-track centreline: a figure-8 plastic toy track with a double loop, a bridge, a single loop and banked lobes.
// The road is a full 3D frame per sample (forward F, up U, right R = F x U), so loops can turn the road upside down.
// Loops are vertical circles (radius LR) with a sideways drift D (road width + gap) so the exit lane runs right beside the entry lane, like the real toy. Free steering stays on the road surface.
const V3 = (x, y, z) => ({ x, y, z });
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const len = a => Math.hypot(a.x, a.y, a.z);
const nrm = a => { const l = len(a) || 1; return V3(a.x / l, a.y / l, a.z / l); };
const sub = (a, b) => V3(a.x - b.x, a.y - b.y, a.z - b.z);
const cross = (a, b) => V3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const sm01 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const sm5 = x => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); };   // smootherstep: keeps the climbing and falling halves of a loop further apart
const plat = (b, c, fl, w) => { const d = Math.abs(b - c); return d <= fl ? 1 : d >= w ? 0 : 1 - sm01((d - fl) / (w - fl)); };

export const LOOP_CFG = {
  L: 180, get R() { return this.L / (2 * Math.sqrt(3)); },   // straight length; lobe radius follows so the figure-8 closes (L/2 = R tan 60)
  LR: 9.5, LB: 26, DRIFT: 17.5, // loop radius, forward ground length used by a loop, sideways drift (road width + 4.5 m gap)
  HW: 6.5,                     // half road width, the same everywhere (no funnels)
  BASE_Y: 2.6, BRIDGE: 8.4,    // deck height above the toy-room floor, extra height of the bridge
  KEEP: 38, BSHIFT: 14,                    // loops stay this far (along the straight) from the figure-8 crossing
  RELAX: 64, FLAT: 16,         // sideways S-curve length after the single loop; no banking this close to a loop
  STEP: 0.5,
};

export function buildLoopTable() {
  const C = LOOP_CFG, TAU = Math.PI * 2, ARC = C.R * (240 * Math.PI / 180);
  // base figure-8: straight, 240 deg arc one way, straight, 240 deg arc the other way
  const segs = [{ t: 'l', n: C.L }, { t: 'a', n: ARC, k: -1 }, { t: 'l', n: C.L }, { t: 'a', n: ARC, k: 1 }];
  const BL = segs.reduce((s, q) => s + q.n, 0);
  const psi0 = 30 * Math.PI / 180;
  // start so the first straight's midpoint is the origin (crossing at the middle)
  let sx = -Math.cos(psi0) * C.L / 2, sz = -Math.sin(psi0) * C.L / 2;
  const segStart = [{ x: sx, z: sz, psi: psi0, b: 0 }];
  const evalSeg = (s0, q, d) => {
    if (q.t === 'l') return { x: s0.x + Math.cos(s0.psi) * d, z: s0.z + Math.sin(s0.psi) * d, psi: s0.psi };
    const k = q.k, dpsi = k * d / C.R, nx = -Math.sin(s0.psi) * k, nz = Math.cos(s0.psi) * k, cx = s0.x + nx * C.R, cz = s0.z + nz * C.R, a0 = Math.atan2(-nz, -nx), a1 = a0 + dpsi;
    return { x: cx + Math.cos(a1) * C.R, z: cz + Math.sin(a1) * C.R, psi: s0.psi + dpsi };
  };
  for (let i = 0; i < 3; i++) { const e = evalSeg(segStart[i], segs[i], segs[i].n); segStart.push({ x: e.x, z: e.z, psi: e.psi, b: segStart[i].b + segs[i].n }); }
  function baseAt(b) {
    if (b < 0 || b >= BL) b = ((b % BL) + BL) % BL; let i = 0; while (i < 3 && b >= segStart[i + 1].b) i++; return evalSeg(segStart[i], segs[i], b - segStart[i].b);
  }
  // Loops: a spaced pair on straight 1 either side of the crossing (A drifts right, the lane runs under the bridge, B drifts back),
  // and a single loop on straight 2 after the bridge ramp (followed by a gentle S-curve back to the centre line).
  const S2 = C.L + ARC, X1 = C.L / 2, X2 = S2 + C.L / 2;
  const bridgeC = X2 + C.BSHIFT;   // the run between the paired loops sits DRIFT to the side, so the crossing moves along straight 2
  const loops = [{ b: X1 - C.KEEP - C.LB, l0: 0, sg: 1 }, { b: X1 + C.KEEP, l0: C.DRIFT, sg: -1 }, { b: bridgeC + 46, l0: 0, sg: 1 }];
  const elev = b => C.BASE_Y + C.BRIDGE * plat(b, bridgeC, 14, 44);
  // lateral offset (to the driver's right) for the non-loop parts
  const lam = b => {
    if (b < 0 || b >= BL) b = ((b % BL) + BL) % BL;   // wrap only when needed: (b + BL) % BL loses precision at loop ends
    if (b >= loops[0].b + C.LB && b < loops[1].b) return C.DRIFT;                 // run between the pair
    const e = loops[2].b + C.LB; if (b >= e && b < e + C.RELAX) return C.DRIFT * (1 - sm01((b - e) / C.RELAX));
    return 0;
  };
  const rightOf = psi => V3(-Math.sin(psi), 0, Math.cos(psi));   // F x Up with F = (cos, 0, sin)
  const raw = [];
  const pushNon = b => { const q = baseAt(b), r = rightOf(q.psi), L = lam(b), y = elev(b); raw.push({ p: V3(q.x + r.x * L, y, q.z + r.z * L), lp: -1, li: -1, Ua: null }); };
  let b = 0; const STEPR = 0.25;
  while (b < BL - 1e-6) {
    const lp = loops.findIndex(l => Math.abs(b - l.b) < 1e-6 || (b <= l.b && b + STEPR > l.b));
    const L0 = lp >= 0 ? loops[lp] : null;
    if (L0 && b <= L0.b) {
      const q = baseAt(L0.b), F0 = V3(Math.cos(q.psi), 0, Math.sin(q.psi)), Rt = rightOf(q.psi), y0 = elev(L0.b), l0 = L0.l0, NS = 420, c = C.LB / TAU;
      for (let k = 0; k < NS; k++) {
        const th = k / NS * TAU, fw = C.LR * Math.sin(th) + c * th, hh = C.LR * (1 - Math.cos(th)), lat = l0 + L0.sg * C.DRIFT * sm5(th / TAU);
        const nx = -Math.sin(th), ny = Math.cos(th);
        const Ua = nrm(V3(F0.x * nx, ny, F0.z * nx));
        raw.push({ p: V3(q.x + F0.x * fw + Rt.x * lat, y0 + hh, q.z + F0.z * fw + Rt.z * lat), lp: th / TAU, li: lp, Ua });
      }
      b = L0.b + C.LB; continue;
    }
    pushNon(b); b += STEPR;
  }
  // arc-length resample to STEP
  const n0 = raw.length, cum = [0]; for (let i = 1; i <= n0; i++) cum.push(cum[i - 1] + len(sub(raw[i % n0].p, raw[i - 1].p)));
  const LAPLEN = cum[n0], N = Math.round(LAPLEN / C.STEP), P = [], M = []; let j = 0;
  for (let i = 0; i < N; i++) {
    const d = i / N * LAPLEN; while (j < n0 - 1 && cum[j + 1] < d) j++; const f = (d - cum[j]) / ((cum[j + 1] - cum[j]) || 1), a = raw[j], c2 = raw[(j + 1) % n0];
    P.push(V3(a.p.x + (c2.p.x - a.p.x) * f, a.p.y + (c2.p.y - a.p.y) * f, a.p.z + (c2.p.z - a.p.z) * f));
    const near = f < 0.5 ? a : c2; let Ua = null; if (near.lp >= 0) { const o = near === a ? c2 : a; Ua = a.Ua && c2.Ua ? nrm(V3(a.Ua.x + (c2.Ua.x - a.Ua.x) * f, a.Ua.y + (c2.Ua.y - a.Ua.y) * f, a.Ua.z + (c2.Ua.z - a.Ua.z) * f)) : near.Ua; }
    M.push({ lp: near.lp, li: near.li, Ua });
  }
  // forward vectors, curvature for banking (smoothed), frames
  const F = P.map((_, i) => nrm(sub(P[(i + 1) % N], P[(i - 1 + N) % N])));
  const kap = F.map((_, i) => { const a = F[(i + 1) % N], bb = F[(i - 1 + N) % N]; return V3((a.x - bb.x) / (2 * C.STEP), 0, (a.z - bb.z) / (2 * C.STEP)); });
  const sK = kap.map((_, i) => { let x = 0, z = 0; for (let k = -6; k <= 6; k++) { const q = kap[(i + k + N) % N]; x += q.x; z += q.z; } return V3(x / 13, 0, z / 13); });
  // loop spans in table index (for width easing)
  const inLoop = M.map(m => m.lp >= 0); const idxL = []; inLoop.forEach((v, i) => { if (v) idxL.push(i); });
  const distToLoop = i => { let best = 1e9; for (const q of idxL) { const dd = Math.min(Math.abs(q - i), N - Math.abs(q - i)); if (dd < best) best = dd; } return best * C.STEP; };
  const T = [];
  for (let i = 0; i < N; i++) {
    const f = F[i]; let U;
    if (M[i].lp >= 0 && M[i].Ua) { U = M[i].Ua; } else { const k = sK[i], m = Math.hypot(k.x, k.z), mag = Math.min(0.28, m * 14) * sm01((distToLoop(i) - C.FLAT) / 14); U = nrm(V3((m > 1e-6 ? k.x / m : 0) * mag, 1, (m > 1e-6 ? k.z / m : 0) * mag)); }
    const ud = dot(U, f); U = nrm(V3(U.x - f.x * ud, U.y - f.y * ud, U.z - f.z * ud)); const R = cross(f, U);
    const hw = C.HW;
    const hl = Math.hypot(f.x, f.z) || 1;
    T.push({ x: P[i].x, y: P[i].y, z: P[i].z, tx: f.x / hl, tz: f.z / hl, ty: f.y, fx: f.x, fy: f.y, fz: f.z, ux: U.x, uy: U.y, uz: U.z, lx: R.x, ly: R.y, lz: R.z, hw, lp: M[i].lp, li: M[i].li, u: i / N, d: i * LAPLEN / N });
  }
  const spans = []; { let s = -1, li = -1; for (let i = 0; i <= N; i++) { const v = i < N ? T[i].lp >= 0 : false, id = i < N ? T[i].li : -2; if (v && s < 0) { s = i; li = id; } else if ((!v || id !== li) && s >= 0) { spans.push({ a: s * LAPLEN / N, b: i * LAPLEN / N, li }); s = v ? i : -1; li = id; } } }
  // loop meta for the scenery (support frames): where each loop starts, its forward/right axes, and its lateral band
  const meta = loops.map(L0 => { const q = baseAt(L0.b), F0 = V3(Math.cos(q.psi), 0, Math.sin(q.psi)), Rt = rightOf(q.psi), lo = Math.min(L0.l0, L0.l0 + L0.sg * C.DRIFT), hi = Math.max(L0.l0, L0.l0 + L0.sg * C.DRIFT);
    return { x: q.x, z: q.z, y: elev(L0.b), F: F0, R: Rt, lo, hi, LR: C.LR, LB: C.LB, HW: C.HW }; });
  return { TABLE: T, LAPLEN, N, spans, loops: meta, bridgeD: null };
}
