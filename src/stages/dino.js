// Dino Mat stage: a prehistoric play-mat diorama with a volcano, palms, big friendly dinos and a sandy loop track.
import * as T from '../voxel/toolkit.js';
import { buildCrowd } from './crowd.js';
import { skyDome, checkerTex, trackTex, placeAt } from './toy.js';
import { TP, TW, ZONES, zoneAt, BOOST_PADS, START_U, TABLE } from '../race/track.js';
const THREE = window.THREE;
const { WB, CYL, SPH, BOX } = T;
let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

function sandTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#e8c88c'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { x.fillStyle = ['rgba(210,160,100,.22)', 'rgba(255,230,170,.25)', 'rgba(190,140,90,.16)'][i % 3]; x.beginPath(); x.ellipse(rnd() * 512, rnd() * 512, 20 + rnd() * 60, 6 + rnd() * 14, rnd() * 3, 0, 6.283); x.fill(); }
  for (let i = 0; i < 1400; i++) { x.fillStyle = 'rgba(120,80,40,' + (0.08 + rnd() * 0.18) + ')'; x.fillRect(rnd() * 512, rnd() * 512, 2, 2); }
  x.strokeStyle = 'rgba(150,100,60,.35)'; x.lineWidth = 3; for (let k = 0; k < 4; k++) { const px = 60 + rnd() * 380, py = 60 + rnd() * 380; for (let s = 0; s < 4; s++) { x.beginPath(); x.moveTo(px + s * 26, py + s * 8); x.lineTo(px + s * 26 + 6, py + s * 8 - 12); x.moveTo(px + s * 26, py + s * 8); x.lineTo(px + s * 26 + 12, py + s * 8 - 4); x.moveTo(px + s * 26, py + s * 8); x.lineTo(px + s * 26 + 10, py + s * 8 + 8); x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function smokeTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(120,100,110,.85)'); g.addColorStop(1, 'rgba(120,100,110,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

function palm(g, x, z, h, lean) {
  const n = Math.round(h / 0.9);
  for (let k = 0; k < n; k++) WB(g, x + lean * k * k * 0.02, k * 0.9, z, 0.9 - k * 0.02, 0.9, 0.9 - k * 0.02, k % 2 ? 0x9a6a3a : 0x865a2d);
  const tx = x + lean * n * n * 0.02, ty = n * 0.9;
  for (let f = 0; f < 6; f++) { const a = f / 6 * 6.283; for (let k = 1; k <= 4; k++) WB(g, tx + Math.cos(a) * k * 1.0, ty + 0.6 - k * 0.22 * (k > 2 ? 1.6 : 1), z + Math.sin(a) * k * 1.0, 1.1, 0.3, 1.1, k % 2 ? 0x3fae52 : 0x57c968); }
  WB(g, tx, ty, z, 1.2, 0.9, 1.2, 0x2f9444); SPH(g, tx + 0.5, ty - 0.2, z + 0.3, 0.38, 0x7b4a2a); SPH(g, tx - 0.4, ty - 0.2, z - 0.3, 0.38, 0x7b4a2a);
}
function fern(g, x, z, s) { for (let f = 0; f < 5; f++) { const a = f / 5 * 6.283 + x; for (let k = 1; k <= 3; k++) WB(g, x + Math.cos(a) * k * 0.6 * s, 0.2 + k * 0.28 * s, z + Math.sin(a) * k * 0.6 * s, 0.5 * s, 0.2, 0.5 * s, k % 2 ? 0x4fb85e : 0x2f9444); } }
function rock(g, x, z, s, col) { const c = col || [0x9a8878, 0x8a7a69, 0xb3a18c][(rnd() * 3) | 0]; WB(g, x, 0, z, 2.4 * s, 1.4 * s, 2 * s, c); WB(g, x + 0.2 * s, 1.4 * s, z, 1.5 * s, 1 * s, 1.3 * s, c); WB(g, x - 0.5 * s, 0, z + 1.6 * s, 1.1 * s, 0.8 * s, 1 * s, 0x7d6e60); }
function bones(g, x, z, yaw) { const o = new THREE.Group(); o.position.set(x, 0, z); o.rotation.y = yaw; g.add(o); for (let k = -3; k <= 3; k++) { const h = 3.2 - Math.abs(k) * 0.4; WB(o, k * 1.3 - 0.3, 0, 0, 0.5, h, 0.5, 0xf5eedc); WB(o, k * 1.3 - 0.3, h, 0, 0.5, 0.5, 2.4, 0xf5eedc); WB(o, k * 1.3 - 0.3, 0, 2.2, 0.5, h - 0.4, 0.5, 0xf5eedc); } WB(o, -4.4, 0, 0.2, 1.6, 1.4, 1.2, 0xf5eedc); WB(o, 4.6, 0, 0.2, 2.4, 0.5, 0.5, 0xf5eedc); }
function egg(g, x, z, col) { WB(g, x - 0.7, 0, z - 0.7, 1.4, 1.1, 1.4, col); WB(g, x - 0.5, 1.1, z - 0.5, 1, 0.6, 1, col); for (const d of [[-0.3, 0.4], [0.3, -0.2], [0, 0.9]]) WB(g, x + d[0], 0.5 + d[1] * 0.2, z + d[1] - 0.7, 0.3, 0.3, 0.3, 0xffffff); }
function nest(g, x, z) { CYL(g, x, 0, z, 2.4, 2.4, 0.5, 0x8a5a33, 14); CYL(g, x, 0.5, z, 1.8, 1.8, 0.2, 0xd8b36a, 14); [0xfff1d0, 0xbfe9ff, 0xffd0e0].forEach((c, i) => egg(g, x + Math.cos(i * 2.1) * 0.9, z + Math.sin(i * 2.1) * 0.9, c)); }
// big friendly long-neck dino standing in the distance
function bronto(g, x, z, yaw, s, col) {
  const o = new THREE.Group(); o.position.set(x, 0, z); o.rotation.y = yaw; o.scale.setScalar(s); g.add(o); const dk = 0x3c8f4e;
  for (const lx of [-2.2, 1.2]) for (const lz of [-5, 3]) WB(o, lx + 0.5, 0, lz + 0.5, 1.6, 4, 1.6, dk);
  WB(o, 0, 3.7, -0.5, 6.4, 4.4, 12, col);                                      // body (centre coords)
  for (let k = 0; k < 6; k++) WB(o, 0, 7.8 + k * 0.7, 5.6 + k * 0.9, 2.2 - k * 0.12, 0.9, 2.2 - k * 0.12, col);   // neck up
  WB(o, 0, 12.4, 10.6, 2.6, 2.2, 3.4, col); WB(o, -0.9, 12.8, 12.4, 0.5, 0.5, 0.3, 0xffffff); WB(o, 0.9, 12.8, 12.4, 0.5, 0.5, 0.3, 0xffffff);
  for (let k = 0; k < 4; k++) WB(o, 0, 3.9, -7 - k * 1.4, 2.4 - k * 0.4, 1.4 - k * 0.2, 1.6, col);   // tail
  for (let k = 0; k < 5; k++) WB(o, 0, 8.1 + (k % 2) * 0.3, -3.5 + k * 2, 0.7, 0.9, 1, 0xffd23f);   // back plates
}
function volcano(g) {
  const cx = 0, cz = -6, layers = 16, parts = [];
  for (let k = 0; k < layers; k++) { const r = 25 - k * 1.28, h = 1.5; const c = k > layers - 4 ? 0x3b2f33 : [0x6b5448, 0x7a6155, 0x5f4a40][k % 3]; WB(g, cx, k * h, cz, r * 2, h, r * 1.8, c); if (k % 3 === 0) for (let s = 0; s < 6; s++) { const a = s / 6 * 6.283 + k; WB(g, cx + Math.cos(a) * r * 0.9, k * h, cz + Math.sin(a) * r * 0.82, 1.8, h, 2.2, 0x8c6b58); } }
  const top = layers * 1.5; WB(g, cx, top - 0.2, cz, 8, 0.7, 7, 0xff6a1f, { emissive: 0xff4a00 }); const lava = WB(g, cx, top + 0.3, cz, 5.4, 0.5, 4.6, 0xffc23a, { emissive: 0xffa000 });
  for (const a of [0.4, 2.6, 4.4]) for (let k = 0; k < 6; k++) WB(g, cx + Math.cos(a) * (5.6 + k * 1.1), top - 1 - k * 1.5, cz + Math.sin(a) * (5 + k * 1.0), 1.2, 1.3, 1.2, 0xff7a1f, { emissive: 0xc03a00 });   // lava streams
  const sm = smokeTex(), puffs = []; for (let i = 0; i < 9; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sm, transparent: true, depthWrite: false, opacity: 0 })); sp.userData.ph = i / 9; g.add(sp); puffs.push(sp); }
  return { lava, puffs, cx, cz, top };
}

