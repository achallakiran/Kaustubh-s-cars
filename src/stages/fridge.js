// Frosty Fridge: racing inside a giant open fridge. Top glass shelf -> frosty chute -> icy freezer chicanes -> crisper ramp.
// Decided here and applied by race.js:
//  - stage.surface(dd, lat): grip (glass 1, frost 0.65, ice 0.35, melt puddles 0.15) and bend curvature, for sliding
//  - half tracks: the road table marks gaps that cover only one side; here we draw the solid half, the jagged broken edge and the warnings
//  - ice-cube dispensers: volleys of cubes on a fixed rhythm; shadow, landing, skid, sit, shatter, melt puddle (stage.hazards)
//  - stage.aiAvoid: keep to the solid side of half tracks, slow for icy bends (difficulty-based mistakes), dodge cubes
import * as T from '../voxel/toolkit.js';
import { Audio } from '../core/audio.js';
import { TABLE, LAPLEN, START_U, BOOST_PADS, GAPS, EXTRA, startDist } from '../race/track.js';
const THREE = window.THREE;
const { WB } = T;
let sd = 41; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;
const ZC = { glass: 0x6fd8f4, frost: 0xdcecff, ice: 0x9fd0ff };

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function deckTex() {   // white edge lines, faint centre dashes, frosty speckles and hairline cracks; tinted per zone by vertex colour
  const [c, x] = canvas(256, 512); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 512);
  for (let k = 0; k < 700; k++) { x.fillStyle = `rgba(150,190,230,${0.08 + rnd() * 0.18})`; x.fillRect(rnd() * 256, rnd() * 512, 2 + rnd() * 3, 2 + rnd() * 3); }
  x.strokeStyle = 'rgba(120,170,220,.35)'; x.lineWidth = 1.5; for (let k = 0; k < 10; k++) { x.beginPath(); let px = rnd() * 256, py = rnd() * 512; x.moveTo(px, py); for (let s = 0; s < 4; s++) { px += (rnd() - 0.5) * 60; py += (rnd() - 0.5) * 60; x.lineTo(px, py); } x.stroke(); }
  x.fillStyle = 'rgba(255,255,255,.95)'; x.fillRect(10, 0, 8, 512); x.fillRect(238, 0, 8, 512);
  x.fillStyle = 'rgba(90,150,220,.55)'; x.fillRect(124, 40, 8, 170); x.fillRect(124, 296, 8, 170);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function crackTex() {
  const [c, x] = canvas(256, 256); x.clearRect(0, 0, 256, 256); x.strokeStyle = 'rgba(30,60,110,.85)'; x.lineWidth = 3;
  for (let k = 0; k < 7; k++) { x.beginPath(); x.moveTo(128, 128); let px = 128, py = 128, a = k / 7 * TAU; for (let s = 0; s < 6; s++) { a += (rnd() - 0.5) * 0.9; px += Math.cos(a) * 20; py += Math.sin(a) * 20; x.lineTo(px, py); } x.stroke(); }
  return new THREE.CanvasTexture(c);
}
function cautionTex() { const [c, x] = canvas(128, 32); for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#222' : '#ffd23f'; x.beginPath(); x.moveTo(k * 16, 0); x.lineTo(k * 16 + 16, 0); x.lineTo(k * 16, 32); x.lineTo(k * 16 - 16, 32); x.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t; }
function stripC(sections, colorOf) {
  const n = sections.length, pos = [], uv = [], col = [], idx = [], cc = new THREE.Color();
  sections.forEach((s, i) => { pos.push(...s[0], ...s[1]); uv.push(s.u0 ?? 0, s.v, s.u1 ?? 1, s.v); if (colorOf) { cc.setHex(colorOf(s)); col.push(cc.r, cc.g, cc.b, cc.r, cc.g, cc.b); } if (i < n - 1 && !s.brk) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (colorOf) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function buildFridgeStage(scene) {
  const g = new THREE.Group(); scene.add(g); const o = { group: g };
  const N = TABLE.length, DS = LAPLEN / N, STEPI = 2, LV = EXTRA.levels;
  const P = (i, a, b) => { const t = TABLE[((i % N) + N) % N]; return [t.x + t.lx * a + t.ux * b, t.y + t.ly * a + t.uy * b, t.z + t.lz * a + t.uz * b]; };
  const halfAt = d => GAPS.find(q => q.half && d > q.a * LAPLEN && d < q.b * LAPLEN);
  scene.background = new THREE.Color(0x8ab8e0); scene.fog = new THREE.Fog(0x9cc4ea, 200, 520);

  /* ---------- the fridge interior: walls, ceiling lamp, glass shelf plate, freezer floor ---------- */
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9; for (const t of TABLE) { minX = Math.min(minX, t.x); maxX = Math.max(maxX, t.x); minZ = Math.min(minZ, t.z); maxZ = Math.max(maxZ, t.z); }
  const X0 = minX - 45, X1 = maxX + 45, Z0 = minZ - 45, Z1 = maxZ + 55, H = 110, CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2;
  { const wm = new THREE.MeshLambertMaterial({ color: 0xa9c9ea, emissive: 0x1a2a40, side: THREE.DoubleSide });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, H), wm); back.position.set(CX, H / 2, Z0); g.add(back);
    for (const x of [X0, X1]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(Z1 - Z0, H), wm); sw.rotation.y = Math.PI / 2; sw.position.set(x, H / 2, CZ); g.add(sw); }
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), wm); ceil.rotation.x = Math.PI / 2; ceil.position.set(CX, H, CZ); g.add(ceil);
    // frosty freezer floor
    const [c, x] = canvas(256, 256); x.fillStyle = '#5f8fc4'; x.fillRect(0, 0, 256, 256); for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(230,245,255,${rnd() * 0.35})`; x.fillRect(rnd() * 256, rnd() * 256, 3, 3); }
    const ft = new THREE.CanvasTexture(c); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(12, 6);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), new THREE.MeshLambertMaterial({ map: ft })); fl.rotation.x = -Math.PI / 2; fl.position.set(CX, 0, CZ); fl.receiveShadow = true; g.add(fl);
    // the big glass shelf at top-shelf height, over the near half of the fridge (the top-shelf straight runs along it)
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(Math.max(40, maxX - minX - 2 * LV.R_END - 6), 0.6, Z1 - 12), new THREE.MeshPhongMaterial({ color: 0xbfefff, emissive: 0x3a6a8a, shininess: 120, transparent: true, opacity: 0.55, depthWrite: false }));
    shelf.position.set(CX, LV.Y_TOP - 0.8, Z1 - (Z1 - 12) / 2); g.add(shelf); const rim = new THREE.Mesh(new THREE.BoxGeometry(shelf.geometry.parameters.width + 1, 1.2, 1.2), new THREE.MeshLambertMaterial({ color: 0xffffff })); rim.position.set(CX, LV.Y_TOP - 0.8, 12); g.add(rim);
    // fridge lamp
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(30, 3, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); lamp.position.set(CX, H - 1.6, Z0 + 30); g.add(lamp);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xe8f6ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.set(140, 90, 1); gl.position.set(CX, H - 8, Z0 + 34); g.add(gl); }
  function glowTex() { if (glowTex.t) return glowTex.t; const [c, x] = canvas(128, 128), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(220,240,255,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return (glowTex.t = new THREE.CanvasTexture(c)); }

  /* ---------- the road: deck tinted by zone, drawn only on the solid side of half tracks; walls missing on the broken side ---------- */
  const deckMat = new THREE.MeshPhongMaterial({ map: deckTex(), vertexColors: true, shininess: 90, specular: 0x88aacc, emissive: 0x0a1420, side: THREE.DoubleSide });
  const TH = 0.7, WH = 0.9;
  const deck = [], under = [], wl = [[], []], cap = [[], []];
  for (let i = 0; i <= N; i += STEPI) { const t = TABLE[i % N], hw = t.hw, d = (i * DS) % LAPLEN, q = halfAt(d), v = i * DS;
    let l0 = -hw, l1 = hw; if (q) { if (q.out > 0) l1 = q.l0; else l0 = q.l1; }
    deck.push(Object.assign([P(i, l0, 0), P(i, l1, 0)], { v: v / 14, u0: (l0 + hw) / (2 * hw), u1: (l1 + hw) / (2 * hw), z: t.zone, gr: t.grip }));
    under.push(Object.assign([P(i, l1 + 0.3, -TH), P(i, l0 - 0.3, -TH)], { v: v / 14, z: t.zone }));
    for (const s of [0, 1]) { const side = s ? 1 : -1, broken = q && q.out === side, e = side > 0 ? l1 : l0;
      wl[s].push(Object.assign(side > 0 ? [P(i, e, broken ? -TH : WH), P(i, e, -TH)] : [P(i, e, -TH), P(i, e, broken ? -TH : WH)], { v, z: t.zone }));
      cap[s].push(Object.assign(side > 0 ? [P(i, e - 0.1, broken ? -TH : WH), P(i, e + 0.5, broken ? -TH : WH)] : [P(i, e - 0.5, broken ? -TH : WH), P(i, e + 0.1, broken ? -TH : WH)], { v })); } }
  const zcol = s => s.z === 'ice' ? ZC.ice : s.z === 'frost' ? ZC.frost : ZC.glass;
  { const m = new THREE.Mesh(stripC(deck, zcol), deckMat); m.receiveShadow = true; g.add(m); }
  g.add(new THREE.Mesh(stripC(under), new THREE.MeshLambertMaterial({ color: 0x6a9ccc, emissive: 0x10203a, side: THREE.DoubleSide })));
  const wallMat = new THREE.MeshLambertMaterial({ color: 0xf4faff, emissive: 0x2a3a50, side: THREE.DoubleSide }), capMat = new THREE.MeshLambertMaterial({ color: 0x2f9ae8, emissive: 0x0a3a70, side: THREE.DoubleSide });
  for (const s of [0, 1]) { g.add(new THREE.Mesh(stripC(wl[s]), wallMat)); g.add(new THREE.Mesh(stripC(cap[s]), capMat)); }

  /* ---------- broken edges: jagged ice / glass shards along the break, cracks and caution stripes before it ---------- */
  { const shards = []; const crk = crackTex(), ct = cautionTex();
    for (const q of GAPS) { if (!q.half) continue; const A = q.a * LAPLEN, B = q.b * LAPLEN, edge = q.out > 0 ? q.l0 : q.l1;
      for (let d = A; d < B; d += 1.4) { const i = Math.round(d / DS) % N, p = P(i, edge + q.out * (0.2 + rnd() * 0.5), -0.1); shards.push([p, 0.8 + rnd() * 1.6, rnd() * TAU, q.kind]); }
      for (let k = 0; k < 4; k++) { const d = A - 6 - k * 6, i = Math.round(d / DS) % N, t = TABLE[i], p = P(i, edge * (0.5 + k * 0.12) + q.out * 2, 0.06);   // spreading cracks
        const cm = new THREE.Mesh(new THREE.PlaneGeometry(6 + k, 6 + k), new THREE.MeshBasicMaterial({ map: crk, transparent: true, depthWrite: false, opacity: 0.9 - k * 0.15 })); cm.position.set(p[0], p[1], p[2]); cm.rotation.order = 'YXZ'; cm.rotation.set(-Math.PI / 2, Math.atan2(t.tx, t.tz), 0); g.add(cm); }
      const sec = []; for (let d = A - 24; d <= A; d += 1) { const i = Math.round(d / DS) % N, t = TABLE[i], e = q.out * t.hw; sec.push(Object.assign([P(i, e - q.out * 1.6, 0.07), P(i, e - q.out * 0.2, 0.07)], { v: (d - A) / 2 })); }
      if (q.out < 0) sec.forEach(s => s.reverse()); const sm = new THREE.Mesh(stripC(sec), new THREE.MeshBasicMaterial({ map: ct, side: THREE.DoubleSide })); g.add(sm); }
    const im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.7, 1, 4), new THREE.MeshPhongMaterial({ color: 0xd8f2ff, emissive: 0x3a6a8a, shininess: 100 }), shards.length || 1), dm = new THREE.Object3D();
    shards.forEach((s, k) => { dm.position.set(s[0][0], s[0][1] + s[1] * 0.2, s[0][2]); dm.scale.set(1, s[1], 1); dm.rotation.set(rnd() * 0.6 - 0.3, s[2], rnd() * 0.6 - 0.3); dm.updateMatrix(); im.setMatrixAt(k, dm.matrix); }); im.count = shards.length; im.frustumCulled = false; g.add(im); }

  /* ---------- supports: frosty pillars under raised road, where nothing is below ---------- */
  { const cols = []; for (let i = 0; i < N; i += 24) { const t = TABLE[i]; if (t.y < 4.5) continue; const q = halfAt((i * DS) % LAPLEN); const l = q ? -q.out * t.hw * 0.5 : 0; const p = P(i, l, 0); cols.push([p[0], p[2], t.y - TH]); }
    const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.9, 1.2, 1, 10), new THREE.MeshLambertMaterial({ color: 0xe8f4ff, emissive: 0x4a6a8a }), cols.length || 1), d = new THREE.Object3D();
    cols.forEach((c, k) => { d.position.set(c[0], c[2] / 2, c[1]); d.scale.set(1, c[2], 1); d.updateMatrix(); m.setMatrixAt(k, d.matrix); }); m.count = cols.length; m.frustumCulled = false; g.add(m); }

  /* ---------- boost pads ---------- */
  { const [c, x] = canvas(128, 128); x.fillStyle = '#7fd8ff'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#ffffff'; x.lineWidth = 12; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(14, 20 + i * 40); x.lineTo(64, 4 + i * 40); x.lineTo(114, 20 + i * 40); x.stroke(); }
    o.padMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide });
    for (const bu of BOOST_PADS) { const i0 = Math.round(bu * N), sec = []; for (let k = 0; k <= 12; k++) { const i = i0 + k, hw = TABLE[i % N].hw - 1.6; sec.push(Object.assign([P(i, -hw, 0.06), P(i, hw, 0.06)], { v: k / 12 })); } g.add(new THREE.Mesh(stripC(sec), o.padMat)); } }

  /* ---------- start arch: two milk bottles and a banner ---------- */
  { const i = Math.round(START_U * N) % N, t = TABLE[i], gr = new THREE.Group(); gr.position.set(t.x, t.y, t.z); gr.rotation.y = Math.atan2(t.tx, t.tz); g.add(gr); const w = t.hw + 2.6;
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 11, 14), new THREE.MeshLambertMaterial({ color: 0xffffff })); b.position.set(s * w, 5.5, 0); gr.add(b); const cp = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.2, 12), new THREE.MeshLambertMaterial({ color: 0x4da6ff })); cp.position.set(s * w, 11.6, 0); gr.add(cp); }
    const [c, x] = canvas(1024, 128); x.fillStyle = '#eaf6ff'; x.fillRect(0, 0, 1024, 128); x.font = '900 72px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#2a7ad8'; x.fillText('FROSTY FRIDGE', 512, 66);
    const bn = new THREE.Mesh(new THREE.PlaneGeometry(2 * w - 2, 3.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide })); bn.position.set(0, 9.4, 0); bn.rotation.y = Math.PI; gr.add(bn); }

  /* ---------- fridge food scenery (kept clear of the road) ---------- */
  const far = (x, z) => { let b = 1e9; for (let i = 0; i < N; i += 8) { const t = TABLE[i], d = Math.hypot(t.x - x, t.z - z) - t.hw; if (d < b) b = d; } return b; };
  const spot = (minD, ymin) => { for (let k = 0; k < 400; k++) { const x = X0 + 12 + rnd() * (X1 - X0 - 24), z = Z0 + 12 + rnd() * (Z1 - Z0 - 24); if (far(x, z) > minD) return [x, z]; } return null; };
  o.jellies = [];
  for (let k = 0; k < 3; k++) { const s = spot(14); if (!s) continue; const m = new THREE.Mesh(new THREE.CylinderGeometry(7, 8, 1.2, 20), new THREE.MeshLambertMaterial({ color: 0xffffff })); m.position.set(s[0], 0.6, s[1]); g.add(m);   // milk carton
    const ca = new THREE.Group(); ca.position.set(s[0], 0, s[1]); ca.rotation.y = rnd() * 3; g.add(ca); WB(ca, 0, 1.2, 0, 10, 24, 10, 0xffffff); const roof = WB(ca, 0, 25.2, 0, 10, 4, 7, 0xf2f2f2); roof.rotation.x = 0.0; WB(ca, 0, 10, 5.05, 10, 8, 0.2, 0x4da6ff); }
  for (let k = 0; k < 4; k++) { const s = spot(12); if (!s) continue; const col = [0xff9a3c, 0x7fd36b, 0xff5d73, 0xffd23f][k], bt = new THREE.Group(); bt.position.set(s[0], 0, s[1]); g.add(bt);   // juice bottles
    const b = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 22, 16), new THREE.MeshPhongMaterial({ color: col, transparent: true, opacity: 0.8, shininess: 80 })); b.position.y = 11; bt.add(b); const nk = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 4, 6, 16), b.material); nk.position.y = 25; bt.add(nk); const cp = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 2, 12), new THREE.MeshLambertMaterial({ color: 0xffffff })); cp.position.y = 29; bt.add(cp); }
  for (let k = 0; k < 3; k++) { const s = spot(14); if (!s) continue; const jr = new THREE.Group(); jr.position.set(s[0], 0, s[1]); g.add(jr);   // jars
    const b = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 12, 16), new THREE.MeshPhongMaterial({ color: [0xff5d73, 0xffb347, 0xb388ff][k], transparent: true, opacity: 0.75, shininess: 90 })); b.position.y = 6; jr.add(b); const lid = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 5.3, 2, 16), new THREE.MeshLambertMaterial({ color: 0xff3a3a })); lid.position.y = 13; jr.add(lid); }
  { const s = spot(16); if (s) { const et = new THREE.Group(); et.position.set(s[0], 0, s[1]); g.add(et); WB(et, 0, 0, 0, 26, 3, 14, 0xd9c2a0); for (let r = 0; r < 2; r++) for (let q = 0; q < 4; q++) { const e = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 10), new THREE.MeshLambertMaterial({ color: 0xfff4e0 })); e.scale.y = 1.3; e.position.set(-9 + q * 6, 4.6, -3 + r * 6); et.add(e); } } }
  for (let k = 0; k < 2; k++) { const s = spot(12); if (!s) continue; const j = new THREE.Mesh(new THREE.BoxGeometry(8, 7, 8), new THREE.MeshPhongMaterial({ color: k ? 0x7fd36b : 0xff4f6a, transparent: true, opacity: 0.8, shininess: 120 })); j.position.set(s[0], 3.5, s[1]); g.add(j); o.jellies.push(j); }
  { const pts = []; for (let k = 0; k < 160; k++) { const s = spot(6); if (s) pts.push(s); } const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshLambertMaterial({ color: 0x6fcf4a, emissive: 0x1a3a10 }), pts.length || 1), d = new THREE.Object3D();   // frozen peas
    pts.forEach((p, k) => { d.position.set(p[0], 0.9, p[1]); d.updateMatrix(); im.setMatrixAt(k, d.matrix); }); im.count = pts.length; im.frustumCulled = false; g.add(im); }
  // falling frost flakes
  { const pos = []; for (let k = 0; k < 500; k++) pos.push(X0 + rnd() * (X1 - X0), rnd() * H, Z0 + rnd() * (Z1 - Z0)); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    o.flakes = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.7, transparent: true, opacity: 0.85, depthWrite: false })); g.add(o.flakes); }

  /* ---------- ice-cube dispensers (pure functions of the race clock) ---------- */
  // each dispenser covers a stretch of road; every PERIOD it fires a volley of 3 cubes: flight with a landing shadow, land, skid forward, sit, shatter; a melt puddle stays a while
  const IC = { PERIOD: 7.5, FLY: 1.1, SKID: 0.9, SIT: 1.8, PUD: 4.5, DELAY: 4, J: 2 };
  const lapZ = EXTRA.zones; const zd = k => [lapZ[k].a * LAPLEN, lapZ[k].b * LAPLEN];
  const iceA = lapZ.findIndex(z => z.zone === 'ice'), iceB = lapZ.length - 2;   // first and last ice segments
  const covers = [[zd(0)[0] + 60, zd(0)[1] - 40], [zd(iceA)[0] + 5, zd(iceA + 3)[1]], [zd(iceA + 4)[0], zd(iceB)[1] - 5], [zd(lapZ.length - 1)[0] + 30, zd(lapZ.length - 1)[1] - 40]];
  const DISP = covers.map(([a, b], k) => { const mid = (a + b) / 2, i = Math.round(mid / DS) % N, t = TABLE[i], side = k % 2 ? 1 : -1, p = P(i, side * (t.hw + 22), 0); return { a, b, off: k * 1.55, x: p[0], y: Math.max(t.y + 16, 18), z: p[2], side, k }; });
  DISP.forEach(dp => { const gr = new THREE.Group(); gr.position.set(dp.x, 0, dp.z); g.add(gr); WB(gr, 0, 0, 0, 8, dp.y - 2, 8, 0xe8f4ff, { emissive: 0x3a5a7a }); WB(gr, 0, dp.y - 2, 0, 12, 8, 12, 0x9fc8ee, { emissive: 0x2a4a6a });
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(5, 4, 5), new THREE.MeshBasicMaterial({ color: 0x4da6ff })); mouth.position.y = dp.y + 6.5; gr.add(mouth); dp.light = mouth; });
  const cubeAt = (dp, n, j, t) => {   // cube j of volley n from dispenser dp, at time t
    const t0 = IC.DELAY + dp.off + n * IC.PERIOD, m = t - t0; if (n < 0 || m < 0 || m > IC.FLY + IC.SKID + IC.SIT + IC.PUD) return null;
    const h1 = hash(dp.k * 1000 + n * 7 + j), h2 = hash(dp.k * 2000 + n * 13 + j * 3 + 1);
    const d0 = dp.a + (dp.b - dp.a) * ((j + h1) / IC.J), i0 = Math.round(d0 / DS) % N, q0 = halfAt(d0), hw = TABLE[i0].hw - 1.6;
    let lat = -hw + 2 * hw * h2; if (q0) lat = clamp(lat, q0.out > 0 ? -hw : q0.l1 + 1.5, q0.out > 0 ? q0.l0 - 1.5 : hw);
    let st, d = d0, fly = 0; if (m < IC.FLY) { st = 'fly'; fly = m / IC.FLY; } else if (m < IC.FLY + IC.SKID) { st = 'skid'; const f = (m - IC.FLY) / IC.SKID; d = d0 + 6 * (1 - (1 - f) * (1 - f)); } else if (m < IC.FLY + IC.SKID + IC.SIT) { st = 'sit'; d = d0 + 6; } else { st = 'pud'; d = d0 + 6; }
    return { st, d: d % LAPLEN, lat, fly, m, d0 };
  };
  const activeCubes = t => { const out = []; for (const dp of DISP) { const nn = Math.floor((t - IC.DELAY - dp.off) / IC.PERIOD); for (let n = nn - 2; n <= nn; n++) for (let j = 0; j < IC.J; j++) { const c = cubeAt(dp, n, j, t); if (c) { c.dp = dp; out.push(c); } } } return out; };
  const CUBES = 4 * 3 * IC.J, cubeIM = new THREE.InstancedMesh(new THREE.BoxGeometry(3.2, 3.2, 3.2), new THREE.MeshPhongMaterial({ color: 0x9fd8ff, emissive: 0x1a5ab0, specular: 0xffffff, shininess: 160 }), CUBES);
  const shadowIM = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: 0x0a1a40, transparent: true, opacity: 0.6, depthWrite: false }), CUBES);
  const pudIM = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20), new THREE.MeshPhongMaterial({ color: 0x8fd0ff, emissive: 0x3a7ab0, shininess: 160, transparent: true, opacity: 0.7, depthWrite: false }), CUBES);
  [cubeIM, shadowIM, pudIM].forEach(m => { m.frustumCulled = false; g.add(m); });
  const fx = T.Particles(g, 220), dmm = new THREE.Object3D(), Z0M = new THREE.Matrix4().makeScale(0, 0, 0), shattered = new Set();

  o.light = T.lights(scene, { pos: [60, 200, 80], ext: 240, map: 2048, hemi: 0.42, amb: 0.2, sunI: 0.75, sun: 0xeef6ff, sky: 0xdff0ff, ground: 0x4a6a90 });

  /* ---------- surface for the physics: grip and bend curvature, plus melt puddles ---------- */
  let cubesNow = [], tNow = 0;
  o.surface = (dd, lat) => { const t = TABLE[Math.round(dd / DS) % N]; let grip = t.grip;
    for (const c of cubesNow) if (c.st === 'pud' || c.st === 'sit') { if (c.st === 'pud' && c.m > IC.FLY + IC.SKID + IC.SIT + IC.PUD - 0.2) continue; const dl = Math.abs(((dd - c.d) % LAPLEN + LAPLEN * 1.5) % LAPLEN - LAPLEN / 2); if (c.st === 'pud' && dl < 3.2 && Math.abs(lat - c.lat) < 3.2) grip = Math.min(grip, 0.15); }
    return { grip, kl: t.kl }; };

  /* ---------- per frame ---------- */
  const carD = c => (((startDist + c.s) % LAPLEN) + LAPLEN) % LAPLEN;
  const wrapD = x => { x %= LAPLEN; if (x > LAPLEN / 2) x -= LAPLEN; if (x < -LAPLEN / 2) x += LAPLEN; return x; };
  let skidT = 0;
  o.update = (t, pl) => {
    tNow = t; cubesNow = activeCubes(t); let k = 0;
    for (let n = 0; n < CUBES; n++) { cubeIM.setMatrixAt(n, Z0M); shadowIM.setMatrixAt(n, Z0M); pudIM.setMatrixAt(n, Z0M); }
    for (const c of cubesNow) { if (k >= CUBES) break; const i = Math.round(c.d / DS) % N, p = P(i, c.lat, 0);
      if (c.st === 'fly') { const f = c.fly, x = c.dp.x + (p[0] - c.dp.x) * f, z = c.dp.z + (p[2] - c.dp.z) * f, y = c.dp.y + 6 + (p[1] + 1.3 - c.dp.y - 6) * f + 14 * 4 * f * (1 - f);
        dmm.position.set(x, y, z); dmm.rotation.set(t * 5 + c.lat, t * 3, 0); dmm.scale.setScalar(1); dmm.updateMatrix(); cubeIM.setMatrixAt(k, dmm.matrix);
        dmm.position.set(p[0], p[1] + 0.08, p[2]); dmm.rotation.set(-Math.PI / 2, 0, 0); dmm.scale.setScalar(0.8 + 1.6 * f); dmm.updateMatrix(); shadowIM.setMatrixAt(k, dmm.matrix); }
      else if (c.st === 'skid' || c.st === 'sit') { const tt = TABLE[i]; dmm.position.set(p[0], p[1] + 1.6, p[2]); dmm.rotation.set(0, Math.atan2(tt.tx, tt.tz) + c.lat, 0); dmm.scale.setScalar(1); dmm.updateMatrix(); cubeIM.setMatrixAt(k, dmm.matrix);
        if (c.st === 'skid' && Math.random() < 0.3) fx.emit(p[0], p[1] + 0.4, p[2], [0xffffff, 0xcfeaff], 2, 3, 1, 0.25, 0.35, 6); }
      else { const key = c.dp.k + ':' + c.d0; if (!shattered.has(key)) { shattered.add(key); if (shattered.size > 200) shattered.clear(); fx.emit(p[0], p[1] + 1, p[2], [0xffffff, 0xcfeaff, 0x9fd8ff], 18, 7, 5, 0.5, 0.6, 14); if (pl && pl.px != null && Math.hypot(pl.px - p[0], pl.pz - p[2]) < 60) Audio.tone(1800, 0.08, 'triangle', 0.12, -900); }
        const life = (c.m - IC.FLY - IC.SKID - IC.SIT) / IC.PUD; dmm.position.set(p[0], p[1] + 0.07, p[2]); dmm.rotation.set(-Math.PI / 2, 0, 0); dmm.scale.setScalar(3.2 * (1 - life * 0.4)); dmm.updateMatrix(); pudIM.setMatrixAt(k, dmm.matrix); }
      k++; }
    cubeIM.instanceMatrix.needsUpdate = shadowIM.instanceMatrix.needsUpdate = pudIM.instanceMatrix.needsUpdate = true;
    // volley cue: the dispenser mouth flashes just before and during a volley
    DISP.forEach(dp => { const m = ((t - IC.DELAY - dp.off) % IC.PERIOD + IC.PERIOD) % IC.PERIOD; dp.light.material.color.setHex(t > IC.DELAY - 1 && (m > IC.PERIOD - 0.8 || m < 0.3) ? (Math.sin(t * 40) > 0 ? 0xffffff : 0x4da6ff) : 0x4da6ff);
      if (t > IC.DELAY && m < 1 / 60 * 1.5 && pl && pl.px != null && Math.hypot(pl.px - dp.x, pl.pz - dp.z) < 120) Audio.tone(300, 0.12, 'square', 0.12, 200); });
    // sliding feel for the player: frost spray and a squeaky skid
    if (pl && pl.px != null && !pl.air && pl.grip != null && pl.grip < 0.8 && (Math.abs(pl.slideA || 0) > 0.12 || Math.abs(pl.vLat) > 3.5) && pl.v > 4) { for (const s of [-1, 1]) fx.emit(pl.px + (Math.random() - 0.5), pl.py + 0.3, pl.pz + (Math.random() - 0.5), [0xffffff, 0xdff2ff], 1, 3, 1.5, 0.25, 0.4, 4);
      skidT -= 1 / 60; if (skidT <= 0) { skidT = 0.22; Audio.tone(900 + Math.random() * 300, 0.08, 'sine', 0.06, -300); } }
    fx.update(1 / 60);
    o.jellies.forEach((j, n) => { const w = Math.sin(t * 6 + n) * 0.06; j.scale.set(1 + w, 1 - w, 1 + w); });
    const fp = o.flakes.geometry.attributes.position; for (let n = 0; n < fp.count; n++) { let y = fp.getY(n) - 0.08; if (y < 0) y = H; fp.setY(n, y); } fp.needsUpdate = true;
  };

  /* ---------- hits ---------- */
  o.hazards = (dt, t, cars, hit) => {
    for (const c of cars) c.cubeCd = Math.max(0, (c.cubeCd || 0) - dt);
    for (const cb of cubesNow) { if (cb.st !== 'skid' && cb.st !== 'sit') continue; for (const c of cars) { if (c.fin || c.pen > 0 || c.cubeCd > 0) continue; if (Math.abs(wrapD(carD(c) - cb.d)) < 2.4 && Math.abs(c.lat - cb.lat) < 2.4 && c.yOff < 1.6) { hit(c, 'cube', null); c.cubeCd = 1.6; } } }
  };

  /* ---------- AI: solid side of half tracks, careful speed on slippery bends, dodge cubes ---------- */
  o.aiAvoid = (c, miss) => {
    const d = carD(c);
    let lat = null, vcap = null;
    for (const q of GAPS) { if (!q.half) continue; const a = wrapD(q.a * LAPLEN - d), b = wrapD(q.b * LAPLEN - d); if (a < 45 && b > -2) { lat = q.safe; break; } }
    // speed for the slippiest bend in the next 30 m (sometimes a racer is over-confident, more often on easy)
    let worst = 0, wg = 1; for (let k = 4; k <= 30; k += 4) { const tt = TABLE[Math.round(((d + k) % LAPLEN) / DS) % N]; const s = Math.abs(tt.kl) * (1 - tt.grip); if (s > worst) { worst = s; wg = tt.grip; } }
    if (worst > 0.0005) { const sec = Math.floor(d / 60); if (c.iceSec !== sec) { c.iceSec = sec; c.iceBold = Math.random() < miss * 1.6; }
      if (!c.iceBold) { const kR = 12 * (wg * wg * 0.8 + 0.06), cap = 10.5 * (0.45 + 0.55 * wg) * 0.5; vcap = Math.max(5.5, Math.sqrt(cap * kR / (worst * 10))); } }
    for (const cb of cubesNow) { if (cb.st === 'pud') continue; const a = wrapD(cb.d - d); if (a < 2 || a > 22) continue; if (Math.abs(cb.lat - (lat ?? c.lat)) < 3.2) { if (c.cubeEp !== cb.d0) { c.cubeEp = cb.d0; c.cubeDodge = Math.random() > miss * 2; } if (c.cubeDodge) lat = cb.lat > (lat ?? c.lat) ? cb.lat - 4.5 : cb.lat + 4.5; break; } }
    if (lat == null && vcap == null) return null;
    return { lat, vcap, slow: false };
  };
  return o;
}
