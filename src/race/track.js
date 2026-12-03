// Toy-stage figure-8 track: analytic curve + arc-length table. Distances are metres along one lap.
// Long figure-8 with S-bends (about 430 m a lap). Centerline is a lemniscate plus a sinusoidal sideways offset.
import { buildLoopTable } from './loopTrack.js';
import { buildGadgetTable } from './gadgetTrack.js';
import { buildSofaTable } from './sofaTrack.js';
import { buildFridgeTable } from './fridgeTrack.js';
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
// Dino Island: a loop hugging the volcano (volcano sits at the origin, sea to the east (+x), forest to the west)
function dinoBase(t) { const R = 84 + 14 * Math.cos(2 * t + 0.5) + 9 * Math.sin(3 * t + 1.0); return [1.22 * R * Math.cos(t), 0.95 * R * Math.sin(t)]; }
const DGAP = [0.20, 0.47, 0.74];
const dBump = (u, c) => { const d = wrapd(u, c) / 0.0095; return Math.exp(-d * d); };
const dElev = u => { let h = 3.6 + 1.5 * Math.sin(6.2832 * 3 * u + 0.7) + 1.0 * Math.sin(6.2832 * 5 * u + 2.0); for (const c of [0.07, 0.35, 0.60, 0.86]) h += 1.9 * dBump(u, c);
  let F = plat(u, 0.965, 0.02, 0.06); for (const c of DGAP) F = Math.max(F, plat(u, c, 0.02, 0.055)); return 3.6 + (h - 3.6) * (1 - F); };
const CFG = {
  toy: {
    base: toyBase, bridge: 9, start: 0.945, pads: [0.975, 0.125, 0.31, 0.425, 0.625, 0.84], gaps: [],
    zones: [{ a: 0.47, b: 0.50, k: 'cushion', c: 0xff8fb8 }, { a: 0.64, b: 0.69, k: 'shag', c: 0x59c46a }, { a: 0.775, b: 0.815, k: 'goo', c: 0xa66cff }],
    haz: { ball: [0.06, 0.15, 0.34, 0.585, 0.73], pop: [0.105, 0.39, 0.555, 0.82], duck: [0.03, 0.30, 0.60], drum: [0.12, 0.62], box: [0.07, 0.36, 0.58, 0.86], baby: false, boulder: false },
    elev: u => BRIDGE_H() * plat(u, UC1, 0.04, 0.125) + 0.9 * plat(u, 0.52, 0, 0.03) + 0.6 * plat(u, 0.90, 0, 0.025),
  },
  dino: {
    base: dinoBase, bridge: 0, start: 0.965, pads: [0.99, 0.12, 0.29, 0.55, 0.66, 0.85],
    gaps: [{ c: DGAP[0], w: 6.6, l0: 1.0, l1: 12.6 }, { c: DGAP[1], w: 6.6, l0: -12.6, l1: -1.0 }, { c: DGAP[2], w: 6.6, l0: 1.0, l1: 12.6 }],
    zones: [{ a: 0.31, b: 0.37, k: 'shag', c: 0xe9c777 }, { a: 0.58, b: 0.63, k: 'goo', c: 0x4a3a52 }],
    haz: { ball: [], pop: [], duck: [0.04, 0.34, 0.66], drum: [0.24, 0.50, 0.77], box: [0.08, 0.27, 0.52, 0.80], baby: true, boulder: true },
    elev: dElev,
  },
};
CFG.loop = { custom: true, build: buildLoopTable, base: null, bridge: 0, start: 0.955, pads: [], gaps: [], zones: [], laps: 3,
  haz: { ball: [], pop: [], duck: [], drum: [], box: [0.30, 0.45, 0.58, 0.88, 0.95], baby: false, boulder: false }, elev: () => 0 };
CFG.gadgets = { custom: true, build: buildGadgetTable, base: null, bridge: 0, start: 0.955, pads: [0.06, 0.30, 0.515, 0.80], gaps: [], zones: [], laps: 3,
  haz: { ball: [], pop: [], duck: [], drum: [], box: [0.17, 0.42, 0.66, 0.90], baby: false, boulder: false }, elev: () => 0 };
CFG.sofa = { custom: true, build: buildSofaTable, base: null, bridge: 0, start: 0.975, pads: [0.10, 0.36, 0.62, 0.76], gaps: [], zones: [], laps: 3,
  haz: { ball: [], pop: [], duck: [], drum: [], box: [0.05, 0.27, 0.58, 0.83], baby: false, boulder: false }, elev: () => 0 };
CFG.fridge = { custom: true, build: buildFridgeTable, base: null, bridge: 0, start: 0.965, pads: [0.08, 0.22, 0.88], gaps: [], zones: [], laps: 3,
  haz: { ball: [], pop: [], duck: [], drum: [], box: [0.12, 0.45, 0.74, 0.93], baby: false, boulder: false }, elev: () => 0 };