export function buildDinoStage(scene) {
  const g = new THREE.Group(); scene.add(g); const o = { group: g, pads: [] };
  scene.add(skyDome([[0, '#4aa8d8'], [0.36, '#8fcde6'], [0.47, '#ffd9a0'], [0.52, '#ffb27a'], [0.62, '#ffc99a'], [1, '#ffdcb8']]));
  scene.background = new THREE.Color(0xffd7a8); scene.fog = new THREE.Fog(0xffd2a0, 210, 470);
  const st = sandTex(); st.repeat.set(380 / 40, 380 / 40);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(200, 48), new THREE.MeshLambertMaterial({ map: st })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.02; floor.receiveShadow = true; g.add(floor);
  // distant mountain ring
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + rnd() * 0.1, r = 188 + rnd() * 10, w = 26 + rnd() * 20, h = 18 + rnd() * 22; for (let k = 0; k < 6; k++) { const ww = w * (1 - k / 6.5); WB(g, Math.cos(a) * r, k * h / 6, Math.sin(a) * r, ww, h / 6, ww, k > 4 ? 0xf3ecff : [0x9a86c9, 0xa593d4, 0x8d79bd][i % 3]); } }

  /* ---- road ---- */
  const N = 520, slabs = [], rails = [], skirts = [], dash = [], dummy = new THREE.Object3D(); dummy.rotation.order = 'YXZ';
  const tint = (c, k) => new THREE.Color(c).multiplyScalar(k);
  for (let i = 0; i < N; i++) {
    const a = TP(i / N), b = TP((i + 1) / N), um = (i + 0.5) / N;
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, hl = Math.hypot(dx, dz), len = Math.hypot(hl, dy);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, mz = (a.z + b.z) / 2, yaw = Math.atan2(dx, dz), pit = Math.atan2(dy, hl);
    let col = i % 2 ? 0xb4795a : 0xc4876a; const z = zoneAt(um); if (z) col = i % 2 ? z.c : tint(z.c, 1.07).getHex();
    slabs.push({ x: mx, y: my - 0.15, z: mz, yaw, pit, len: len + 0.06, col, w: TW });
    for (const s of [-1, 1]) rails.push({ x: mx + a.lx * s * (TW / 2 + 0.3), y: my + 0.28, z: mz + a.lz * s * (TW / 2 + 0.3), yaw, pit, len: len + 0.02, col: i % 2 ? 0xf3ecd8 : 0x8a5a33, h: 0.85 });
    if (i % 3 === 0 && !z) for (const k of [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]) dash.push({ x: mx + a.lx * k * TW / 12, y: my + 0.02, z: mz + a.lz * k * TW / 12, yaw, pit, len: 1.2, col: 0xfff0d0, w: 0.16, h: 0.3 });
    if (my > 0.35) skirts.push({ x: mx, y: (my - 0.35) / 2, z: mz, yaw, h: my - 0.35, len, col: [0x9a7a60, 0x8a6b55, 0xaa8a70][i % 3], w: TW * 0.9 });
  }
  const TRK = trackTex();
  const SLAB = (arr, w0, tex) => {
    const mesh = new THREE.InstancedMesh(BOX, new THREE.MeshLambertMaterial(tex ? { color: 0xffffff, map: tex } : { color: 0xffffff }), arr.length); mesh.castShadow = true; mesh.receiveShadow = true;
    arr.forEach((s, i) => { dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(-(s.pit || 0), s.yaw, 0); dummy.scale.set(s.w || w0 || 0.4, s.h || (w0 ? 0.4 : 0.3), s.len); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); mesh.setColorAt(i, new THREE.Color(s.col)); });
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; g.add(mesh);
  };
  SLAB(slabs, 0, TRK); SLAB(rails, 0.9); SLAB(skirts); SLAB(dash);
  // tar bubbles and sand ripples
  for (const z of ZONES) for (let i = 0; i < (z.k === 'goo' ? 90 : 60); i++) { const u = z.a + rnd() * (z.b - z.a), p = TP(u), l = (rnd() - 0.5) * (TW - 0.8);
    if (z.k === 'goo') SPH(g, p.x + p.lx * l, p.y + 0.15 + rnd() * 0.2, p.z + p.lz * l, 0.25 + rnd() * 0.3, 0x2c2236, { transparent: true, opacity: 0.85 });
    else WB(g, p.x + p.lx * l, p.y, p.z + p.lz * l, 1.2 + rnd(), 0.14, 0.3, 0xcfa862); }
  // boost pads
  for (const u of BOOST_PADS) { const p = TP(u), grp = new THREE.Group(); placeAt(grp, p, 0, 0.08); g.add(grp); WB(grp, 0, 0, 0, TW * 0.8, 0.06, 4.6, 0xffe14d, { emissive: 0x665200 });
    for (let k = 0; k < 3; k++) for (const lat of [-10.5, -7, -3.5, 0, 3.5, 7, 10.5]) for (const s of [-1, 1]) { const c = WB(grp, lat + s * 0.45, 0.06, -1.0 + k * 1.0, 1.2, 0.07, 0.24, 0xff7a00); c.rotation.y = s * 0.8; } }
  // start arch: stone pillars with a checker banner
  { const p = TP(START_U), grp = new THREE.Group(); placeAt(grp, p, 0, 0); g.add(grp);
    for (const s of [-1, 1]) { for (let k = 0; k < 9; k++) WB(grp, s * (TW / 2 + 1.0), k * 1.3, 0, 1.9 - (k % 2) * 0.2, 1.3, 1.9, [0x9a8878, 0xb3a18c, 0x8a7a69][k % 3]); fern(grp, s * (TW / 2 + 1), 0.6, 1.6); WB(grp, s * (TW / 2 + 1.0), 11.7, 0, 2.6, 0.6, 2.6, 0x6ea85a); }
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(TW + 3.4, 1.6), new THREE.MeshBasicMaterial({ map: checkerTex(), side: THREE.DoubleSide })); ban.position.set(0, 12.6, 0); grp.add(ban); WB(grp, 0, 11.8, 0, TW + 3.6, 0.3, 0.3, 0xf3ecd8);
    WB(grp, 0, 0.03, 0, TW, 0.04, 0.6, 0xffffff); }

  /* ---- scenery ---- */
  const vol = volcano(g);
  const spots = []; for (let i = 0; i < TABLE.length; i += 3) spots.push(TABLE[i]);
  const clear = (x, z, m) => { for (const p of spots) if (Math.hypot(p.x - x, p.z - z) < TW / 2 + m) return false; return Math.hypot(x - vol.cx, z - vol.cz) > 30; };
  const props = []; // [x,z,radius] kept clear of the grandstands
  bronto(g, -150, -70, 1.1, 1.6, 0x58c26b); bronto(g, 150, 70, -2.0, 1.8, 0xffb347); bronto(g, 20, -150, 0.2, 1.4, 0x6ec3ff); bronto(g, -40, 150, 3.2, 1.5, 0xb388ff);
  [[-150, -70, 22], [150, 70, 24], [20, -150, 20], [-40, 150, 20]].forEach(q => props.push(q));
  let placed = 0; for (let tries = 0; tries < 900 && placed < 70; tries++) {
    const a = rnd() * 6.283, r = 25 + rnd() * 150, x = Math.cos(a) * r * 1.25, z = Math.sin(a) * r * 0.95; if (Math.hypot(x, z) > 175 || !clear(x, z, 6) || props.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2])) continue;
    const k = (rnd() * 8) | 0; placed++; props.push([x, z, 5]);
    if (k < 3) palm(g, x, z, 7 + rnd() * 5, (rnd() - 0.5) * 2); else if (k < 5) fern(g, x, z, 1.6 + rnd() * 1.4); else if (k < 7) rock(g, x, z, 1.2 + rnd() * 1.6); else if (k === 7 && rnd() < 0.5) bones(g, x, z, rnd() * 6); else nest(g, x, z); }
  T.sparkles(g, 70, 0, 8, 0, [200, 26, 130]);
  const crowd = buildCrowd(g, [[vol.cx, vol.cz, 34], ...props.map(q => [q[0], q[1], q[2]])], { decor: false, bx: 170, bz: 120 });
  o.update = (t, pl) => { crowd.update(t, pl); vol.lava.material.emissiveIntensity = 0.8 + 0.4 * Math.sin(t * 3);
    vol.puffs.forEach(sp => { const k = (sp.userData.ph + t * 0.06) % 1; sp.position.set(vol.cx + Math.sin(k * 5 + sp.userData.ph * 9) * 3, vol.top + 1 + k * 24, vol.cz); const sc = 5 + k * 16; sp.scale.set(sc, sc, 1); sp.material.opacity = Math.sin(k * 3.14) * 0.7; }); };
  o.crowdInfo = crowd.stands + ' stands';
  o.light = T.lights(scene, { pos: [-70, 90, 80], ext: 175, map: 2048, hemi: 0.6, amb: 0.18, sunI: 0.95, sun: 0xffd9a0, sky: 0xd8ecff, ground: 0xc79a6a });
  { const fill = new THREE.DirectionalLight(0xffa070, 0.3); fill.position.set(60, 30, -40); scene.add(fill); }
  return o;
}
