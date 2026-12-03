// Loop-track centreline: a figure-8 plastic toy track with a double loop, a bridge, a single loop and banked lobes.
// The road is a full 3D frame per sample (forward F, up U, right R = F x U), so loops can turn the road upside down.
// Loops are vertical circles (radius LR) with a sideways drift D (road width + gap) so the exit lane runs right beside the entry lane, like the real toy. Free steering stays on the road surface.
import { V3, dot, len, nrm, sub, cross, sm01, sm5, plat, finishTable } from './ribbon.js';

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
  const { TABLE: T, LAPLEN, N, spans } = finishTable(raw, C);
  // loop meta for the scenery (support frames): where each loop starts, its forward/right axes, and its lateral band
  const meta = loops.map(L0 => { const q = baseAt(L0.b), F0 = V3(Math.cos(q.psi), 0, Math.sin(q.psi)), Rt = rightOf(q.psi), lo = Math.min(L0.l0, L0.l0 + L0.sg * C.DRIFT), hi = Math.max(L0.l0, L0.l0 + L0.sg * C.DRIFT);
    return { x: q.x, z: q.z, y: elev(L0.b), F: F0, R: Rt, lo, hi, LR: C.LR, LB: C.LB, HW: C.HW }; });
  return { TABLE: T, LAPLEN, N, spans, loops: meta, bridgeD: null };
}
