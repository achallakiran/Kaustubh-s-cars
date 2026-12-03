// Gadget Grid centreline: a wide neon figure-8 whose crossing sits right under the giant TV tower at the origin.
// Straight 1 runs along the floor between the TV legs; straight 2 climbs over it on a cable bridge. One hump on the first lobe.
import { V3, plat, finishTable } from './ribbon.js';

export const GADGET_CFG = {
  L: 200, get R() { return this.L / (2 * Math.sqrt(3)); },   // straight length; lobe radius follows so the figure-8 closes
  HW: 9,                        // half road width: 18 m, room for plug-pup lunges and lane choice
  BASE_Y: 1.2, BRIDGE: 10,      // deck height above the circuit-board floor, extra height of the bridge
  HUMP: 3.2,                    // a hump in the middle of the first lobe
  STEP: 0.5, BANK: 0.22,
};

export function buildGadgetTable() {
  const C = GADGET_CFG, ARC = C.R * (240 * Math.PI / 180);
  const segs = [{ t: 'l', n: C.L }, { t: 'a', n: ARC, k: -1 }, { t: 'l', n: C.L }, { t: 'a', n: ARC, k: 1 }];
  const BL = segs.reduce((s, q) => s + q.n, 0), psi0 = 30 * Math.PI / 180;
  const segStart = [{ x: -Math.cos(psi0) * C.L / 2, z: -Math.sin(psi0) * C.L / 2, psi: psi0, b: 0 }];
  const evalSeg = (s0, q, d) => {
    if (q.t === 'l') return { x: s0.x + Math.cos(s0.psi) * d, z: s0.z + Math.sin(s0.psi) * d, psi: s0.psi };
    const k = q.k, dpsi = k * d / C.R, nx = -Math.sin(s0.psi) * k, nz = Math.cos(s0.psi) * k, cx = s0.x + nx * C.R, cz = s0.z + nz * C.R, a1 = Math.atan2(-nz, -nx) + dpsi;
    return { x: cx + Math.cos(a1) * C.R, z: cz + Math.sin(a1) * C.R, psi: s0.psi + dpsi };
  };
  for (let i = 0; i < 3; i++) { const e = evalSeg(segStart[i], segs[i], segs[i].n); segStart.push({ x: e.x, z: e.z, psi: e.psi, b: segStart[i].b + segs[i].n }); }
  const baseAt = b => { if (b < 0 || b >= BL) b = ((b % BL) + BL) % BL; let i = 0; while (i < 3 && b >= segStart[i + 1].b) i++; return evalSeg(segStart[i], segs[i], b - segStart[i].b); };
  const X2 = C.L + ARC + C.L / 2, A1 = C.L + ARC / 2;
  const elev = b => C.BASE_Y + C.BRIDGE * plat(b, X2, 16, 56) + C.HUMP * plat(b, A1, 6, 40);
  const raw = []; for (let b = 0; b < BL - 1e-6; b += 0.25) { const q = baseAt(b); raw.push({ p: V3(q.x, elev(b), q.z), lp: -1, li: -1, Ua: null }); }
  const r = finishTable(raw, C);
  return { ...r, loops: [], tv: { x: 0, z: 0 }, crossD: [C.L / 2, X2], bridgeY: C.BASE_Y + C.BRIDGE };
}
