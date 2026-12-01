// Dino Island stage: a voxel island with a volcano in the middle, sea to the east, forest to the west.
// The track circles the volcano over rolling ground; terrain is a voxel heightfield cut around the road; cracks have lava below.
import * as T from '../voxel/toolkit.js';
import { skyDome, cloudSprites, checkerTex, placeAt } from './toy.js';
import { makeBronto, makeRex, makePtero, makeCheerer } from '../voxel/dinos.js';
import { TP, TW, ZONES, BOOST_PADS, START_U, TABLE, GAPS, LAPLEN, hasRoad } from '../race/track.js';
const THREE = window.THREE;
const { WB, SPH, BOX } = T;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (i, j) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
let sd = 17; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

/* ---------- island shape ---------- */
const CS = 2, GX0 = -186, GX1 = 252, GZ0 = -146, GZ1 = 146, NX = Math.ceil((GX1 - GX0) / CS), NZ = Math.ceil((GZ1 - GZ0) / CS);
const ISL = [[208, -62, 12], [228, 44, 10], [196, 98, 8], [240, -8, 6]];
const VOLC_R = 52, VOLC_TOP = 80, CRATER_R = 5.5, ROAD_HALF = TW / 2 + 0.9;
const NO = { h: 0, dc: 0 };
function nat(x, z) {
  const dx = (x - 5) / 172, dz = z / 136, e = Math.hypot(dx, dz), th = Math.atan2(dz, dx);
  let dc = 1 - e + 0.05 * Math.sin(3 * th + 1) + 0.035 * Math.sin(5 * th + 2) + 0.025 * Math.sin(9 * th + 0.5), h = -1.2;
  if (dc > 0) {
    const k = sm(0, 0.10, dc); h = -0.5 + 2.4 * k;
    h += k * (0.55 * Math.sin(x * 0.05 + 1) * Math.cos(z * 0.06) + 0.35 * Math.sin(x * 0.13 + z * 0.07) * Math.sin(z * 0.11));
    h += k * 2.6 * sm(-55, -130, x);
  }
  const r = Math.hypot(x, z);
  if (r < VOLC_R + 2 && dc > 0) { let v = Math.min(VOLC_TOP * 1.3 * (1 - r / VOLC_R), VOLC_TOP); if (r < CRATER_R) v = VOLC_TOP - 5; if (v > h) h = v; }
  for (const s of ISL) { const d = Math.hypot(x - s[0], z - s[1]); if (d < s[2]) { const ih = -0.5 + 1.9 * sm(0, s[2] * 0.42, s[2] - d); if (ih > h) { h = ih; dc = 0.05; } } }
  NO.h = h; NO.dc = dc; return NO;
}

/* ---------- textures ---------- */
function dirtTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 512, 0); g.addColorStop(0, '#d9ab78'); g.addColorStop(0.5, '#e6bd8a'); g.addColorStop(1, '#d9ab78'); x.fillStyle = g; x.fillRect(0, 0, 512, 64);
  for (let i = 0; i < 900; i++) { x.fillStyle = 'rgba(' + (i % 2 ? '120,80,40,' : '255,236,200,') + (0.08 + Math.random() * 0.14) + ')'; x.fillRect(Math.random() * 512, Math.random() * 64, 2 + Math.random() * 3, 2); }
  x.fillStyle = 'rgba(110,70,35,.16)'; for (const k of [4, 5, 7, 8]) x.fillRect(k * 512 / 12 - 5, 0, 10, 64);   // worn wheel lines
  x.fillStyle = 'rgba(90,55,25,.3)'; x.fillRect(0, 0, 512, 3); x.fillRect(0, 61, 512, 3);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}