let cur = CFG.toy; const BRIDGE_H = () => cur.bridge;
export let FRAMED = false, SPANS = [], LOOPS = [], EXTRA = {};
export let UC1 = 0.23, UC2 = 0.73, ZONES, GAP, GAPS = [], START_U, BOOST_PADS, HAZ, LAPLEN, TABLE, startDist, STEP = 0.5, N = 1, bridgeH = 9;
export { bridgeH as BRIDGE_H };
export function TP(u) {
  u = ((u % 1) + 1) % 1; const f = cur.base, p = f(u * TAU), q = f((u + 0.0004) * TAU), r = f((u - 0.0004) * TAU);
  let tx = q[0] - r[0], tz = q[1] - r[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
  return { x: p[0], z: p[1], y: cur.elev(u), tx, tz, lx: -tz, lz: tx, u };
}
export const zoneAt = u => ZONES.find(z => u >= z.a && u < z.b);
export const hasRoad = (u, lat) => { for (const g of GAPS) if (u > g.a && u < g.b && (!g.half || lat == null || (lat >= g.l0 && lat <= g.l1))) return false; return true; };   // half gaps: only the band [l0, l1] is missing
const out = { x: 0, y: 0, z: 0, tx: 0, tz: 1, lx: 1, lz: 0, u: 0, slope: 0 };
// sample at distance d (wraps). Returns a shared object: copy values if you need to keep them.
export function sampleAt(d) {
  d = ((d % LAPLEN) + LAPLEN) % LAPLEN; const f = d / LAPLEN * N, i = Math.floor(f) % N, k = (i + 1) % N, t = f - Math.floor(f), a = TABLE[i], b = TABLE[k];
  out.x = a.x + (b.x - a.x) * t; out.y = a.y + (b.y - a.y) * t; out.z = a.z + (b.z - a.z) * t; out.tx = a.tx + (b.tx - a.tx) * t; out.tz = a.tz + (b.tz - a.tz) * t;
  const l = Math.hypot(out.tx, out.tz) || 1; out.tx /= l; out.tz /= l; out.lx = -out.tz; out.lz = out.tx; out.u = d / LAPLEN; out.slope = (b.y - a.y) / STEP;
  if (FRAMED) { const L = (k) => a[k] + (b[k] - a[k]) * t; out.ux = L('ux'); out.uy = L('uy'); out.uz = L('uz'); out.lx = L('lx'); out.ly = L('ly'); out.lz = L('lz'); out.fx = L('fx'); out.fy = L('fy'); out.fz = L('fz'); out.hw = L('hw'); out.lp = t < 0.5 ? a.lp : b.lp;
    let m = Math.hypot(out.lx, out.ly, out.lz) || 1; out.lx /= m; out.ly /= m; out.lz /= m; m = Math.hypot(out.ux, out.uy, out.uz) || 1; out.ux /= m; out.uy /= m; out.uz /= m; m = Math.hypot(out.fx, out.fy, out.fz) || 1; out.fx /= m; out.fy /= m; out.fz /= m;
    out.slope = out.lp >= 0 ? 0 : out.fy; }
  else { out.ux = 0; out.uy = 1; out.uz = 0; out.ly = 0; out.hw = TW / 2; out.lp = -1; out.fx = out.tx; out.fy = 0; out.fz = out.tz; }
  return out;
}
/* Select the stage's track. Rebuilds the arc-length table; all exports above are live bindings. */
export function setTrack(id) {
  cur = CFG[id] || CFG.toy; bridgeH = cur.bridge; ZONES = cur.zones; START_U = cur.start; BOOST_PADS = cur.pads; HAZ = cur.haz;
  if (cur.custom) {
    const r = cur.build(); FRAMED = true; TABLE = r.TABLE; LAPLEN = r.LAPLEN; N = r.N; SPANS = r.spans; LOOPS = r.loops; EXTRA = r; startDist = START_U * LAPLEN;
    BOOST_PADS = cur.pads.length ? cur.pads : [...r.spans.map(sp => (((sp.a - 18) % LAPLEN) + LAPLEN) % LAPLEN / LAPLEN), 0.50, 0.80]; ZONES = []; GAPS = (r.gaps || []).map(g => ({ ...g })); GAP = GAPS.length ? [GAPS[0].a, GAPS[0].b] : [2, 3]; return;
  }
  FRAMED = false; SPANS = [];
  if (id !== 'dino') { let best = 1e9; for (let i = 0; i <= 120; i++) for (let j = 0; j <= 120; j++) { const u = 0.17 + i * 0.001, v = 0.67 + j * 0.001, a = cur.base(u * TAU), b = cur.base(v * TAU), d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d < best) { best = d; UC1 = u; UC2 = v; } } }
  const RAW = 8000, raw = [], cum = [0]; for (let i = 0; i <= RAW; i++) raw.push(TP(i / RAW));
  for (let i = 1; i <= RAW; i++) { const a = raw[i - 1], b = raw[i]; cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)); }
  LAPLEN = cum[RAW]; N = Math.round(LAPLEN / STEP); const T = []; let j = 0;
  for (let i = 0; i < N; i++) { const d = i / N * LAPLEN; while (j < RAW - 1 && cum[j + 1] < d) j++; const f = (d - cum[j]) / ((cum[j + 1] - cum[j]) || 1); const a = raw[j], b = raw[j + 1];
    const tx = a.tx + (b.tx - a.tx) * f, tz = a.tz + (b.tz - a.tz) * f, l = Math.hypot(tx, tz) || 1;
    T.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, tx: tx / l, tz: tz / l, lx: -tz / l, lz: tx / l, u: d / LAPLEN, d }); }
  TABLE = T; startDist = START_U * LAPLEN;
  GAPS = cur.gaps.map(g => g.a != null ? { a: g.a, b: g.b, l0: g.l0, l1: g.l1 } : { a: g.c - g.w / 2 / LAPLEN, b: g.c + g.w / 2 / LAPLEN, l0: g.l0, l1: g.l1 });
  GAP = GAPS.length ? [GAPS[0].a, GAPS[0].b] : [2, 3];
}
setTrack('toy');
