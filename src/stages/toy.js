// Toy Town stage scenery (giant playroom floor) + road meshes built from the shared track data.
import * as T from '../voxel/toolkit.js';
import { buildCrowd } from './crowd.js';
import { TP, TW, GAP, ZONES, zoneAt, BOOST_PADS, START_U, LAPLEN, hasRoad, UC1, UC2, BRIDGE_H } from '../race/track.js';
const THREE = window.THREE;
const { B, WB, CYL, SPH, M, BOX } = T;

export function skyDome(stops) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256); stops.forEach(s => g.addColorStop(s[0], s[1])); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const m = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -10; return m;
}
export function stripeTex(a, b) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect(i * 16, 0, 16, 128); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; return t;
}
export function checkerTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#222' : '#fff'; x.fillRect(i * 16, j * 16, 16, 16); }
  return new THREE.CanvasTexture(c);
}
export const placeAt = (o, p, lat, up) => { o.position.set(p.x + p.lx * (lat || 0), p.y + (up || 0), p.z + p.lz * (lat || 0)); o.rotation.y = Math.atan2(p.tx, p.tz); };


function parquetTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  const cols = [['#e8b57c', '#dba46a'], ['#dfa66b', '#d19a60'], ['#eebd86', '#e2ae74'], ['#d89f66', '#cc935a']];
  let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < 8; r++) { const off = (r % 2) * 128; for (let i = -1; i < 4; i++) { const px = off + i * 256, py = r * 64, cc = cols[(r * 3 + i + 11) % 4], g = x.createLinearGradient(0, py, 0, py + 64); g.addColorStop(0, cc[0]); g.addColorStop(1, cc[1]); x.fillStyle = g; x.fillRect(px, py, 256, 64);
      x.strokeStyle = 'rgba(120,70,30,.13)'; x.lineWidth = 1; for (let k = 0; k < 7; k++) { const y = py + 6 + rn() * 52; x.beginPath(); x.moveTo(px + rn() * 40, y); x.bezierCurveTo(px + 80, y + (rn() - .5) * 5, px + 170, y + (rn() - .5) * 5, px + 256 - rn() * 40, y + (rn() - .5) * 3); x.stroke(); }
      x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(px, py, 256, 2); x.fillStyle = 'rgba(80,40,10,.35)'; x.fillRect(px, py + 62, 256, 2); x.fillRect(px, py, 2, 64); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function rugTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  const rings = [['#fff3d6', 0], ['#ff9ec0', 0.045], ['#fff3d6', 0.09], ['#8fd8c4', 0.13], ['#ffe08a', 0.18], ['#fff3d6', 0.22]];
  rings.forEach(r => { x.fillStyle = r[0]; x.beginPath(); x.ellipse(512, 256, 512 * (1 - r[1]), 256 * (1 - r[1]), 0, 0, 6.2832); x.fill(); });
  x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 5; x.setLineDash([14, 12]); x.beginPath(); x.ellipse(512, 256, 512 * 0.8, 256 * 0.8, 0, 0, 6.2832); x.stroke();
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.2832, rx = 512 * 0.94, ry = 256 * 0.94; x.fillStyle = ['#ff6b8b', '#4da6ff', '#ffd23f', '#7fd36b'][i % 4]; x.beginPath(); x.arc(512 + Math.cos(a) * rx * 0.97, 256 + Math.sin(a) * ry * 0.97, 7, 0, 6.2832); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
export function trackTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 512, 0); g.addColorStop(0, '#e9e9f2'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#e9e9f2'); x.fillStyle = g; x.fillRect(0, 0, 512, 64);
  x.fillStyle = 'rgba(40,60,120,.16)'; for (let k = 1; k < 12; k++) x.fillRect(k * 512 / 12 - 1.5, 0, 3, 64);
  x.fillStyle = 'rgba(255,255,255,.55)'; for (let k = 1; k < 12; k++) x.fillRect(k * 512 / 12 + 1.5, 0, 2, 64);
  x.fillStyle = 'rgba(20,40,110,.22)'; x.fillRect(0, 0, 512, 3); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(0, 3, 512, 3);
  for (let i = 0; i < 500; i++) { x.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.12) + ')'; x.fillRect(Math.random() * 512, Math.random() * 64, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}
export function cloudSprites(g) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  [[70, 78, 38], [112, 62, 48], [156, 70, 44], [190, 84, 30], [128, 88, 40]].forEach(b => { const gr = x.createRadialGradient(b[0], b[1], 2, b[0], b[1], b[2]); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 128); });
  const mat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false, opacity: 0.9 });
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832 + 0.3, r = 165, sp = new THREE.Sprite(mat); sp.position.set(Math.cos(a) * r, 30 + (i * 37 % 40), Math.sin(a) * r); sp.scale.set(70 + (i % 3) * 20, 30 + (i % 2) * 10, 1); sp.renderOrder = -9; g.add(sp); }
}

