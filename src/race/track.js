// Toy-stage figure-8 track: analytic curve + arc-length table. Distances are metres along one lap.
const TA = 36, TW = 6.8;
const lem = t => { const s = Math.sin(t), c = Math.cos(t), d = 1 + s * s; return [TA * c / d, 43.2 * s * c / d]; };
const wrapd = (u, c) => ((u - c + 0.5) % 1 + 1) % 1 - 0.5;
const sm01 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const plat = (u, c, fl, w) => { const d = Math.abs(wrapd(u, c)); return d <= fl ? 1 : d >= w ? 0 : 1 - sm01((d - fl) / (w - fl)); };
const elev = u => 3.5 * plat(u, 0.25, 0.035, 0.10) + 0.8 * plat(u, 0.46, 0, 0.05) + 0.5 * plat(u, 0.9, 0, 0.03);
export function TP(u) {
  u = ((u % 1) + 1) % 1; const p = lem(u * 6.283185307), q = lem((u + 0.0005) * 6.283185307), r = lem((u - 0.0005) * 6.283185307);
  let tx = q[0] - r[0], tz = q[1] - r[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
  return { x: p[0], z: p[1], y: elev(u), tx, tz, lx: tz, lz: -tx, u };
}
export const ZONES = [{ a: 0.12, b: 0.23, k: 'cushion', c: 0xff8fb8 }, { a: 0.53, b: 0.585, k: 'shag', c: 0x59c46a }, { a: 0.70, b: 0.73, k: 'goo', c: 0xa66cff }];
export const zoneAt = u => ZONES.find(z => u >= z.a && u < z.b);
export const GAP = [0.368, 0.378];
export const START_U = 0.04;
export const BOOST_PADS = [0.095, 0.158, 0.355, 0.82, 0.935];
export { TW };

// arc-length table (spacing STEP metres)
const STEP = 0.5, RAW = 4000; const raw = [], cum = [0];
for (let i = 0; i <= RAW; i++) raw.push(TP(i / RAW));
for (let i = 1; i <= RAW; i++) { const a = raw[i - 1], b = raw[i]; cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)); }
export const LAPLEN = cum[RAW];
const N = Math.round(LAPLEN / STEP); export const TABLE = [];
{ let j = 0; for (let i = 0; i < N; i++) { const d = i / N * LAPLEN; while (j < RAW - 1 && cum[j + 1] < d) j++; const f = (d - cum[j]) / ((cum[j + 1] - cum[j]) || 1); const a = raw[j], b = raw[j + 1];
  const tx = a.tx + (b.tx - a.tx) * f, tz = a.tz + (b.tz - a.tz) * f, l = Math.hypot(tx, tz) || 1;
  TABLE.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, tx: tx / l, tz: tz / l, lx: tz / l, lz: -tx / l, u: d / LAPLEN, d }); } }
const out = { x: 0, y: 0, z: 0, tx: 0, tz: 1, lx: 1, lz: 0, u: 0, slope: 0 };
// sample at distance d (wraps). Returns a shared object: copy values if you need to keep them.
export function sampleAt(d) {
  d = ((d % LAPLEN) + LAPLEN) % LAPLEN; const f = d / LAPLEN * N, i = Math.floor(f) % N, k = (i + 1) % N, t = f - Math.floor(f), a = TABLE[i], b = TABLE[k];
  out.x = a.x + (b.x - a.x) * t; out.y = a.y + (b.y - a.y) * t; out.z = a.z + (b.z - a.z) * t; out.tx = a.tx + (b.tx - a.tx) * t; out.tz = a.tz + (b.tz - a.tz) * t;
  const l = Math.hypot(out.tx, out.tz) || 1; out.tx /= l; out.tz /= l; out.lx = out.tz; out.lz = -out.tx; out.u = d / LAPLEN; out.slope = (b.y - a.y) / STEP; return out;
}
export const startDist = START_U * LAPLEN;
export const hasRoad = u => !(u > GAP[0] && u < GAP[1]);
