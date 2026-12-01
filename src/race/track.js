// Toy-stage figure-8 track: analytic curve + arc-length table. Distances are metres along one lap.
// Long figure-8 with S-bends (about 430 m a lap). Centerline is a lemniscate plus a sinusoidal sideways offset.
const wrapd = (u, c) => ((u - c + 0.5) % 1 + 1) % 1 - 0.5;
const sm01 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const plat = (u, c, fl, w) => { const d = Math.abs(wrapd(u, c)); return d <= fl ? 1 : d >= w ? 0 : 1 - sm01((d - fl) / (w - fl)); };
export const TW = 28;                       // 12 lanes of about 2.3 m
const TAU = 6.283185307;
/* ---------- per-stage configuration ---------- */
const AX = 94, AZ = 112, AMP = 9, KW = 5;
function toyBase(t) {
  const s = Math.sin(t), c = Math.cos(t), d = 1 + s * s; const x = AX * c / d, z = AZ * s * c / d;
  const e = 1e-4, s2 = Math.sin(t + e), c2 = Math.cos(t + e), d2 = 1 + s2 * s2, s1 = Math.sin(t - e), c1 = Math.cos(t - e), d1 = 1 + s1 * s1;
  let dx = AX * c2 / d2 - AX * c1 / d1, dz = AZ * s2 * c2 / d2 - AZ * s1 * c1 / d1; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  const w = AMP * Math.sin(KW * t); return [x + dz * w, z - dx * w];
}
// Dino Mat: a fat prehistoric loop around the volcano (no crossings)
function dinoBase(t) { const R = 86 * (1 + 0.17 * Math.cos(2 * t + 0.5) + 0.08 * Math.sin(3 * t + 1.0)); return [1.3 * R * Math.cos(t), 0.98 * R * Math.sin(t)]; }
const CFG = {
  toy: {
    base: toyBase, bridge: 9, start: 0.945, pads: [0.975, 0.125, 0.31, 0.425, 0.625, 0.84], gap: [0.436, 0.4445],
    zones: [{ a: 0.47, b: 0.50, k: 'cushion', c: 0xff8fb8 }, { a: 0.64, b: 0.69, k: 'shag', c: 0x59c46a }, { a: 0.775, b: 0.815, k: 'goo', c: 0xa66cff }],
    haz: { ball: [0.06, 0.15, 0.34, 0.585, 0.73], pop: [0.105, 0.39, 0.555, 0.82], duck: [0.03, 0.30, 0.60], drum: [0.12, 0.62], box: [0.07, 0.36, 0.58, 0.86], baby: false, boulder: false },
    elev: u => BRIDGE_H() * plat(u, UC1, 0.04, 0.125) + 0.9 * plat(u, 0.52, 0, 0.03) + 0.6 * plat(u, 0.90, 0, 0.025),
  },
  dino: {
    base: dinoBase, bridge: 0, start: 0.965, pads: [0.99, 0.10, 0.24, 0.43, 0.60, 0.84], gap: [2, 3],
    zones: [{ a: 0.30, b: 0.355, k: 'shag', c: 0xe9c777 }, { a: 0.70, b: 0.75, k: 'goo', c: 0x4a3a52 }],
    haz: { ball: [], pop: [], duck: [0.05, 0.47, 0.66], drum: [0.16, 0.56, 0.89], box: [0.08, 0.27, 0.51, 0.79], baby: true, boulder: true },
    elev: u => 3.2 * plat(u, 0.18, 0.025, 0.08) + 2.0 * plat(u, 0.52, 0.02, 0.06) + 0.7 * plat(u, 0.90, 0, 0.03),
  },
};
let cur = CFG.toy; const BRIDGE_H = () => cur.bridge;
export let UC1 = 0.23, UC2 = 0.73, ZONES, GAP, START_U, BOOST_PADS, HAZ, LAPLEN, TABLE, startDist, STEP = 0.5, N = 1, bridgeH = 9;
export { bridgeH as BRIDGE_H };
export function TP(u) {
  u = ((u % 1) + 1) % 1; const f = cur.base, p = f(u * TAU), q = f((u + 0.0004) * TAU), r = f((u - 0.0004) * TAU);
  let tx = q[0] - r[0], tz = q[1] - r[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
  return { x: p[0], z: p[1], y: cur.elev(u), tx, tz, lx: -tz, lz: tx, u };
}
export const zoneAt = u => ZONES.find(z => u >= z.a && u < z.b);
export const hasRoad = u => !(u > GAP[0] && u < GAP[1]);
const out = { x: 0, y: 0, z: 0, tx: 0, tz: 1, lx: 1, lz: 0, u: 0, slope: 0 };
// sample at distance d (wraps). Returns a shared object: copy values if you need to keep them.
export function sampleAt(d) {
  d = ((d % LAPLEN) + LAPLEN) % LAPLEN; const f = d / LAPLEN * N, i = Math.floor(f) % N, k = (i + 1) % N, t = f - Math.floor(f), a = TABLE[i], b = TABLE[k];
  out.x = a.x + (b.x - a.x) * t; out.y = a.y + (b.y - a.y) * t; out.z = a.z + (b.z - a.z) * t; out.tx = a.tx + (b.tx - a.tx) * t; out.tz = a.tz + (b.tz - a.tz) * t;
  const l = Math.hypot(out.tx, out.tz) || 1; out.tx /= l; out.tz /= l; out.lx = -out.tz; out.lz = out.tx; out.u = d / LAPLEN; out.slope = (b.y - a.y) / STEP; return out;
}
/* Select the stage's track. Rebuilds the arc-length table; all exports above are live bindings. */
export function setTrack(id) {
  cur = CFG[id] || CFG.toy; bridgeH = cur.bridge; ZONES = cur.zones; GAP = cur.gap; START_U = cur.start; BOOST_PADS = cur.pads; HAZ = cur.haz;
  if (id !== 'dino') { let best = 1e9; for (let i = 0; i <= 120; i++) for (let j = 0; j <= 120; j++) { const u = 0.17 + i * 0.001, v = 0.67 + j * 0.001, a = cur.base(u * TAU), b = cur.base(v * TAU), d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d < best) { best = d; UC1 = u; UC2 = v; } } }
  const RAW = 8000, raw = [], cum = [0]; for (let i = 0; i <= RAW; i++) raw.push(TP(i / RAW));
  for (let i = 1; i <= RAW; i++) { const a = raw[i - 1], b = raw[i]; cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)); }
  LAPLEN = cum[RAW]; N = Math.round(LAPLEN / STEP); const T = []; let j = 0;
  for (let i = 0; i < N; i++) { const d = i / N * LAPLEN; while (j < RAW - 1 && cum[j + 1] < d) j++; const f = (d - cum[j]) / ((cum[j + 1] - cum[j]) || 1); const a = raw[j], b = raw[j + 1];
    const tx = a.tx + (b.tx - a.tx) * f, tz = a.tz + (b.tz - a.tz) * f, l = Math.hypot(tx, tz) || 1;
    T.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, tx: tx / l, tz: tz / l, lx: -tz / l, lz: tx / l, u: d / LAPLEN, d }); }
  TABLE = T; startDist = START_U * LAPLEN;
}
setTrack('toy');
