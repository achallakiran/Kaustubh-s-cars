// Shared ribbon builder: turns a raw centreline (points with optional loop frames) into the arc-length road table
// used by sampleAt (position, forward F, up U, right R = F x U, half width, loop progress) plus loop spans.
// Used by the loop track and the gadget track.
export const V3 = (x, y, z) => ({ x, y, z });
export const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
export const len = a => Math.hypot(a.x, a.y, a.z);
export const nrm = a => { const l = len(a) || 1; return V3(a.x / l, a.y / l, a.z / l); };
export const sub = (a, b) => V3(a.x - b.x, a.y - b.y, a.z - b.z);
export const cross = (a, b) => V3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
export const sm01 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export const sm5 = x => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
export const plat = (b, c, fl, w) => { const d = Math.abs(b - c); return d <= fl ? 1 : d >= w ? 0 : 1 - sm01((d - fl) / (w - fl)); };

// raw: [{ p: V3, lp: loop progress or -1, li: loop index or -1, Ua: loop up vector or null }]
// C: { STEP, HW, FLAT (no bank this close to a loop), BANK (max bank, default 0.28), BANKK (bank per curvature, default 14) }
export function finishTable(raw, C) {
  const BANK = C.BANK ?? 0.28, BANKK = C.BANKK ?? 14, FLAT = C.FLAT ?? 16;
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
    if (M[i].lp >= 0 && M[i].Ua) { U = M[i].Ua; } else { const k = sK[i], m = Math.hypot(k.x, k.z), mag = Math.min(BANK, m * BANKK) * (idxL.length ? sm01((distToLoop(i) - FLAT) / 14) : 1); U = nrm(V3((m > 1e-6 ? k.x / m : 0) * mag, 1, (m > 1e-6 ? k.z / m : 0) * mag)); }
    const ud = dot(U, f); U = nrm(V3(U.x - f.x * ud, U.y - f.y * ud, U.z - f.z * ud)); const R = cross(f, U);
    const hw = C.HW;
    const hl = Math.hypot(f.x, f.z) || 1;
    T.push({ x: P[i].x, y: P[i].y, z: P[i].z, tx: f.x / hl, tz: f.z / hl, ty: f.y, fx: f.x, fy: f.y, fz: f.z, ux: U.x, uy: U.y, uz: U.z, lx: R.x, ly: R.y, lz: R.z, hw, lp: M[i].lp, li: M[i].li, u: i / N, d: i * LAPLEN / N });
  }
  const spans = []; { let s = -1, li = -1; for (let i = 0; i <= N; i++) { const v = i < N ? T[i].lp >= 0 : false, id = i < N ? T[i].li : -2; if (v && s < 0) { s = i; li = id; } else if ((!v || id !== li) && s >= 0) { spans.push({ a: s * LAPLEN / N, b: i * LAPLEN / N, li }); s = v ? i : -1; li = id; } } }
  // signed curvature toward the driver's right (kl > 0: the road bends right), smoothed; used for sliding on low-grip surfaces
  { const n = T.length, k = new Float32Array(n); for (let i = 0; i < n; i++) { const a = T[(i - 2 + n) % n], b = T[(i + 2) % n], t = T[i]; k[i] = ((b.fx - a.fx) * t.lx + (b.fy - a.fy) * t.ly + (b.fz - a.fz) * t.lz) / (4 * C.STEP); }
    for (let i = 0; i < n; i++) { let s2 = 0; for (let j = -6; j <= 6; j++) s2 += k[(i + j + n) % n]; T[i].kl = s2 / 13; } }
  return { TABLE: T, LAPLEN, N, spans };
}