function waterTex(alpha) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  if (!alpha) { const g = x.createLinearGradient(0, 0, 256, 256); g.addColorStop(0, '#2fa6e4'); g.addColorStop(1, '#46c0ee'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }
  x.strokeStyle = alpha ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.22)'; x.lineWidth = 3; x.lineCap = 'round';
  for (let i = 0; i < 34; i++) { const px = Math.random() * 256, py = Math.random() * 256; for (const ox of [-256, 0, 256]) { x.beginPath(); x.moveTo(px + ox, py); x.quadraticCurveTo(px + ox + 12, py - 5, px + ox + 26, py); x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function lavaTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#ff7a1f'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 40; i++) { x.fillStyle = ['rgba(255,214,70,.55)', 'rgba(210,50,10,.5)'][i % 2]; x.beginPath(); x.arc(Math.random() * 128, Math.random() * 128, 6 + Math.random() * 16, 0, 6.283); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function smokeTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(90,75,80,.9)'); g.addColorStop(1, 'rgba(90,75,80,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

export function buildDinoStage(scene) {
  const g = new THREE.Group(); scene.add(g); const o = { group: g, pads: [] };
  scene.add(skyDome([[0, '#3a9de6'], [0.34, '#6dbdf0'], [0.46, '#a9dcf5'], [0.52, '#d7f0f8'], [0.62, '#e8f6f4'], [1, '#f6efdc']]));
  scene.background = new THREE.Color(0xcfeaf6); scene.fog = new THREE.Fog(0xcfeaf6, 230, 560); cloudSprites(g);
  const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; g.add(m); return m; };
  const LM = () => new THREE.MeshLambertMaterial({ color: 0xffffff });
  const dummy = new THREE.Object3D(); dummy.rotation.order = 'YXZ'; const col = new THREE.Color();

  /* ---------- road samples (1 m) for carving the terrain ---------- */
  const S = []; for (let i = 0; i < TABLE.length; i += 2) S.push(TABLE[i]);
  const gapAt = u => GAPS.some(q => u > q.a - 0.0008 && u < q.b + 0.0008);
  let HG = new Float32Array(NX * NZ).fill(-9), KG = new Uint8Array(NX * NZ);
  const groundAt = (x, z) => { const i = Math.floor((x - GX0) / CS), j = Math.floor((z - GZ0) / CS); if (i < 0 || j < 0 || i >= NX || j >= NZ) return 0; return Math.max(0, HG[j * NX + i]); };
  const roadDist = (x, z) => { let b = 1e9; for (const p of S) { const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (d < b) b = d; } return Math.sqrt(b); };

  /* ---------- terrain pass 1: heights and kinds ---------- */
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = GX0 + (i + 0.5) * CS, z = GZ0 + (j + 0.5) * CS; nat(x, z); let h = NO.h; const dc = NO.dc; if (h < -0.9) continue;
    let kind = 2, best = 1e9, bp = null; const r = Math.hypot(x, z);
    for (const p of S) { const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (d < best) { best = d; bp = p; } }
    best = Math.sqrt(best); const lat = (x - bp.x) * bp.lx + (z - bp.z) * bp.lz;
    if (best < ROAD_HALF + 14 && r > VOLC_R - 8) {
      const base = bp.y - 0.65, w = best <= ROAD_HALF ? 0 : sm(0, 1, (best - ROAD_HALF) / 14);
      h = base + (h - base) * w; if (best < ROAD_HALF + 3.5) kind = 5;
      if (best <= ROAD_HALF) h = Math.floor(h * 2) / 2;
      if (gapAt(bp.u) && Math.abs(lat) < TW / 2 + 2.5 && best < TW / 2 + 3) { h = -3.2; kind = 6; }
    } else if (best < ROAD_HALF + 14) { const base = bp.y - 0.65, w = best <= ROAD_HALF ? 0 : sm(0, 1, (best - ROAD_HALF) / 14); h = base + (h - base) * w; kind = 5; }
    if (kind !== 6 && best > ROAD_HALF) h = Math.round(h * 2) / 2;
    if (r < VOLC_R + 2 && kind !== 5) kind = 4;
    else if (kind === 2) { if (h < 0.25) kind = 7; else if (dc < 0.1 && h < 1.8) kind = 1; else if (x < -70 && dc > 0.12) kind = 3; }
    HG[j * NX + i] = h; KG[j * NX + i] = kind + 1;
  }

  /* ---------- terrain pass 2: instanced columns ---------- */
  { const cells = []; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (KG[j * NX + i]) cells.push(i, j);
    const mesh = inst(BOX, LM(), cells.length / 2); mesh.receiveShadow = true;
    const H = (i, j) => (i < 0 || j < 0 || i >= NX || j >= NZ || !KG[j * NX + i]) ? -1.2 : HG[j * NX + i];
    for (let n = 0; n < cells.length; n += 2) {
      const i = cells[n], j = cells[n + 1], h = HG[j * NX + i], kind = KG[j * NX + i] - 1, x = GX0 + (i + 0.5) * CS, z = GZ0 + (j + 0.5) * CS;
      const hn = Math.min(H(i - 1, j), H(i + 1, j), H(i, j - 1), H(i, j + 1)), bot = Math.max(-4.5, Math.min(h - 0.5, hn - 0.3)), hh = h - bot, nz = hash(i, j), r = Math.hypot(x, z);
      dummy.rotation.set(0, 0, 0); dummy.position.set(x, bot + hh / 2, z); dummy.scale.set(CS, hh, CS); dummy.updateMatrix(); mesh.setMatrixAt(n / 2, dummy.matrix);
      let c;
      if (kind === 6) c = 0x4a2a2c; else if (kind === 7) c = nz < 0.5 ? 0x8fe4d6 : 0xa5ebdc; else if (kind === 1) c = nz < 0.5 ? 0xf4dfa8 : 0xead29a;
      else if (kind === 5) c = nz < 0.5 ? 0xb78a5c : 0xa97d52;
      else if (kind === 4) c = h >= 49 ? 0x2b2226 : h > 34 ? (nz < 0.5 ? 0x352a2e : 0x3f3236) : h > 18 ? (nz < 0.5 ? 0x4b3b3b : 0x55433f) : (nz < 0.5 ? 0x66524a : 0x5c4a43);
      else if (kind === 3) c = [0x3e9a45, 0x358c3d, 0x45a64b][(nz * 3) | 0]; else c = [0x6cc04b, 0x62b844, 0x7acb55][(nz * 3) | 0];
      col.setHex(c); if (h > bot + 0.3 && kind !== 6) col.multiplyScalar(0.96 + hash(j, i) * 0.08); mesh.setColorAt(n / 2, col);
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; }

  /* ---------- sea ---------- */
  const w1 = waterTex(false); w1.repeat.set(60, 60); const w2 = waterTex(true); w2.repeat.set(90, 90);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshLambertMaterial({ map: w1, transparent: true, opacity: 0.9 })); sea.rotation.x = -Math.PI / 2; sea.position.set(60, 0.18, 0); sea.receiveShadow = true; g.add(sea);
  const sea2 = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshBasicMaterial({ map: w2, transparent: true, opacity: 0.5, depthWrite: false })); sea2.rotation.x = -Math.PI / 2; sea2.position.set(60, 0.24, 0); g.add(sea2);
  // foam line hugging the shore
  { const pts = []; for (let a = 0; a < 6.283; a += 0.012) { const ca = Math.cos(a), sa = Math.sin(a); let lo = 0.7, hi = 1.3; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; nat(5 + 172 * m * ca, 136 * m * sa); if (NO.dc > 0.02) lo = m; else hi = m; } pts.push([5 + 172 * lo * ca, 136 * lo * sa]); }
    const foam = inst(BOX, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }), pts.length); pts.forEach((p, k) => { dummy.position.set(p[0], 0.26, p[1]); dummy.scale.set(2.4 + hash(k, 3) * 1.4, 0.1, 2.2); dummy.rotation.set(0, hash(k, 5) * 3, 0); dummy.updateMatrix(); foam.setMatrixAt(k, dummy.matrix); });
    foam.instanceMatrix.needsUpdate = true; o.foam = foam; }

  /* ---------- road ---------- */
  const N = 560, slabs = [], rails = [], dash = [];
  for (let i = 0; i < N; i++) {
    const a = TP(i / N), b = TP((i + 1) / N), um = (i + 0.5) / N; if (!hasRoad(um)) continue;
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, hl = Math.hypot(dx, dz), len = Math.hypot(hl, dy);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, mz = (a.z + b.z) / 2, yaw = Math.atan2(dx, dz), pit = Math.atan2(dy, hl);
    let c = i % 2 ? 0xe2b784 : 0xf0c897; const z = ZONES.find(q => um >= q.a && um < q.b); if (z) c = i % 2 ? z.c : new THREE.Color(z.c).multiplyScalar(1.08).getHex();
    slabs.push({ x: mx, y: my - 0.45, z: mz, yaw, pit, len: len + 0.06, col: c, w: TW, h: 0.9 });
    for (const s of [-1, 1]) rails.push({ x: mx + a.lx * s * (TW / 2 + 0.3), y: my + 0.32, z: mz + a.lz * s * (TW / 2 + 0.3), yaw, pit, len: len + 0.02, col: i % 2 ? 0x8f7f70 : 0xa89886, h: 0.95 });
    if (i % 3 === 0 && !z) for (const k of [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]) dash.push({ x: mx + a.lx * k * TW / 12, y: my + 0.02, z: mz + a.lz * k * TW / 12, yaw, pit, len: 1.2, col: 0xfff0d0, w: 0.16, h: 0.3 });
  }
  const SLAB = (arr, w0, tex) => {
    const mesh = inst(BOX, new THREE.MeshLambertMaterial(tex ? { color: 0xffffff, map: tex } : { color: 0xffffff }), arr.length); mesh.castShadow = true; mesh.receiveShadow = true;
    arr.forEach((s, i) => { dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(-(s.pit || 0), s.yaw, 0); dummy.scale.set(s.w || w0 || 0.4, s.h || (w0 ? 0.4 : 0.3), s.len); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); mesh.setColorAt(i, new THREE.Color(s.col)); });
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
  };
  SLAB(slabs, 0, dirtTex()); SLAB(rails, 0.9); SLAB(dash);
  // tar bubbles and sand ripples in the slow zones
  for (const z of ZONES) for (let i = 0; i < (z.k === 'goo' ? 90 : 60); i++) { const u = z.a + rnd() * (z.b - z.a), p = TP(u), l = (rnd() - 0.5) * (TW - 0.8);
    if (z.k === 'goo') SPH(g, p.x + p.lx * l, p.y + 0.15 + rnd() * 0.2, p.z + p.lz * l, 0.25 + rnd() * 0.3, 0x2c2236, { transparent: true, opacity: 0.85 });
    else WB(g, p.x + p.lx * l, p.y, p.z + p.lz * l, 1.2 + rnd(), 0.14, 0.3, 0xcfa862); }
  // full-width boost pads
  const padAt = (u, lat, wid) => { const p = TP(u), grp = new THREE.Group(); placeAt(grp, p, lat, 0.08); g.add(grp); WB(grp, 0, 0, 0, wid, 0.06, 4.6, 0xffe14d, { emissive: 0x665200 });
    for (let k = 0; k < 3; k++) for (let q = -wid / 2 + 1.6; q < wid / 2 - 1; q += 3.5) for (const s of [-1, 1]) { const c = WB(grp, q + s * 0.45, 0.06, -1.0 + k * 1.0, 1.2, 0.07, 0.24, 0xff7a00); c.rotation.y = s * 0.8; } };
  for (const u of BOOST_PADS) padAt(u, 0, TW * 0.8);
  // cracks: lava below, ramp on half the width, boost pad and warning signs before it
  const lavaT = lavaTex(); lavaT.repeat.set(5, 2); const lavaM = new THREE.MeshBasicMaterial({ map: lavaT });
  for (const q of GAPS) {
    const ac = (q.a + q.b) / 2, pc = TP(ac), len = (q.b - q.a) * LAPLEN;
    const lg = new THREE.Group(); placeAt(lg, pc, 0, 0); lg.position.y = -1.7; g.add(lg); const lv = new THREE.Mesh(new THREE.PlaneGeometry(TW + 7, len + 3), lavaM); lv.rotation.x = -Math.PI / 2; lg.add(lv);
    if (q.l0 == null) continue;
    const mid = (q.l0 + q.l1) / 2, wid = q.l1 - q.l0, rp = TP(q.a - 3 / LAPLEN), rg = new THREE.Group(); placeAt(rg, rp, mid, 0); g.add(rg);
    const wedge = WB(rg, 0, 0, 0, wid, 0.5, Math.hypot(6, 1.1), 0xd6a064); wedge.rotation.x = -Math.atan2(1.1, 6); wedge.position.y = 0.32;
    for (let k = 0; k < 3; k++) { const z0 = -1.6 + k * 1.6, cg = new THREE.Group(); cg.position.set(0, 0.57 + z0 * (1.1 / 6), z0); cg.rotation.x = -Math.atan2(1.1, 6); rg.add(cg); for (const s of [-1, 1]) { const ch = WB(cg, s * 0.9, 0, 0, 2.2, 0.06, 0.4, 0xffffff); ch.rotation.y = s * 0.9; } }
    for (const s of [-1, 1]) WB(rg, s * (wid / 2 + 0.3), 0, 0, 0.6, 1.2, 6.2, 0x8a5a33);
    padAt(q.a - 16 / LAPLEN, mid, wid);
    for (const s of [-1, 1]) { const sp = TP(q.a - 46 / LAPLEN), sg = new THREE.Group(); placeAt(sg, sp, s * (TW / 2 + 1.6), 0); g.add(sg); WB(sg, 0, 0, 0, 0.5, 3.4, 0.5, 0x7a4f2b); const bd = WB(sg, 0, 3.4, 0, 2.4, 2.4, 0.3, 0xffb020); bd.rotation.z = Math.PI / 4; bd.position.y = 4.4; WB(sg, 0, 3.6, 0.22, 0.35, 1.1, 0.12, 0x2a1d10); WB(sg, 0, 3.0, 0.22, 0.35, 0.35, 0.12, 0x2a1d10); }
  }
  // start arch
  { const p = TP(START_U), grp = new THREE.Group(); placeAt(grp, p, 0, 0); g.add(grp);
    for (const s of [-1, 1]) { for (let k = 0; k < 9; k++) WB(grp, s * (TW / 2 + 1.0), k * 1.3, 0, 1.9 - (k % 2) * 0.2, 1.3, 1.9, [0x9a8878, 0xb3a18c, 0x8a7a69][k % 3]); WB(grp, s * (TW / 2 + 1.0), 11.7, 0, 2.6, 0.6, 2.6, 0x6ea85a); }
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(TW + 3.4, 1.6), new THREE.MeshBasicMaterial({ map: checkerTex(), side: THREE.DoubleSide })); ban.position.set(0, 12.6, 0); grp.add(ban); WB(grp, 0, 11.8, 0, TW + 3.6, 0.3, 0.3, 0xf3ecd8); WB(grp, 0, 0.03, 0, TW, 0.04, 0.6, 0xffffff); }

  /* ---------- volcano: lava veins, crater, smoke, bombs ---------- */
  const vein = []; for (let a = 0; a < 7; a++) for (let r = 5; r < 49; r += 1.5) { const ang = a * 0.897 + 0.35 + Math.sin(r * 0.21 + a) * 0.07; vein.push([Math.cos(ang) * r, Math.sin(ang) * r, 1.0 + (r / 40) * 1.4]); }
  const veinM = inst(BOX, new THREE.MeshBasicMaterial({ color: 0xffffff }), vein.length);
  vein.forEach((v, k) => { const gy = groundAt(v[0], v[1]); dummy.position.set(v[0], gy + 0.1, v[1]); dummy.scale.set(v[2], 0.3, v[2]); dummy.rotation.set(0, k, 0); dummy.updateMatrix(); veinM.setMatrixAt(k, dummy.matrix); veinM.setColorAt(k, col.setHex(k % 3 ? 0xff8a1f : 0xffc23a)); });
  veinM.instanceMatrix.needsUpdate = true; veinM.instanceColor.needsUpdate = true;
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(CRATER_R - 0.6, CRATER_R - 0.6, 0.4, 14), new THREE.MeshBasicMaterial({ map: lavaT })); pool.position.set(0, VOLC_TOP - 4.8, 0); g.add(pool);
  const sm0 = smokeTex(), puffs = []; for (let i = 0; i < 10; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sm0, transparent: true, depthWrite: false, opacity: 0, fog: true })); sp.userData.ph = i / 10; g.add(sp); puffs.push(sp); }

  /* ---------- trees, bushes, palms, rocks ---------- */
  const keep = []; const rDist = (x, z) => roadDist(x, z);
  // long-neck dinos by the road (static for now; necks sway)
  const bronto = (x, z, yaw, sc, colr) => { const d = makeBronto({ col: colr }); d.g.position.set(x, groundAt(x, z), z); d.g.rotation.y = yaw; d.g.scale.setScalar(sc); g.add(d.g); o.dinos.push({ d, ph: rnd() * 6 }); };
  o.dinos = [];
  [[0.10, 0x58c26b], [0.40, 0xffb347], [0.56, 0x6ec3ff], [0.84, 0xb388ff], [0.97, 0xff8fb8]].forEach(([u, c]) => { const p = TP(u); let best = 1, bd = 0; for (const s of [-1, 1]) { const d = Math.hypot(p.x + p.lx * s * 30, p.z + p.lz * s * 30); if (d > bd) { bd = d; best = s; } }
    const x = p.x + p.lx * best * (TW / 2 + 17), z = p.z + p.lz * best * (TW / 2 + 17); bronto(x, z, Math.atan2(-best * p.lx, -best * p.lz), 2.5, c); keep.push([x, z, 20]); });

  /* ---------- roaring T-Rexes standing beside the track ---------- */
  o.roars = [];
  const ringM = () => new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 40), new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
  [[0.27, 0, 0xd9483a], [0.67, 4.2, 0x5fbf4a]].forEach(([u, off, cc], i) => { const p = TP(u); let best = 1, bd = 0; for (const sd3 of [-1, 1]) { const d = Math.hypot(p.x + p.lx * sd3 * 30, p.z + p.lz * sd3 * 30); if (d > bd) { bd = d; best = sd3; } }
    const x = p.x + p.lx * best * (TW / 2 + 11), z = p.z + p.lz * best * (TW / 2 + 11), gy = groundAt(x, z), d = makeRex({ col: cc }); d.g.position.set(x, gy, z); d.g.rotation.y = Math.atan2(-best * p.lx, -best * p.lz); d.g.scale.setScalar(3.1); g.add(d.g);
    const r1 = ringM(), r2 = ringM(); [r1, r2].forEach(r => { r.rotation.x = -Math.PI / 2; r.position.set(x, gy + 1.4, z); r.visible = false; g.add(r); });
    const waves = [0, 1, 2].map(() => { const w = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); w.visible = false; d.g.add(w); return w; });
    keep.push([x, z, 16]); o.roars.push({ waves, x, z, y: gy, d, r1, r2, off, on: false, tel: false, id: -1, R: 34, started: false }); });
  /* ---------- cheering spectators ---------- */
  o.cheer = []; { const gapNear = u => [0.20, 0.47, 0.74].some(c => Math.abs(((u - c + 0.5) % 1) - 0.5) < 0.022); let n = 0;
    for (let k = 0; k < 46; k++) { const cluster = k < 14, u = cluster ? START_U + (k - 7) * 0.0052 : (k * 0.0217 + rnd() * 0.01) % 1; if (!cluster && gapNear(u)) continue; const p = TP(((u % 1) + 1) % 1), side = k % 2 ? 1 : -1, lat = side * (TW / 2 + 3 + (cluster ? 2 + (k % 3) * 2.4 : rnd() * 4)), x = p.x + p.lx * lat, z = p.z + p.lz * lat;
      if (Math.hypot(x, z) < VOLC_R + 3 || keep.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] - 6)) continue; const c = makeCheerer(n % 3, n++); c.g.position.set(x, groundAt(x, z), z); c.g.rotation.y = Math.atan2(-side * p.lx, -side * p.lz) + (rnd() - 0.5) * 0.5; c.g.scale.setScalar(1.7 + rnd() * 0.3); g.add(c.g); o.cheer.push(c); } }
  /* ---------- pterodactyls circling the volcano ---------- */
  const ptero = []; for (let i = 0; i < 4; i++) { const p = makePtero({ col: [0xb388ff, 0xff8fb8, 0x6ec3ff, 0xffb347][i] }); p.g.scale.setScalar(2.6); g.add(p.g); ptero.push({ p, ph: i * 1.6, R: 92 + i * 9, H: 48 + i * 7 }); }
  /* ---------- eruption fire ---------- */
  const fireT = smokeTex(), fire = []; for (let i = 0; i < 9; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: fireT, color: i % 2 ? 0xff8a1f : 0xffd23a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false })); sp.userData.k = i / 9; g.add(sp); fire.push(sp); }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: fireT, color: 0xff7a1f, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.3, fog: false })); glow.position.set(0, VOLC_TOP - 2, 0); glow.scale.set(26, 18, 1); g.add(glow);
  const bombs2 = []; for (let i = 0; i < 14; i++) { const b = SPH(g, 0, -50, 0, 1.2 + (i % 3) * 0.4, 0xff7a1f, { emissive: 0xd04a00 }); const tr = new THREE.Sprite(new THREE.SpriteMaterial({ map: fireT, color: 0xff9a3a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8, fog: false })); tr.scale.set(5, 5, 1); b.add(tr); b.visible = false; b.userData = { a: i * 0.9 + 0.3, v: 0, t: -1, rr: 22 + (i * 7) % 34, dly: i * 0.28 }; bombs2.push(b); }
  o.erupt = 0;
  const trees = [], bushes = [], palms = [], rocks = [];
  for (let x = -176; x < 200; x += 4.6) for (let z = -140; z < 142; z += 4.6) {
    const i = Math.floor((x - GX0) / CS), j = Math.floor((z - GZ0) / CS), hv = hash(i * 7, j * 11); if (hv > 0.97 && false) continue;
    const px = x + (hash(i, j) - 0.5) * 3.6, pz = z + (hash(j, i) - 0.5) * 3.6; nat(px, pz); const dc = NO.dc; if (dc < 0.04) continue;
    const r = Math.hypot(px, pz); if (r < VOLC_R + 6) continue; const gh = groundAt(px, pz); if (gh < 0.6) continue;
    const dr = rDist(px, pz); if (dr < TW / 2 + 5.5 || keep.some(k => Math.hypot(k[0] - px, k[1] - pz) < k[2])) continue;
    const dens = 0.05 + 0.92 * sm(-55, -105, px) + (Math.abs(pz) > 100 ? 0.12 : 0);
    if (dc > 0.1 && hv < dens * 0.8) trees.push([px, gh, pz, 0.8 + hash(i, j + 9) * 0.7, hash(j, i + 5)]);
    else if (dc > 0.1 && hv < dens * 0.8 + 0.1) bushes.push([px, gh, pz, 1.2 + hash(i, j + 3) * 1.4, hash(i + 1, j)]);
    else if (dc < 0.2 && hash(i + 3, j + 3) < 0.25) palms.push([px, gh, pz, 6 + hash(j, i) * 3, hash(i, j + 2)]);
    else if (dc < 0.16 && hash(i + 8, j) < 0.06) rocks.push([px, gh, pz, 1.4 + hash(i, j) * 2, hash(j, i)]);
  }
  for (const s of S.filter((_, k) => k % 14 === 0)) for (const sd2 of [-1, 1]) { const l = sd2 * (TW / 2 + 3.4 + rnd() * 5), px = s.x + s.lx * l, pz = s.z + s.lz * l, gh = groundAt(px, pz); const r = Math.hypot(px, pz); if (r < VOLC_R + 4 || gapAt(s.u) || keep.some(k => Math.hypot(k[0] - px, k[1] - pz) < k[2])) continue;
    if (rnd() < 0.5) bushes.push([px, gh, pz, 1.2 + rnd() * 1.2, rnd()]); else if (rnd() < 0.45) palms.push([px, gh, pz, 6 + rnd() * 3, rnd()]); }
  { const tr = inst(BOX, LM(), trees.length), c1 = inst(BOX, LM(), trees.length), c2 = inst(BOX, LM(), trees.length), c3 = inst(BOX, LM(), trees.length); const GR = [0x2f8a3a, 0x3a9a44, 0x2b7d36, 0x45a64b];
    trees.forEach((t, k) => { const s = t[3], th = 3 * s, cc = GR[(t[4] * 4) | 0]; dummy.rotation.set(0, t[4] * 6, 0);
      dummy.position.set(t[0], t[1] + th / 2, t[2]); dummy.scale.set(0.9 * s, th, 0.9 * s); dummy.updateMatrix(); tr.setMatrixAt(k, dummy.matrix); tr.setColorAt(k, col.setHex(0x7a4f2b));
      [[c1, 5.2, 2.0, 1.0], [c2, 3.8, 1.8, 2.6], [c3, 2.2, 1.6, 4.0]].forEach(([m, w, h, y], q) => { dummy.position.set(t[0], t[1] + th + (y - 1) * s * 0.8 + 0.5 * s, t[2]); dummy.scale.set(w * s, h * s, w * s); dummy.updateMatrix(); m.setMatrixAt(k, dummy.matrix); m.setColorAt(k, col.setHex(cc).multiplyScalar(1 + q * 0.07)); }); });
    [tr, c1, c2, c3].forEach(m => { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.castShadow = false; }); }
  { const bm = inst(BOX, LM(), bushes.length); bushes.forEach((b, k) => { dummy.rotation.set(0, b[4] * 6, 0); dummy.position.set(b[0], b[1] + b[3] * 0.45, b[2]); dummy.scale.set(b[3] * 1.3, b[3] * 0.9, b[3] * 1.3); dummy.updateMatrix(); bm.setMatrixAt(k, dummy.matrix); bm.setColorAt(k, col.setHex([0x3f9c4a, 0x4cae52, 0x2f8a3a][(b[4] * 3) | 0])); }); bm.instanceMatrix.needsUpdate = true; bm.instanceColor.needsUpdate = true; }
  { const tm = inst(BOX, LM(), palms.length), fm = inst(BOX, LM(), palms.length * 7);
    palms.forEach((p, k) => { const H = p[3], lean = (p[4] - 0.5) * 0.5, yaw = p[4] * 12; dummy.rotation.set(0, yaw, lean); const tx = -Math.sin(lean) * H, ty = Math.cos(lean) * H;
      dummy.position.set(p[0] + tx * 0.5 * Math.cos(yaw), p[1] + ty * 0.5, p[2] - tx * 0.5 * Math.sin(yaw)); dummy.scale.set(0.8, H, 0.8); dummy.updateMatrix(); tm.setMatrixAt(k, dummy.matrix); tm.setColorAt(k, col.setHex(k % 2 ? 0x9a6a3a : 0x865a2d));
      const cx = p[0] + tx * Math.cos(yaw), cz = p[2] - tx * Math.sin(yaw), cy = p[1] + ty;
      for (let f = 0; f < 7; f++) { const a = f / 7 * 6.283 + p[4] * 5; dummy.rotation.set(0, a, -0.42); dummy.position.set(cx + Math.cos(a) * 1.5, cy - 0.3, cz - Math.sin(a) * 1.5); dummy.scale.set(3.6, 0.22, 1.1); dummy.updateMatrix(); fm.setMatrixAt(k * 7 + f, dummy.matrix); fm.setColorAt(k * 7 + f, col.setHex(f % 2 ? 0x3fae52 : 0x57c968)); } });
    [tm, fm].forEach(m => { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }); }
  { const rm = inst(BOX, LM(), rocks.length * 2); rocks.forEach((r, k) => { for (let q = 0; q < 2; q++) { dummy.rotation.set(0, r[4] * 6 + q, 0); dummy.position.set(r[0] + q * 0.7, r[1] + r[3] * (0.35 + q * 0.5), r[2] + q * 0.4); dummy.scale.set(r[3] * (1.5 - q * 0.5), r[3] * (0.8 + q * 0.2), r[3] * (1.2 - q * 0.3)); dummy.updateMatrix(); rm.setMatrixAt(k * 2 + q, dummy.matrix); rm.setColorAt(k * 2 + q, col.setHex(q ? 0xb3a18c : 0x8a7a69)); } }); rm.instanceMatrix.needsUpdate = true; rm.instanceColor.needsUpdate = true; }
  T.sparkles && T.sparkles(g, 70, 0, 8, 0, [200, 26, 130]);

  o.light = T.lights(scene, { pos: [-90, 100, 70], ext: 190, map: 2048, hemi: 0.62, amb: 0.18, sunI: 0.95, sun: 0xffe3b0, sky: 0xd4ecff, ground: 0xb89a6a });
  { const fill = new THREE.DirectionalLight(0xaad0ff, 0.28); fill.position.set(80, 40, -50); scene.add(fill); }
  o.crowdInfo = '';
  o.update = (t, pl) => {
    w1.offset.set(t * 0.012, t * 0.008); w2.offset.set(-t * 0.02, t * 0.014); lavaT.offset.set(t * 0.03, t * 0.02);
    if (o.foam) o.foam.material.opacity = 0.55 + 0.25 * Math.sin(t * 1.6);
    o.dinos.forEach(q => q.d.update(t, q.ph));
    /* volcano eruption cycle: 18 s, active 5.5 s */
    { const cyc = 18, ph = (t + 6) % cyc, act = ph < 5.5, e = act ? Math.sin(Math.min(1, ph / 5.5) * Math.PI) ** 0.6 : 0; o.erupt = e; const n = Math.floor((t + 6) / cyc);
      glow.material.opacity = 0.28 + 0.12 * Math.sin(t * 2.3) + e * 0.55; glow.scale.set(26 + e * 14, 18 + e * 22, 1);
      veinM.material.color.setScalar(0.8 + 0.2 * Math.sin(t * 2.1) + e * 0.35);
      fire.forEach((sp, i) => { const k = (sp.userData.k + t * 0.9) % 1; sp.visible = e > 0.02; sp.position.set(Math.sin(t * 3 + i * 2) * (1 + k * 3) * (1 + e), VOLC_TOP - 2 + k * 46 * e, Math.cos(t * 2.4 + i * 3) * (1 + k * 3) * (1 + e)); const sc = (5 + (1 - k) * 8) * (0.5 + e); sp.scale.set(sc, sc, 1); sp.material.opacity = e * (1 - k) * 0.9; });
      puffs.forEach(sp => { const k = (sp.userData.ph + t * (0.05 + e * 0.05)) % 1; sp.position.set(Math.sin(k * 5 + sp.userData.ph * 9) * 3 * (1 + e * 2), VOLC_TOP + 1 + k * (26 + e * 20), Math.cos(k * 4 + sp.userData.ph * 7) * 2 * (1 + e * 2)); const sc = 6 + k * 18 + e * 10; sp.scale.set(sc, sc, 1); sp.material.opacity = Math.sin(k * 3.14) * (0.75 + e * 0.2); sp.material.color.setScalar(1 - e * 0.55); });
      bombs2.forEach(b => { const u = b.userData; if (act && u.t < 0 && ph > u.dly && ph < u.dly + 0.2) { u.t = 0; u.vx = Math.cos(u.a + n * 2.1) * u.rr / 3.0; u.vz = Math.sin(u.a + n * 2.1) * u.rr / 3.0; u.vy = 26 + (u.rr % 7); b.position.set(0, VOLC_TOP, 0); }
        if (u.t >= 0) { u.t += 1 / 60; b.visible = true; b.position.x += u.vx / 60; b.position.z += u.vz / 60; u.vy -= 22 / 60; b.position.y += u.vy / 60; if (u.vy < 0 && b.position.y < groundAt(b.position.x, b.position.z) + 0.5) { u.t = -1; b.visible = false; } if (u.t > 6) { u.t = -1; b.visible = false; } } else b.visible = false; }); }
    /* roaring T-Rexes */
    o.roars.forEach((r, i) => { const T0 = 10, tt = t + r.off, ph = tt % T0, id = Math.floor(tt / T0); r.tel = ph >= 6.4 && ph < 7.8; r.on = ph >= 7.8 && ph < 8.8; r.id = id;
      r.d.update(t, 0, null); const k = r.tel ? (ph - 6.4) / 1.4 : r.on ? 1 : ph >= 8.8 && ph < 9.5 ? 1 - (ph - 8.8) / 0.7 : 0; r.d.roar(k, r.on ? Math.sin(t * 38) * 0.05 : 0, r.on ? 'on' : 'tel'); r.d.b.position.y = r.on ? Math.sin(t * 50) * 0.06 : r.d.b.position.y;
      r.waves.forEach((wv, j) => { const f = r.on ? ph - 7.8 - j * 0.16 : -1; wv.visible = f > 0; if (f > 0) { const sc = 0.4 + f * 5.5; wv.scale.set(sc, sc, 1); wv.position.set(0, 2.3, 2.2 + f * 5); wv.material.opacity = Math.max(0, 0.85 - f * 0.85); } });
      const w = r.on ? ph - 7.8 : -1; [r.r1, r.r2].forEach((rg, j) => { const f = w - j * 0.22; rg.visible = f > 0; if (f > 0) { const sc = 3 + f * 33; rg.scale.set(sc, sc, 1); rg.material.opacity = Math.max(0, 0.7 - f * 0.65); } }); });
    o.cheer.forEach((c, i) => { const near = pl && Math.hypot((pl.px || 0) - c.g.position.x, (pl.pz || 0) - c.g.position.z) < 32; c.update(t, near); });
    ptero.forEach(q => { const a = t * 0.22 + q.ph; q.p.g.position.set(Math.cos(a) * q.R, q.H + Math.sin(t * 0.7 + q.ph) * 3, Math.sin(a) * q.R * 0.82); q.p.g.rotation.y = Math.atan2(-Math.sin(a) * q.R, Math.cos(a) * q.R * 0.82); q.p.g.rotation.z = -0.3; q.p.update(t, q.ph); });
  };
  return o;
}
