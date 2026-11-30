// Toy-stage figure-8 track: analytic curve + arc-length table. Distances are metres along one lap.
// Long figure-8 with S-bends (about 430 m a lap). Centerline is a lemniscate plus a sinusoidal sideways offset.
const TW = 28;                       // 12 lanes of about 2.3 m
const AX = 94, AZ = 112, AMP = 9, KW = 5, BRIDGE_H = 9;
function base(t) {
  const s = Math.sin(t), c = Math.cos(t), d = 1 + s * s; const x = AX * c / d, z = AZ * s * c / d;
  const e = 1e-4, s2 = Math.sin(t + e), c2 = Math.cos(t + e), d2 = 1 + s2 * s2, s1 = Math.sin(t - e), c1 = Math.cos(t - e), d1 = 1 + s1 * s1;
  let dx = AX * c2 / d2 - AX * c1 / d1, dz = AZ * s2 * c2 / d2 - AZ * s1 * c1 / d1; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  const w = AMP * Math.sin(KW * t); return [x + dz * w, z - dx * w];
}
const wrapd = (u, c) => ((u - c + 0.5) % 1 + 1) % 1 - 0.5;
const sm01 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const plat = (u, c, fl, w) => { const d = Math.abs(wrapd(u, c)); return d <= fl ? 1 : d >= w ? 0 : 1 - sm01((d - fl) / (w - fl)); };
// where the two strands cross: the first is the bridge, the second the underpass
let UC1 = 0.23, UC2 = 0.73;
{ let best = 1e9; for (let i = 0; i <= 120; i++) for (let j = 0; j <= 120; j++) { const u = 0.17 + i * 0.001, v = 0.67 + j * 0.001, a = base(u * 6.283185307), b = base(v * 6.283185307), d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d < best) { best = d; UC1 = u; UC2 = v; } } }
const elev = u => BRIDGE_H * plat(u, UC1, 0.04, 0.125) + 0.9 * plat(u, 0.52, 0, 0.03) + 0.6 * plat(u, 0.90, 0, 0.025);
export function TP(u) {
  u = ((u % 1) + 1) % 1; const p = base(u * 6.283185307), q = base((u + 0.0004) * 6.283185307), r = base((u - 0.0004) * 6.283185307);
  let tx = q[0] - r[0], tz = q[1] - r[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
  return { x: p[0], z: p[1], y: elev(u), tx, tz, lx: -tz, lz: tx, u };
}
export const ZONES = [{ a: 0.47, b: 0.50, k: 'cushion', c: 0xff8fb8 }, { a: 0.64, b: 0.69, k: 'shag', c: 0x59c46a }, { a: 0.775, b: 0.815, k: 'goo', c: 0xa66cff }];
export const zoneAt = u => ZONES.find(z => u >= z.a && u < z.b);
export const GAP = [0.436, 0.4445];
export const START_U = 0.945;
export const BOOST_PADS = [0.975, 0.125, 0.31, 0.425, 0.625, 0.84];
export { TW, UC1, UC2, BRIDGE_H };

// arc-length table (spacing STEP metres)
const STEP = 0.5, RAW = 8000; const raw = [], cum = [0];
for (let i = 0; i <= RAW; i++) raw.push(TP(i / RAW));
for (let i = 1; i <= RAW; i++) { const a = raw[i - 1], b = raw[i]; cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)); }
export const LAPLEN = cum[RAW];
const N = Math.round(LAPLEN / STEP); export const TABLE = [];
{ let j = 0; for (let i = 0; i < N; i++) { const d = i / N * LAPLEN; while (j < RAW - 1 && cum[j + 1] < d) j++; const f = (d - cum[j]) / ((cum[j + 1] - cum[j]) || 1); const a = raw[j], b = raw[j + 1];
  const tx = a.tx + (b.tx - a.tx) * f, tz = a.tz + (b.tz - a.tz) * f, l = Math.hypot(tx, tz) || 1;
  TABLE.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, tx: tx / l, tz: tz / l, lx: -tz / l, lz: tx / l, u: d / LAPLEN, d }); } }
const out = { x: 0, y: 0, z: 0, tx: 0, tz: 1, lx: 1, lz: 0, u: 0, slope: 0 };
// sample at distance d (wraps). Returns a shared object: copy values if you need to keep them.
export function sampleAt(d) {
  d = ((d % LAPLEN) + LAPLEN) % LAPLEN; const f = d / LAPLEN * N, i = Math.floor(f) % N, k = (i + 1) % N, t = f - Math.floor(f), a = TABLE[i], b = TABLE[k];
  out.x = a.x + (b.x - a.x) * t; out.y = a.y + (b.y - a.y) * t; out.z = a.z + (b.z - a.z) * t; out.tx = a.tx + (b.tx - a.tx) * t; out.tz = a.tz + (b.tz - a.tz) * t;
  const l = Math.hypot(out.tx, out.tz) || 1; out.tx /= l; out.tz /= l; out.lx = -out.tz; out.lz = out.tx; out.u = d / LAPLEN; out.slope = (b.y - a.y) / STEP; return out;
}
export const startDist = START_U * LAPLEN;
export const hasRoad = u => !(u > GAP[0] && u < GAP[1]);