export function buildToyStage(scene) {
  const g = new THREE.Group(); scene.add(g); const o = { group: g, pads: [] };
  scene.add(skyDome([[0, '#6fb8ff'], [0.34, '#9fc4ff'], [0.46, '#d9c8ff'], [0.52, '#ffd3c4'], [0.62, '#ffe9c9'], [1, '#ffd6e8']])); scene.background = new THREE.Color(0xf3dff0); scene.fog = new THREE.Fog(0xf6dfe8, 200, 430); cloudSprites(g);
  const ft = parquetTex(); ft.repeat.set(270 / 16, 180 / 16);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(270, 180), new THREE.MeshLambertMaterial({ map: ft })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.02; floor.receiveShadow = true; g.add(floor);
  { const rug = new THREE.Mesh(new THREE.PlaneGeometry(262, 128), new THREE.MeshLambertMaterial({ map: rugTex() })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, -0.01, -2); rug.receiveShadow = true; g.add(rug); }
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(270, 60), new THREE.MeshLambertMaterial({ map: (() => { const t = stripeTex('#ffd6e8', '#ffeaf3'); t.repeat.set(40, 1); return t; })() })); wall.position.set(0, 30, -90); g.add(wall);
  WB(g, 0, 0, -89.4, 270, 4, 1, 0xfff4dc); WB(g, 0, 4, -89.5, 270, 0.8, 0.5, 0xffffff);
  const wl = new THREE.Mesh(new THREE.PlaneGeometry(180, 60), new THREE.MeshLambertMaterial({ map: (() => { const t = stripeTex('#d4f3ea', '#c3ecdf'); t.repeat.set(28, 1); return t; })() })); wl.rotation.y = Math.PI / 2; wl.position.set(-135, 30, 0); g.add(wl);
  WB(g, -30, 18, -89.2, 44, 26, 0.6, 0xffffff); const ws = new THREE.Mesh(new THREE.PlaneGeometry(40, 22), new THREE.MeshBasicMaterial({ color: 0x9fe0ff })); ws.position.set(-30, 19, -88.8); g.add(ws);

  /* ---- road: instanced slabs ---- */
  const N = 440, slabs = [], rails = [], skirts = [], dash = [], dummy = new THREE.Object3D(); dummy.rotation.order = 'YXZ';
  const inBridge = u => u > UC1 - 0.045 && u < UC1 + 0.045, tint = (c, k) => new THREE.Color(c).multiplyScalar(k);
  for (let i = 0; i < N; i++) {
    const a = TP(i / N), b = TP((i + 1) / N), um = (i + 0.5) / N; if (!hasRoad(um)) continue;
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, hl = Math.hypot(dx, dz), len = Math.hypot(hl, dy);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, mz = (a.z + b.z) / 2, yaw = Math.atan2(dx, dz), pit = Math.atan2(dy, hl);
    let col = i % 2 ? 0x3f8cff : 0x5a9bff; const z = zoneAt(um); if (z) col = i % 2 ? z.c : tint(z.c, 1.08).getHex(); if (inBridge(um)) col = [0xff4d6d, 0xff8a1f, 0xffd23f, 0x7fd36b, 0x4da6ff, 0xb388ff][i % 6];
    slabs.push({ x: mx, y: my - 0.15, z: mz, yaw, pit, len: len + 0.06, col, w: TW });
    for (const s of [-1, 1]) rails.push({ x: mx + a.lx * s * (TW / 2 + 0.3), y: my + 0.28, z: mz + a.lz * s * (TW / 2 + 0.3), yaw, pit, len: len + 0.02, col: i % 2 ? 0xe63946 : 0xffffff, h: 0.85 });
    if (i % 3 === 0 && !inBridge(um) && !zoneAt(um)) for (const k of [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]) dash.push({ x: mx + a.lx * k * TW / 12 - a.lx * 0.0, y: my + 0.02, z: mz + a.lz * k * TW / 12, yaw, pit, len: 1.2, col: 0xffffff, w: 0.16, h: 0.3 });
    if (my > 0.35 && !inBridge(um)) skirts.push({ x: mx, y: (my - 0.35) / 2, z: mz, yaw, h: my - 0.35, len, col: [0xffd23f, 0x4da6ff, 0xff4d6d, 0x7fd36b][i % 4], w: TW * 0.84 });
  }
  const TRK = trackTex();
  const SLAB = (arr, w0, tex) => {
    const mesh = new THREE.InstancedMesh(BOX, new THREE.MeshLambertMaterial(tex ? { color: 0xffffff, map: tex } : { color: 0xffffff }), arr.length); mesh.castShadow = true; mesh.receiveShadow = true;
    arr.forEach((s, i) => { dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(-(s.pit || 0), s.yaw, 0); dummy.scale.set(s.w || w0 || 0.4, s.h || (w0 ? 0.4 : 0.3), s.len); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); mesh.setColorAt(i, new THREE.Color(s.col)); });
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; g.add(mesh);
  };
  SLAB(slabs, 0, TRK); SLAB(rails, 0.9); SLAB(skirts); SLAB(dash);
  // goo bubbles and shag tufts
  { const prev = T.setShadows; for (let i = 0; i < 120; i++) { const u = 0.53 + Math.random() * 0.055, p = TP(u), l = (Math.random() - 0.5) * (TW - 0.6); WB(g, p.x + p.lx * l, p.y, p.z + p.lz * l, 0.18, 0.28 + Math.random() * 0.2, 0.18, [0x3fae52, 0x6bd47a, 0x2f9444][i % 3]); }
    for (let i = 0; i < 12; i++) { const u = 0.70 + Math.random() * 0.03, p = TP(u), l = (Math.random() - 0.5) * (TW - 0.6); SPH(g, p.x + p.lx * l, p.y + 0.3 + Math.random() * 0.5, p.z + p.lz * l, 0.2 + Math.random() * 0.25, 0xd1a8ff, { transparent: true, opacity: 0.75 }); } }
  // bridge pillars (toy block stacks), placed clear of the road underneath
  { const lower = []; for (let i = 0; i < 80; i++) { const p = TP(UC2 - 0.04 + i * 0.001); lower.push(p); }
    const clear = (x, z) => lower.every(p => Math.hypot(x - p.x, z - p.z) > TW / 2 + 2.2);
    for (const sx of [-1, 1]) for (const sa of [-1, 1]) for (let off = 12; off < 60; off += 2) { const b = TP(UC1 + sa * off / LAPLEN), px = b.x + b.lx * sx * (TW / 2 + 0.9), pz = b.z + b.lz * sx * (TW / 2 + 0.9);
      if (clear(px, pz) && b.y > BRIDGE_H - 0.6) { const n = Math.round(BRIDGE_H / 1.3); for (let k = 0; k < n; k++) T.abc(g, px - 0.65, k * 1.3, pz - 0.65, 1.3, [0xff4d6d, 0xffd23f, 0x4da6ff, 0x7fd36b, 0xb388ff][(k + sx + sa + 4) % 5], 'ABCDEFGH'[(k + off) % 8], 0.3 * k); break; } } }
  // boost pads (visual); logic uses BOOST_PADS
  for (const u of BOOST_PADS) { const p = TP(u), grp = new THREE.Group(); placeAt(grp, p, 0, 0.08); g.add(grp); WB(grp, 0, 0, 0, TW * 0.8, 0.06, 4.6, 0xffe14d, { emissive: 0x665200 });
    for (let k = 0; k < 3; k++) for (const lat of [-10.5, -7, -3.5, 0, 3.5, 7, 10.5]) for (const s of [-1, 1]) { const c = WB(grp, lat + s * 0.45, 0.06, -1.0 + k * 1.0, 1.2, 0.07, 0.24, 0xff7a00); c.rotation.y = s * 0.8; } }
  // kicker ramp lip before the gap
  if (GAP[0] < 1) { const p = TP(GAP[0] - 0.004), grp = new THREE.Group(); placeAt(grp, p, 0, 0); g.add(grp); WB(grp, 0, 0, 0, TW - 0.2, 0.5, 1.6, 0xffd23f); }
  // start gantry (tall: clears the chase camera)
  { const p = TP(START_U), grp = new THREE.Group(); placeAt(grp, p, 0, 0); g.add(grp);
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) T.abc(grp, s * (TW / 2 + 1.0), k * 1.3, 0, 1.3, [0xff4d6d, 0xffd23f, 0x4da6ff, 0x7fd36b][(k + (s > 0 ? 2 : 0)) % 4], 'STARTGOAL'[(k + (s > 0 ? 4 : 0)) % 9], 0);
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(TW + 3.4, 1.6), new THREE.MeshBasicMaterial({ map: checkerTex(), side: THREE.DoubleSide })); ban.position.set(0, 12.6, 0); grp.add(ban); WB(grp, 0, 11.8, 0, TW + 3.6, 0.3, 0.3, 0xffffff);
    WB(grp, 0, 0.03, 0, TW, 0.04, 0.6, 0xffffff); }
  // ball pit under the (later) shortcut + props
  { const cx = 46, cz = -7; CYL(g, cx, 0, cz, 6.4, 6.4, 0.9, 0xff9ec7, 24); CYL(g, cx, 0.9, cz, 6.4, 6.4, 0.2, 0xfff1b0, 24);
    const cols = [0xff4d6d, 0xffd23f, 0x4da6ff, 0x7fd36b, 0xb388ff, 0xffffff]; const pit = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 8, 6), new THREE.MeshLambertMaterial({ color: 0xffffff }), 120);
    for (let i = 0; i < 120; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 5.7; dummy.rotation.set(0, 0, 0); dummy.position.set(cx + Math.cos(a) * r, 0.6 + Math.random() * 0.5, cz + Math.sin(a) * r); dummy.scale.setScalar(1); dummy.updateMatrix(); pit.setMatrixAt(i, dummy.matrix); pit.setColorAt(i, new THREE.Color(cols[i % 6])); }
    g.add(pit); }
  T.teddy(g, -46, -3, 4.2, 0.9);
  [[-126, -60, 4], [-126, 8, 3.4], [-126, 54, 4], [124, -52, 3.4], [124, 22, 4], [124, 62, 3.6], [20, -80, 5], [-44, -82, 3.6], [70, -82, 4], [-76, 80, 4], [8, 82, 4.4], [76, 80, 3.6]].forEach((t, i) => { const n = 3 + (i % 3); for (let k = 0; k < n; k++) T.abc(g, t[0] - t[2] / 2 + (k % 2) * 0.4, k * t[2], t[1] - t[2] / 2, t[2], [0xff4d6d, 0xffd23f, 0x4da6ff, 0x7fd36b, 0xb388ff][(i + k) % 5], 'ABCDEFGH'[(i + k) % 8], k * 0.35); });
  T.balloons(g, -126, -22, 7); T.balloons(g, 124, -8, 6.5); T.balloons(g, 0, -84, 7);
  T.sparkles(g, 70, 0, 8, 0, [200, 26, 130]);
  { const crowd = buildCrowd(g, [[46, -7, 17], [-46, -3, 8], [0, 0, 0.1], ...[[-126, -60], [-126, 8], [-126, 54], [124, -52], [124, 22], [124, 62], [20, -80], [-44, -82], [70, -82], [-76, 80], [8, 82], [76, 80]].map(q => [q[0], q[1], 8])]); o.update = (t, pl) => crowd.update(t, pl); o.crowdInfo = crowd.stands + ' stands'; }
  o.light = T.lights(scene, { pos: [-80, 70, 55], ext: 135, map: 2048, hemi: 0.58, amb: 0.16, sunI: 0.95, sun: 0xffe0b0, sky: 0xcfdcff, ground: 0xb88a6a });
  { const fill = new THREE.DirectionalLight(0xa9c4ff, 0.28); fill.position.set(70, 40, -50); scene.add(fill); }
  return o;
}
