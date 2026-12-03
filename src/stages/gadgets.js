// Gadget Grid: a neon night-time track on a giant circuit board, built around a spinning TV tower with a friendly LED face.
// Hazards (all decided here, applied by race.js through stage.hazards / stage.aiAvoid):
//  - TV sparks: the TV turns slowly; every few seconds it charges (face scrunches, red rings on the road), then sprays sparks
//    that land in round spots along the direction it faces. A car in a live spot is stunned (shield blocks). Pure function of the clock.
//  - Plug pups: robot dogs on coiled cables plugged into sockets in the track walls. They bark, then lunge across part of the road
//    and get yanked back by the cable. Dodge only (steer away, brake or jump).
//  - Robot King's Static Wave: a ring of static spreading from the boss along the road that briefly stuns cars it crosses.
import * as T from '../voxel/toolkit.js';
import { part } from '../voxel/dinos.js';
import { strip } from './loop.js';
import { Audio } from '../core/audio.js';
import { TABLE, LAPLEN, START_U, BOOST_PADS, sampleAt, startDist } from '../race/track.js';
const THREE = window.THREE;
const { WB } = T;
let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;
const ADD = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };

/* ---------- textures ---------- */
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function glowTex(col) {
  const [c, x] = canvas(128, 128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}
function deckTex() {
  const [c, x] = canvas(256, 512), g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, '#121838'); g.addColorStop(0.5, '#1d2552'); g.addColorStop(1, '#121838'); x.fillStyle = g; x.fillRect(0, 0, 256, 512);
  x.fillStyle = '#3ff0ff'; x.fillRect(8, 0, 9, 512); x.fillRect(239, 0, 9, 512);                 // neon edge lines
  x.fillStyle = '#ff4fd8'; x.fillRect(26, 0, 3, 512); x.fillRect(227, 0, 3, 512);
  x.fillRect(123, 30, 10, 190); x.fillRect(123, 286, 10, 190);                                     // dashed centre line
  x.fillStyle = 'rgba(63,240,255,.18)'; for (const lx of [66, 186]) for (let y = 60; y < 512; y += 128) x.fillRect(lx, y, 4, 50);
  x.fillStyle = 'rgba(63,240,255,.55)'; x.fillRect(0, 0, 256, 3);                                  // seam between track pieces
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function circuitTex() {
  const [c, x] = canvas(1024, 1024); x.fillStyle = '#070b1e'; x.fillRect(0, 0, 1024, 1024);
  x.strokeStyle = 'rgba(80,90,180,.18)'; x.lineWidth = 1; for (let i = 0; i <= 1024; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 1024); x.moveTo(0, i); x.lineTo(1024, i); x.stroke(); }
  const cols = ['rgba(31,214,255,.75)', 'rgba(255,63,208,.7)', 'rgba(127,255,176,.55)'];
  for (let k = 0; k < 70; k++) { x.strokeStyle = cols[k % 3]; x.lineWidth = 2 + (k % 3); x.beginPath(); let px = (rnd() * 64 | 0) * 16, py = (rnd() * 64 | 0) * 16; x.moveTo(px, py);
    for (let s = 0; s < 5; s++) { if (rnd() < 0.5) px += ((rnd() * 12 | 0) - 6) * 16; else py += ((rnd() * 12 | 0) - 6) * 16; x.lineTo(px, py); } x.stroke(); x.fillStyle = cols[k % 3]; x.beginPath(); x.arc(px, py, 5, 0, TAU); x.fill(); }
  for (let k = 0; k < 9; k++) { const w = 60 + rnd() * 90, h = 40 + rnd() * 70, px = rnd() * 900, py = rnd() * 900; x.fillStyle = '#111633'; x.fillRect(px, py, w, h); x.strokeStyle = 'rgba(63,240,255,.6)'; x.lineWidth = 2; x.strokeRect(px, py, w, h);
    x.fillStyle = 'rgba(200,210,255,.45)'; for (let p = 6; p < w - 6; p += 10) { x.fillRect(px + p, py - 6, 4, 6); x.fillRect(px + p, py + h, 4, 6); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); t.anisotropy = 8; return t;
}
function bannerTex(txt) {
  const [c, x] = canvas(1024, 128); x.fillStyle = '#0b0f26'; x.fillRect(0, 0, 1024, 128); x.strokeStyle = '#3ff0ff'; x.lineWidth = 8; x.strokeRect(6, 6, 1012, 116);
  x.font = '900 78px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#ff4fd8'; x.shadowBlur = 24; x.fillStyle = '#ffe6ff'; x.fillText(txt, 512, 68);
  return new THREE.CanvasTexture(c);
}
// LED face for the TV: 'idle', 'blink', 'charge', 'spray'
function faceTex(kind) {
  const [c, x] = canvas(512, 320); x.fillStyle = '#05060f'; x.fillRect(0, 0, 512, 320);
  const rr = (X, Y, W, H, R) => { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.fill(); };
  x.shadowBlur = 30;
  if (kind === 'idle' || kind === 'blink') {
    x.fillStyle = '#3ff0ff'; x.shadowColor = '#3ff0ff';
    if (kind === 'idle') { rr(120, 70, 86, 110, 40); rr(306, 70, 86, 110, 40); x.fillStyle = '#e8ffff'; x.shadowBlur = 0; rr(150, 86, 26, 30, 12); rr(336, 86, 26, 30, 12); }
    else { rr(116, 120, 94, 18, 9); rr(302, 120, 94, 18, 9); }
    x.shadowBlur = 30; x.strokeStyle = '#3ff0ff'; x.lineWidth = 16; x.lineCap = 'round'; x.beginPath(); x.arc(256, 196, 64, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke();
    x.fillStyle = 'rgba(255,79,216,.55)'; x.shadowColor = '#ff4fd8'; rr(80, 200, 60, 26, 13); rr(372, 200, 60, 26, 13);
  } else if (kind === 'charge') {   // scrunched >_< face, gritted teeth
    x.strokeStyle = '#ff4fd8'; x.shadowColor = '#ff4fd8'; x.lineWidth = 20; x.lineCap = 'round';
    x.beginPath(); x.moveTo(120, 80); x.lineTo(200, 120); x.lineTo(120, 160); x.moveTo(392, 80); x.lineTo(312, 120); x.lineTo(392, 160); x.stroke();
    x.fillStyle = '#ff4fd8'; rr(170, 200, 172, 54, 18); x.fillStyle = '#05060f'; x.shadowBlur = 0; for (let i = 0; i < 6; i++) x.fillRect(184 + i * 26, 200, 6, 54);
  } else {   // spray: star eyes, big open mouth
    x.fillStyle = '#ffe14a'; x.shadowColor = '#ffe14a';
    const star = (cx, cy, r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); x.fill(); };
    star(165, 120, 62); star(347, 120, 62); x.fillStyle = '#ff8a3c'; x.shadowColor = '#ff8a3c'; x.beginPath(); x.ellipse(256, 236, 56, 46, 0, 0, TAU); x.fill(); x.fillStyle = '#05060f'; x.shadowBlur = 0; x.beginPath(); x.ellipse(256, 240, 34, 26, 0, 0, TAU); x.fill();
  }
  x.shadowBlur = 0; x.fillStyle = 'rgba(0,0,0,.42)'; for (let i = 0; i < 512; i += 8) x.fillRect(i, 0, 2, 320); for (let j = 0; j < 320; j += 8) x.fillRect(0, j, 512, 2);   // LED dot grid
  return new THREE.CanvasTexture(c);
}

/* ---------- plug pup model (voxel units, faces +z) ---------- */
const PUPMAT = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x34344a });
const PUPCOL = [[0xf4f6ff, 0x3ff0ff], [0xffe14a, 0xff4fd8], [0xff9ad8, 0x3ff0ff], [0x9fffcf, 0xff4fd8]];
function makePup(k) {
  const [col, acc] = PUPCOL[k % 4], dark = 0x3a3f5a, g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  body.add(part().box(-4, 3, -7, 8, 6, 12, col).box(-3, 2.6, -5, 6, 1, 8, 0xd8dcf0).box(-4.4, 7.4, 2.6, 8.8, 1.6, 1.6, acc)
    .box(-4, 0, 2, 2.4, 3.2, 2.4, dark).box(1.6, 0, 2, 2.4, 3.2, 2.4, dark).box(-4, 0, -6.4, 2.4, 3.2, 2.4, dark).box(1.6, 0, -6.4, 2.4, 3.2, 2.4, dark)
    .box(-1.2, 5, -7.6, 2.4, 2.4, 0.8, acc).mesh());
  const head = new THREE.Group(); head.position.set(0, 7 * T.V, 4.4 * T.V); body.add(head);
  head.add(part().box(-4, 0, -3, 8, 7, 7, col).box(-2.6, 0.6, 4, 5.2, 3, 3, 0xe9ecff).box(-1.6, 2, 7, 0.9, 0.9, 1.8, 0xc0c4d8).box(0.7, 2, 7, 0.9, 0.9, 1.8, 0xc0c4d8)
    .box(-4.6, 5.4, -1.4, 2, 3.6, 1.6, acc, 0, 0, 0.35).box(2.6, 5.4, -1.4, 2, 3.6, 1.6, acc, 0, 0, -0.35).mesh());
  const jaw = new THREE.Group(); jaw.position.set(0, 0.6 * T.V, 4 * T.V); head.add(jaw); jaw.add(part().box(-2.4, -1.4, 0, 4.8, 1.4, 3, 0xd8dcf0).box(-1.6, -0.1, 2.2, 3.2, 0.5, 0.6, 0xffffff).mesh());
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x3ff0ff }), eyes = [];
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(1.6 * T.V, 1.8 * T.V, 0.4 * T.V), eyeMat); e.position.set(s * 1.9 * T.V, 4.6 * T.V, 4.05 * T.V); head.add(e); eyes.push(e); }
  const tail = new THREE.Group(); tail.position.set(0, 8 * T.V, -7 * T.V); body.add(tail); tail.add(part().box(-0.4, 0, -0.4, 0.8, 4, 0.8, 0xb0b4c8).mesh());
  const tip = new THREE.Mesh(new THREE.BoxGeometry(1.4 * T.V, 1.4 * T.V, 1.4 * T.V), new THREE.MeshBasicMaterial({ color: acc })); tip.position.y = 4.4 * T.V; tail.add(tip);
  g.traverse(m => { if (m.isMesh && m.material && m.material.vertexColors) m.material = PUPMAT; });
  g.scale.setScalar(1.8);
  return { g, body, head, jaw, tail, eyeMat };
}

export function buildGadgetStage(scene) {
  const g = new THREE.Group(); scene.add(g); const o = { group: g };
  const N = TABLE.length, STEPI = 2, DS = LAPLEN / N;
  const P = (i, a, b) => { const t = TABLE[((i % N) + N) % N]; return [t.x + t.lx * a + t.ux * b, t.y + t.ly * a + t.uy * b, t.z + t.lz * a + t.uz * b]; };
  scene.background = new THREE.Color(0x0a0820); scene.fog = new THREE.Fog(0x120a2c, 230, 560);

  /* ---------- night sky (follows the player): gradient dome, stars, moon, neon horizon glow ---------- */
  const sky = new THREE.Group(); g.add(sky);
  { const [c, x] = canvas(4, 256), gr = x.createLinearGradient(0, 0, 0, 256); [[0, '#02020c'], [0.35, '#0b0a2e'], [0.48, '#2a0f55'], [0.52, '#5a1a7a'], [1, '#120a2c']].forEach(s => gr.addColorStop(s[0], s[1])); x.fillStyle = gr; x.fillRect(0, 0, 4, 256);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(520, 24, 16), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -10; sky.add(dome);
    const pos = []; for (let i = 0; i < 1400; i++) { const a = rnd() * TAU, e = 0.08 + rnd() * 1.4, r = 500; pos.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.9, depthWrite: false })); stars.renderOrder = -9; sky.add(stars);
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(220,230,255,.9)'), fog: false, depthWrite: false, transparent: true })); moon.scale.set(110, 110, 1); moon.position.set(-260, 300, -280); moon.renderOrder = -8; sky.add(moon);
    const [c2, x2] = canvas(4, 128), g2 = x2.createLinearGradient(0, 0, 0, 128); g2.addColorStop(0, 'rgba(255,79,216,0)'); g2.addColorStop(0.7, 'rgba(255,79,216,.35)'); g2.addColorStop(1, 'rgba(63,240,255,.6)'); x2.fillStyle = g2; x2.fillRect(0, 0, 4, 128);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(500, 500, 120, 48, 1, true), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c2), side: THREE.BackSide, fog: false, ...ADD })); band.position.y = 50; band.renderOrder = -7; sky.add(band); }

  /* ---------- circuit-board floor ---------- */
  { const t = circuitTex(); const floor = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: 0x8090ff })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor); }

  /* ---------- spatial hash of the road (for spark spots, supports and scenery) ---------- */
  const CELL = 10, hash = new Map(); for (let i = 0; i < N; i += 2) { const t = TABLE[i], k = Math.floor(t.x / CELL) * 100000 + Math.floor(t.z / CELL); (hash.get(k) || hash.set(k, []).get(k)).push(i); }
  function nearRoad(x, z) { const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); let best = null, bd = 1e9;
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const L = hash.get((cx + a) * 100000 + cz + b); if (L) for (const i of L) { const t = TABLE[i], dd = Math.hypot(t.x - x, t.z - z); if (dd < bd) { bd = dd; best = i; } } } return best == null ? null : { i: best, d: bd }; }
  const far = (x, z) => { const r = nearRoad(x, z); return r ? r.d : 99; };

  /* ---------- deck, underside, neon cable walls ---------- */
  const TH = 0.4, WH = 0.95, WT = 0.5;
  const deck = [], under = [], wIn = [[], []], wOut = [[], []], lip = [[], []];
  for (let i = 0; i <= N; i += STEPI) { const t = TABLE[i % N], hw = t.hw, v = i * DS;
    deck.push(Object.assign([P(i, -hw, 0), P(i, hw, 0)], { v: v / 12 })); under.push(Object.assign([P(i, hw + WT, -TH), P(i, -hw - WT, -TH)], { v: v / 12 }));
    wIn[0].push(Object.assign([P(i, -hw, WH), P(i, -hw, 0)], { v })); wIn[1].push(Object.assign([P(i, hw, 0), P(i, hw, WH)], { v }));
    wOut[0].push(Object.assign([P(i, -hw - WT, -TH), P(i, -hw - WT, WH)], { v })); wOut[1].push(Object.assign([P(i, hw + WT, WH), P(i, hw + WT, -TH)], { v }));
    lip[0].push(Object.assign([P(i, -hw - WT - 0.06, WH), P(i, -hw + 0.06, WH)], { v })); lip[1].push(Object.assign([P(i, hw - 0.06, WH), P(i, hw + WT + 0.06, WH)], { v })); }
  const dt_ = deckTex(); const deckM = new THREE.Mesh(strip(deck, 1), new THREE.MeshLambertMaterial({ map: dt_, emissiveMap: dt_, emissive: 0xffffff, side: THREE.DoubleSide })); deckM.receiveShadow = true; g.add(deckM);
  g.add(new THREE.Mesh(strip(under, 1), new THREE.MeshLambertMaterial({ color: 0x1a1f44, emissive: 0x0a0c22, side: THREE.DoubleSide })));
  const wallMat = new THREE.MeshLambertMaterial({ color: 0x232a5a, emissive: 0x0c1030, side: THREE.DoubleSide });
  for (const s of [...wIn, ...wOut]) g.add(new THREE.Mesh(strip(s, 1), wallMat));
  const lipMats = [new THREE.MeshBasicMaterial({ color: 0x3ff0ff, side: THREE.DoubleSide }), new THREE.MeshBasicMaterial({ color: 0xff4fd8, side: THREE.DoubleSide })];
  g.add(new THREE.Mesh(strip(lip[0], 1), lipMats[0])); g.add(new THREE.Mesh(strip(lip[1], 1), lipMats[1]));

  /* ---------- boost pads (neon chevrons) ---------- */
  { const [c, x] = canvas(128, 128); x.fillStyle = '#ffe14a'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#ff4fd8'; x.lineWidth = 12; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(14, 20 + i * 40); x.lineTo(64, 20 + i * 40 - 16); x.lineTo(114, 20 + i * 40); x.stroke(); }
    o.padMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide });
    for (const bu of BOOST_PADS) { const i0 = Math.round(bu * N), sec = []; for (let k = 0; k <= 12; k++) { const i = i0 + k, hw = TABLE[i % N].hw - 1.6; sec.push(Object.assign([P(i, -hw, 0.06), P(i, hw, 0.06)], { v: k / 12 })); } g.add(new THREE.Mesh(strip(sec, 1), o.padMat)); } }

  /* ---------- supports under raised road: neon-ringed columns at both edges where the floor below is clear ---------- */
  { const cols = []; const blocked = (x, z, y, i0) => { const r = nearRoadBelow(x, z, y, i0); return r; };
    function nearRoadBelow(x, z, y, i0) { const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const L = hash.get((cx + a) * 100000 + cz + b); if (L) for (const i of L) { const di = Math.min(Math.abs(i - i0), N - Math.abs(i - i0)); if (di < 40) continue; const t = TABLE[i]; if (t.y < y - 1 && Math.hypot(t.x - x, t.z - z) < t.hw + 3) return true; } } return false; }
    for (let i = 0; i < N; i += 20) { const t = TABLE[i]; if (t.y < 3) continue; for (const s of [-1, 1]) { const p = P(i, s * (t.hw - 1.2), 0); if (!blocked(p[0], p[2], t.y, i)) cols.push([p[0], p[2], t.y - TH]); } }
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0x2a3166, emissive: 0x0a0c26 }), cols.length || 1), ring = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x3ff0ff }), (cols.length || 1) * 2);
    const d = new THREE.Object3D(); let k = 0; cols.forEach((c, j) => { d.position.set(c[0], c[2] / 2, c[1]); d.scale.set(1.6, c[2], 1.6); d.rotation.set(0, 0, 0); d.updateMatrix(); m.setMatrixAt(j, d.matrix);
      for (const f of [0.35, 0.75]) { d.position.set(c[0], c[2] * f, c[1]); d.scale.set(1.9, 0.35, 1.9); d.updateMatrix(); ring.setMatrixAt(k++, d.matrix); } });
    m.count = cols.length; ring.count = k; m.frustumCulled = ring.frustumCulled = false; g.add(m); g.add(ring); }

  /* ---------- TV tower: four legs, a turntable, and the spinning TV with an LED face ---------- */
  const TVY = 20, tvRoot = new THREE.Group(); g.add(tvRoot);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, x = Math.sin(a) * 31, z = Math.cos(a) * 31;
    WB(tvRoot, x, 0, z, 3.4, TVY, 3.4, 0x2a3166, { emissive: 0x0a0c26 }); for (let y = 4; y < TVY - 2; y += 6) WB(tvRoot, x, y, z, 3.9, 0.5, 3.9, k % 2 ? 0x3ff0ff : 0xff4fd8, { emissive: k % 2 ? 0x3ff0ff : 0xff4fd8 }); WB(tvRoot, x, 0, z, 6, 1, 6, 0x3a4080); }
  { const tt = new THREE.Mesh(new THREE.CylinderGeometry(19, 21, 3, 40), new THREE.MeshLambertMaterial({ color: 0x232a5a, emissive: 0x0a0c22 })); tt.position.y = TVY + 1.5; tvRoot.add(tt);
    const rg = new THREE.Mesh(new THREE.TorusGeometry(20.2, 0.45, 8, 60), new THREE.MeshBasicMaterial({ color: 0x3ff0ff })); rg.rotation.x = Math.PI / 2; rg.position.y = TVY + 1.2; tvRoot.add(rg);
    const rg2 = rg.clone(); rg2.material = new THREE.MeshBasicMaterial({ color: 0xff4fd8 }); rg2.position.y = TVY + 2.6; rg2.scale.setScalar(0.95); tvRoot.add(rg2); }
  const tv = new THREE.Group(); tv.position.y = TVY + 3; tvRoot.add(tv);
  WB(tv, 0, 0, 0, 10, 3, 6, 0x3a4080); WB(tv, 0, 3, 0, 44, 28, 8, 0x2b2f55);                                                   // stand + body
  WB(tv, 0, 3.4, 4.05, 44.4, 1.2, 0.4, 0x3ff0ff, { emissive: 0x3ff0ff }); WB(tv, 0, 30.4, 4.05, 44.4, 1.2, 0.4, 0xff4fd8, { emissive: 0xff4fd8 });
  for (const s of [-1, 1]) WB(tv, s * 22.2, 3, 0, 0.6, 28, 8.4, s > 0 ? 0xff4fd8 : 0x3ff0ff, { emissive: s > 0 ? 0xff4fd8 : 0x3ff0ff });
  for (let k = 0; k < 6; k++) WB(tv, -12 + k * 4.8, 8, -4.2, 2.4, 16, 0.4, 0x15183a);                                         // back vents
  const FACES = { idle: faceTex('idle'), blink: faceTex('blink'), charge: faceTex('charge'), spray: faceTex('spray') };
  const screenMat = new THREE.MeshBasicMaterial({ map: FACES.idle }); const screen = new THREE.Mesh(new THREE.PlaneGeometry(38, 23.75), screenMat); screen.position.set(0, 17, 4.06); tv.add(screen);
  const antBalls = []; for (const s of [-1, 1]) { const ant = new THREE.Group(); ant.position.set(s * 8, 31, 0); ant.rotation.z = -s * 0.45; tv.add(ant); WB(ant, 0, 0, 0, 0.8, 13, 0.8, 0xb0b4c8);
    const b = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff4fd8 })); b.position.y = 13.5; ant.add(b); antBalls.push(b); }
  const screenGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(63,240,255,.6)'), ...ADD, fog: false })); screenGlow.scale.set(70, 50, 1); screenGlow.position.set(0, 17, 9); tv.add(screenGlow);

  /* ---------- TV sparks: timing, spots, flying sparks ---------- */
  const SP = { PERIOD: 6.5, CH: 1.4, SPR: 2.4, R: [30, 54, 78, 102, 126, 150, 174], RAD: 5.0, SPIN: 0.55, YAW0: 0.4, DELAY: 3 };
  // the TV turns only between showers and holds its aim while it charges and sprays, so the red rings mark exactly where sparks land
  const tvYaw = t => { const tt = t - SP.DELAY; if (tt < 0) return SP.YAW0 + t * SP.SPIN; const n = Math.floor(tt / SP.PERIOD), m = tt - n * SP.PERIOD, IDLE = SP.PERIOD - SP.CH - SP.SPR;
    return SP.YAW0 + (SP.DELAY + n * IDLE + Math.max(0, m - SP.CH - SP.SPR)) * SP.SPIN; };
  const phase = t => { const tt = t - SP.DELAY; if (tt < 0) return { st: 0, k: 0, n: -1 }; const n = Math.floor(tt / SP.PERIOD), m = tt - n * SP.PERIOD; return m < SP.CH ? { st: 1, k: m / SP.CH, n } : m < SP.CH + SP.SPR ? { st: 2, k: (m - SP.CH) / SP.SPR, n } : { st: 0, k: 0, n }; };
  const spots = SP.R.map(r => ({ r, x: 0, z: 0, y: 0, on: false, i: -1 }));
  function placeSpots(t) { const a = tvYaw(t), sx = Math.sin(a), sz = Math.cos(a);
    for (const s of spots) { s.x = sx * s.r; s.z = sz * s.r; const q = nearRoad(s.x, s.z); s.on = !!q && q.d < TABLE[q.i].hw + SP.RAD * 0.6; s.i = q ? q.i : -1; s.y = s.on ? TABLE[q.i].y : 0; } }
  const spotMat = new THREE.MeshBasicMaterial({ color: 0xff2a4a, ...ADD, opacity: 0.8, side: THREE.DoubleSide, fog: false });
  const spotMeshes = spots.map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(SP.RAD * 0.55, SP.RAD, 28), spotMat); m.rotation.x = -Math.PI / 2; m.visible = false; g.add(m);
    const core = new THREE.Mesh(new THREE.CircleGeometry(SP.RAD * 0.5, 24), new THREE.MeshBasicMaterial({ color: 0xffe14a, ...ADD, opacity: 0.0, side: THREE.DoubleSide, fog: false })); core.rotation.x = -Math.PI / 2; core.visible = false; g.add(core); return { ring: m, core }; });
  const SPK = 150, sparkIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), new THREE.MeshBasicMaterial({ color: 0xffffff, ...ADD, fog: false }), SPK); sparkIM.frustumCulled = false; g.add(sparkIM);
  const sparks = Array.from({ length: SPK }, () => ({ t: -1, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0, h: 0 })); let spkI = 0; const sd3 = new THREE.Object3D(), spC = new THREE.Color();
  { const hide = new THREE.Matrix4().makeScale(0, 0, 0); for (let k = 0; k < SPK; k++) { sparkIM.setMatrixAt(k, hide); sparkIM.setColorAt(k, spC.setHex(k % 3 ? 0xffe14a : 0xffffff)); } }
  const fx = T.Particles(g, 160);

  /* ---------- plug pups: sockets in the walls, coiled cables, robot dogs ---------- */
  const PUPS = [[0.035, -1], [0.155, 1], [0.235, -1], [0.355, 1], [0.47, -1], [0.585, 1], [0.70, -1], [0.765, 1], [0.865, -1]];
  const LINKS = 16, cableIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x111122 }), PUPS.length * LINKS); cableIM.frustumCulled = false; g.add(cableIM);
  o.pups = PUPS.map(([u, side], k) => { const i = Math.round(u * N) % N, t = TABLE[i], m = makePup(k); g.add(m.g);
    const sock = new THREE.Group(); const sp = P(i, side * (t.hw + 0.02), 0); sock.position.set(sp[0], sp[1], sp[2]); sock.rotation.y = Math.atan2(t.tx, t.tz); g.add(sock);
    WB(sock, side * -0.05, 0.05, 0, 0.3, 1.8, 2.6, 0xf4f6ff); WB(sock, side * -0.2, 0.55, -0.45, 0.12, 0.6, 0.25, 0x111122); WB(sock, side * -0.2, 0.55, 0.45, 0.12, 0.6, 0.25, 0x111122);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.2, 3), new THREE.MeshBasicMaterial({ color: k % 2 ? 0xff4fd8 : 0x3ff0ff })); gl.position.set(side * -0.02, 0.95, 0); sock.add(gl);
    for (let L = 0; L < LINKS; L++) cableIM.setColorAt(k * LINKS + L, spC.setHex(L % 2 ? 0x2a2f55 : (k % 2 ? 0xff4fd8 : 0x3ff0ff)));
    const hw = t.hw; return { i, side, d: i * DS, rest: side * (hw - 1.8), reach: side * (hw - 11), lat: side * (hw - 1.8), st: 'idle', t: 0, tgt: 0, from: 0, car: null, m, k, seed: k * 1.7 }; });
  if (cableIM.instanceColor) cableIM.instanceColor.needsUpdate = true;
  const wrapD = x => { x %= LAPLEN; if (x > LAPLEN / 2) x -= LAPLEN; if (x < -LAPLEN / 2) x += LAPLEN; return x; };
  const carD = c => (((startDist + c.s) % LAPLEN) + LAPLEN) % LAPLEN;
  const PUPT = { alert: 0.55, lunge: 0.3, hold: 0.45, back: 0.5, cool: 2.2 };
  const tmpM = new THREE.Matrix4(), q0 = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), v0 = new THREE.Vector3();
  function drawPup(p, time) {
    const t = TABLE[p.i], sp = P(p.i, p.lat, 0), m = p.m, face = Math.atan2(-p.side * t.lx, -p.side * t.lz);
    m.g.position.set(sp[0], sp[1], sp[2]); m.g.rotation.y = face;
    const ph = time * 2 + p.seed; let crouch = 0, pitch = 0, jaw = 0.05, headY = Math.sin(ph * 0.7) * 0.25, tail = Math.sin(time * 9 + p.seed) * 0.6, red = false;
    if (p.st === 'idle' || p.st === 'cool') { if (Math.sin(ph * 0.5) > 0.85) { pitch = 0.25; headY = 0; } }
    else if (p.st === 'alert') { crouch = -0.25; pitch = 0.15; jaw = Math.abs(Math.sin(p.t * 26)) * 0.5; red = true; tail = Math.sin(time * 30) * 0.8; }
    else if (p.st === 'lunge') { pitch = -0.2; jaw = 0.6; red = true; }
    else if (p.st === 'hold') { jaw = Math.abs(Math.sin(p.t * 30)) * 0.7; red = true; }
    else if (p.st === 'back') { pitch = 0.3; jaw = 0.1; tail = 0; }
    m.body.position.y = crouch + (p.st === 'idle' ? Math.abs(Math.sin(ph)) * 0.05 : 0); m.body.rotation.x = pitch; m.head.rotation.y = headY; m.head.rotation.x = p.st === 'alert' ? -0.3 + Math.sin(p.t * 26) * 0.15 : 0; m.jaw.rotation.x = jaw; m.tail.rotation.z = tail;
    m.eyeMat.color.setHex(red ? 0xff2a4a : 0x3ff0ff);
    // cable from the wall socket to the collar, sagging and coiled
    const s0 = P(p.i, p.side * (t.hw + 0.02), 0.95), col = [sp[0] + t.ux * 1.3, sp[1] + t.uy * 1.3, sp[2] + t.uz * 1.3], ext = Math.abs(p.lat - p.rest) / Math.abs(p.reach - p.rest), sag = 0.9 * (1 - ext) + 0.05;
    for (let L = 0; L < LINKS; L++) { const f = L / (LINKS - 1), w = Math.sin(f * Math.PI * 9) * 0.28 * (1 - ext * 0.8);
      v0.set(s0[0] + (col[0] - s0[0]) * f + t.tx * w, s0[1] + (col[1] - s0[1]) * f - Math.sin(f * Math.PI) * sag + Math.cos(f * Math.PI * 9) * 0.12 * (1 - ext), s0[2] + (col[2] - s0[2]) * f + t.tz * w);
      tmpM.compose(v0, q0, s1); cableIM.setMatrixAt(p.k * LINKS + L, tmpM); }
  }

  /* ---------- Robot King's Static Wave ---------- */
  const wave = { cd: 9, st: 0, t: 0, d0: 0, x: 0, y: 0, z: 0, hit: new Set() };
  const waveMesh = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 48), new THREE.MeshBasicMaterial({ color: 0xc8bfff, ...ADD, opacity: 0.9, side: THREE.DoubleSide, fog: false })); waveMesh.rotation.x = -Math.PI / 2; waveMesh.visible = false; g.add(waveMesh);
  const kingGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(138,123,255,.9)'), ...ADD, fog: false })); kingGlow.visible = false; kingGlow.scale.set(9, 9, 1); g.add(kingGlow);

  /* ---------- start gantry ---------- */
  { const i = Math.round(START_U * N) % N, t = TABLE[i], gr = new THREE.Group(); gr.position.set(t.x, t.y, t.z); gr.rotation.y = Math.atan2(t.tx, t.tz); g.add(gr); const w = t.hw + 2.4;
    for (const s of [-1, 1]) { WB(gr, s * w, 0, 0, 1.6, 13, 1.6, 0x2a3166, { emissive: 0x0a0c26 }); WB(gr, s * w, 0, 0, 2, 0.6, 2, 0x3ff0ff, { emissive: 0x3ff0ff }); }
    WB(gr, 0, 13, 0, 2 * w + 2, 1.6, 1.6, 0x2a3166); const bn = new THREE.Mesh(new THREE.PlaneGeometry(2 * w - 2, 3.4), new THREE.MeshBasicMaterial({ map: bannerTex('GADGET GRID'), side: THREE.DoubleSide })); bn.position.set(0, 10.6, 0); bn.rotation.y = Math.PI; gr.add(bn); }

  /* ---------- giant gadgets around the track ---------- */
  o.speakers = []; o.poles = [];
  const placeFar = (minD, tries) => { for (let k = 0; k < tries; k++) { const a = rnd() * TAU, r = 60 + rnd() * 260, x = Math.cos(a) * r, z = Math.sin(a) * r; if (far(x, z) > minD && Math.hypot(x, z) > 50) return [x, z, a]; } return null; };
  { const s = placeFar(48, 300); if (s) { const ph = new THREE.Group(); ph.position.set(s[0], 0, s[1]); ph.rotation.y = s[2]; g.add(ph);   // giant phone leaning back
      const body = WB(ph, 0, 0, 0, 30, 3, 60, 0x14162e); body.position.y = 18; body.rotation.x = -1.15;
      const [c, x] = canvas(256, 512); const gr = x.createLinearGradient(0, 0, 256, 512); gr.addColorStop(0, '#3ff0ff'); gr.addColorStop(1, '#ff4fd8'); x.fillStyle = gr; x.fillRect(0, 0, 256, 512);
      const IC = ['#ffe14a', '#7fffb0', '#ffffff', '#ff8a3c', '#8a7bff', '#ff2a4a']; for (let r = 0; r < 6; r++) for (let q = 0; q < 4; q++) { x.fillStyle = IC[(r * 4 + q) % 6]; x.fillRect(22 + q * 58, 60 + r * 70, 40, 40); }
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(26, 54), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })); scr.position.set(0, 18, 0); scr.rotation.x = -1.15 - Math.PI / 2; scr.translateZ(1.6); ph.add(scr); } }
  { const s = placeFar(46, 300); if (s) { const gp = new THREE.Group(); gp.position.set(s[0], 0, s[1]); gp.rotation.y = s[2]; g.add(gp);   // game controller
      WB(gp, 0, 0, 0, 44, 8, 20, 0x2a2f55); WB(gp, -20, 0, 8, 12, 8, 18, 0x2a2f55); WB(gp, 20, 0, 8, 12, 8, 18, 0x2a2f55);
      WB(gp, -13, 8, -2, 9, 1.2, 3, 0x3ff0ff, { emissive: 0x3ff0ff }); WB(gp, -13, 8, -2, 3, 1.2, 9, 0x3ff0ff, { emissive: 0x3ff0ff });
      [[12, -5, 0xff2a4a], [16, -1, 0x7fffb0], [12, 3, 0xffe14a], [8, -1, 0x8a7bff]].forEach(([x, z, c]) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 1.4, 16), new THREE.MeshBasicMaterial({ color: c })); b.position.set(x, 8.6, z); gp.add(b); }); } }
  { const s = placeFar(40, 300); if (s) { const rm = new THREE.Group(); rm.position.set(s[0], 0, s[1]); rm.rotation.y = s[2]; g.add(rm);   // TV remote
      WB(rm, 0, 0, 0, 12, 4, 46, 0x1c1f3a); const BC = [0xff2a4a, 0x3ff0ff, 0xffe14a, 0x7fffb0, 0xff4fd8, 0xffffff]; for (let r = 0; r < 6; r++) for (let q = 0; q < 3; q++) WB(rm, -3.5 + q * 3.5, 4, -14 + r * 5, 2.2, 0.8, 2.2, BC[(r + q) % 6], { emissive: BC[(r + q) % 6] }); WB(rm, 0, 4, 16, 4, 0.8, 4, 0xff2a4a, { emissive: 0xff2a4a }); } }
  { const s = placeFar(44, 300); if (s) { const ps = new THREE.Group(); ps.position.set(s[0], 0, s[1]); ps.rotation.y = s[2]; g.add(ps);   // power strip with plugged cables
      WB(ps, 0, 0, 0, 70, 6, 14, 0xe9ecff); for (let k = 0; k < 5; k++) { WB(ps, -26 + k * 13, 6, 0, 8, 0.3, 8, 0x8a90b0); const plug = WB(ps, -26 + k * 13, 6.3, 0, 6, 6, 6, [0x2a2f55, 0xffffff][k % 2]); const cb = WB(ps, -26 + k * 13, 4, -10, 1.8, 1.8, 18, k % 2 ? 0xff4fd8 : 0x3ff0ff, { emissive: k % 2 ? 0x55103f : 0x0f4f55 }); }
      WB(ps, 31, 6, 0, 4, 1, 4, 0xff2a4a, { emissive: 0xff2a4a }); } }
  for (let k = 0; k < 4; k++) { const s = placeFar(30, 300); if (!s) continue; const sp = new THREE.Group(); sp.position.set(s[0], 0, s[1]); sp.rotation.y = Math.atan2(-s[0], -s[1]); g.add(sp);   // speakers that pump to the beat
    WB(sp, 0, 0, 0, 16, 30, 14, 0x15172e); const cones = []; for (const [y, r] of [[21, 5.2], [8, 3.4]]) { const cn = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.8, 1.6, 24), new THREE.MeshLambertMaterial({ color: 0x2a2f55, emissive: 0x0a0c22 })); cn.rotation.x = Math.PI / 2; cn.position.set(0, y, 7.4); sp.add(cn); cones.push(cn);
      const rgc = new THREE.Mesh(new THREE.TorusGeometry(r + 0.3, 0.3, 6, 32), new THREE.MeshBasicMaterial({ color: k % 2 ? 0xff4fd8 : 0x3ff0ff })); rgc.position.set(0, y, 7.6); sp.add(rgc); } o.speakers.push(cones); }
  { const PC = [0x3ff0ff, 0xff4fd8, 0xffe14a, 0x7fffb0]; o.poleMats = PC.map(c => new THREE.MeshBasicMaterial({ color: c }));
    for (let k = 0; k < 22; k++) { const s = placeFar(16, 200); if (!s) continue; const pl = new THREE.Group(); pl.position.set(s[0], 0, s[1]); g.add(pl); WB(pl, 0, 0, 0, 0.8, 14, 0.8, 0x2a3166); const cap = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 2.4), o.poleMats[k % 4]); cap.position.y = 15; pl.add(cap); } }
  // data pulses racing along the circuit board toward the TV
  o.pulses = { im: new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 0.3, 4), new THREE.MeshBasicMaterial({ color: 0x7fffff, ...ADD, fog: true }), 48), list: [] };
  o.pulses.im.frustumCulled = false; g.add(o.pulses.im); for (let k = 0; k < 48; k++) { o.pulses.list.push({ a: Math.floor(rnd() * 16) * TAU / 16 + 0.05, r0: 120 + rnd() * 220, sp: 30 + rnd() * 30, ph: rnd() }); o.pulses.im.setColorAt(k, spC.setHex(k % 2 ? 0xff4fd8 : 0x3ff0ff)); }

  o.light = T.lights(scene, { pos: [90, 220, -70], ext: 240, map: 2048, hemi: 0.5, amb: 0.32, sunI: 0.55, sun: 0xb8c4ff, sky: 0x6a6aff, ground: 0x30104a });

  /* ---------- per-frame visuals ---------- */
  let lastSt = -1, lastN = -2, blinkT = 0, faceNow = 'idle';
  const setFace = k => { if (faceNow !== k) { faceNow = k; screenMat.map = FACES[k]; screenMat.needsUpdate = true; } };
  o.update = (t, pl) => {
    const dtv = 1 / 60; if (pl && pl.px != null) sky.position.set(pl.px, 0, pl.pz);
    tv.rotation.y = tvYaw(t); placeSpots(t);
    const ph = phase(t), near = pl && pl.px != null ? Math.hypot(pl.px, pl.pz) : 0, vol = clamp(1.2 - near / 220, 0.15, 1);
    if (ph.st !== lastSt || ph.n !== lastN) { if (ph.st === 1) Audio.tone(180, SP.CH, 'sawtooth', 0.12 * vol, 500); if (ph.st === 2) { Audio.tone(1400, 0.35, 'sawtooth', 0.12 * vol, -900); Audio.tone(90, 0.5, 'square', 0.14 * vol, -40, 0.02); } lastSt = ph.st; lastN = ph.n; }
    if (ph.st === 1) setFace('charge'); else if (ph.st === 2) setFace('spray'); else { blinkT -= dtv; if (blinkT < -0.14) blinkT = 2 + rnd() * 2.5; setFace(blinkT < 0 ? 'blink' : 'idle'); }
    antBalls.forEach((b, k) => b.material.color.setHex(ph.st === 1 ? (Math.sin(t * 30 + k) > 0 ? 0xffffff : 0xff2a4a) : ph.st === 2 ? 0xffe14a : 0xff4fd8));
    screenGlow.material.color.setHex(ph.st === 1 ? 0xff4fd8 : ph.st === 2 ? 0xffe14a : 0x3ff0ff); screenGlow.material.opacity = ph.st === 1 ? 0.6 + 0.4 * Math.sin(t * 20) : 0.85;
    // spots: red pulsing rings while charging, bright splashes while spraying (only where the spot is on the road)
    spots.forEach((s, k) => { const sm = spotMeshes[k], show = ph.st > 0 && s.on; sm.ring.visible = sm.core.visible = show; if (!show) return;
      sm.ring.position.set(s.x, s.y + 0.35, s.z); sm.core.position.set(s.x, s.y + 0.3, s.z);
      if (ph.st === 1) { sm.ring.scale.setScalar(1.25 - 0.25 * ph.k); sm.core.material.opacity = 0.15 + 0.25 * ph.k; sm.core.material.color.setHex(0xff2a4a); }
      else { sm.ring.scale.setScalar(1 + Math.sin(t * 25) * 0.05); sm.core.material.opacity = 0.75; sm.core.material.color.setHex(0xffe14a); if (Math.random() < 0.5) fx.emit(s.x + (Math.random() - 0.5) * 6, s.y + 0.5, s.z + (Math.random() - 0.5) * 6, [0xffe14a, 0xffffff, 0x3ff0ff], 2, 6, 4, 0.35, 0.4, 14); } });
    spotMat.opacity = ph.st === 1 ? 0.5 + 0.5 * Math.abs(Math.sin(t * 12)) : 0.95; spotMat.color.setHex(ph.st === 2 ? 0xffe14a : 0xff2a4a);
    // flying sparks from the screen to the spots
    if (ph.st === 2) { const a = tvYaw(t), ox = Math.sin(a) * 6, oz = Math.cos(a) * 6; for (let n = 0; n < 4; n++) { const s = spots[(Math.random() * spots.length) | 0], q = sparks[spkI++ % SPK];
        q.t = 0; q.x0 = ox + (Math.random() - 0.5) * 30; q.y0 = TVY + 3 + 10 + Math.random() * 14; q.z0 = oz; q.x1 = s.x + (Math.random() - 0.5) * 7; q.y1 = s.y + 0.4; q.z1 = s.z + (Math.random() - 0.5) * 7; q.h = 6 + Math.random() * 10; q.dur = 0.45 + s.r / 400; } }
    for (let k = 0; k < SPK; k++) { const q = sparks[k]; if (q.t < 0) continue; q.t += dtv / q.dur; if (q.t >= 1) { q.t = -1; tmpM.makeScale(0, 0, 0); sparkIM.setMatrixAt(k, tmpM); continue; }
      const f = q.t; v0.set(q.x0 + (q.x1 - q.x0) * f, q.y0 + (q.y1 - q.y0) * f + q.h * 4 * f * (1 - f), q.z0 + (q.z1 - q.z0) * f); s1.setScalar(1.6 - f); tmpM.compose(v0, q0, s1); sparkIM.setMatrixAt(k, tmpM); }
    s1.set(1, 1, 1); sparkIM.instanceMatrix.needsUpdate = true; fx.update(dtv);
    // pups
    for (const p of o.pups) drawPup(p, t); cableIM.instanceMatrix.needsUpdate = true;
    // scenery life
    const beat = Math.pow(Math.abs(Math.sin(t * Math.PI * 2)), 6); o.speakers.forEach(c => c.forEach(cn => cn.scale.set(1 + beat * 0.12, 1 + beat * 0.6, 1 + beat * 0.12)));
    o.poleMats.forEach((m, k) => m.color.setHSL(((t * 0.08 + k * 0.25) % 1), 1, 0.6)); o.padMat.color.setScalar(0.8 + 0.2 * Math.sin(t * 8));
    o.pulses.list.forEach((p, k) => { const r = ((p.r0 - (t * p.sp + p.ph * 300)) % 300 + 300) % 300 + 40; v0.set(Math.cos(p.a) * r, 0.2, Math.sin(p.a) * r); q0.setFromAxisAngle(Y, -p.a + Math.PI / 2); tmpM.compose(v0, q0, s1); o.pulses.im.setMatrixAt(k, tmpM); }); q0.set(0, 0, 0, 1); o.pulses.im.instanceMatrix.needsUpdate = true;
    // static wave visuals
    if (wave.st === 1) { kingGlow.visible = true; kingGlow.position.set(wave.x, wave.y + 4, wave.z); kingGlow.scale.setScalar(8 + Math.sin(t * 30) * 2); waveMesh.visible = false; }
    else if (wave.st === 2) { kingGlow.visible = false; waveMesh.visible = true; const r = 1 + wave.t / 0.9 * 28; waveMesh.position.set(wave.x, wave.y + 0.5, wave.z); waveMesh.scale.setScalar(r); waveMesh.material.opacity = 0.95 * (1 - wave.t / 0.9 * 0.6); }
    else { kingGlow.visible = false; waveMesh.visible = false; }
  };
  const Y = new THREE.Vector3(0, 1, 0);

  /* ---------- gameplay: hits (called by race.js every step) ---------- */
  o.hazards = (dt, t, cars, hit, player) => {
    const ph = phase(t);
    for (const c of cars) { c.zapCd = Math.max(0, (c.zapCd || 0) - dt); c.pupCd = Math.max(0, (c.pupCd || 0) - dt); }
    if (ph.st === 2) for (const c of cars) { if (c.fin || c.pen > 0 || c.zapCd > 0 || c.px == null) continue;
      for (const s of spots) if (s.on && Math.hypot(c.px - s.x, c.pz - s.z) < SP.RAD + 0.6 && Math.abs(c.py - s.y) < 3) { hit(c, 'zap', null); c.zapCd = SP.SPR + 0.3; break; } }
    // pups
    for (const p of o.pups) {
      p.t += dt; const lo = Math.min(p.rest, p.reach) - 1.2, hi = Math.max(p.rest, p.reach) + 1.2;
      if (p.st === 'idle') { for (const c of cars) { if (c.fin || c.pen > 0) continue; const a = wrapD(p.d - carD(c)), v = Math.max(4, c.v); if (a > v * 0.5 && a < v * 1.2 + 2 && c.lat > lo && c.lat < hi && c.yOff < 2) { p.st = 'alert'; p.t = 0; p.car = c; p.ep = (p.ep || 0) + 1;
          if (player && player.px != null && Math.hypot(player.px - TABLE[p.i].x, player.pz - TABLE[p.i].z) < 70) { Audio.tone(620, 0.07, 'square', 0.16, -250); Audio.tone(560, 0.07, 'square', 0.16, -250, 0.14); } break; } } }
      else if (p.st === 'alert' && p.t > PUPT.alert) { p.st = 'lunge'; p.t = 0; p.from = p.lat; p.tgt = clamp(p.car ? p.car.lat : 0, Math.min(p.rest, p.reach), Math.max(p.rest, p.reach)); }
      else if (p.st === 'lunge') { const f = Math.min(1, p.t / PUPT.lunge), e = 1 - (1 - f) * (1 - f); p.lat = p.from + (p.tgt - p.from) * e; if (f >= 1) { p.st = 'hold'; p.t = 0; } }
      else if (p.st === 'hold' && p.t > PUPT.hold) { p.st = 'back'; p.t = 0; p.from = p.lat; }
      else if (p.st === 'back') { const f = Math.min(1, p.t / PUPT.back); p.lat = p.from + (p.rest - p.from) * (f * f * (3 - 2 * f)); if (f >= 1) { p.st = 'cool'; p.t = 0; p.lat = p.rest; } }
      else if (p.st === 'cool' && p.t > PUPT.cool) { p.st = 'idle'; p.t = 0; }
      if (p.st === 'lunge' || p.st === 'hold') for (const c of cars) { if (c.fin || c.pen > 0 || c.pupCd > 0) continue; if (Math.abs(wrapD(carD(c) - p.d)) < 2.2 && Math.abs(c.lat - p.lat) < 2.3 && c.yOff < 1.25) { hit(c, 'pup', null); c.pupCd = 1.4; } }
    }
    // Robot King's static wave: every ~15 s when the player is close to the King
    const king = cars.find(c => c.type === 'bot');
    if (king && player && t > 8) {
      if (wave.st === 0) { wave.cd -= dt; if (wave.cd <= 0 && !king.fin && king.stun <= 0 && Math.abs(player.s - king.s) < 40) { wave.st = 1; wave.t = 0; } }
      else if (wave.st === 1) { wave.t += dt; wave.x = king.px; wave.y = king.py; wave.z = king.pz; if (wave.t > 0.8) { wave.st = 2; wave.t = 0; wave.d0 = carD(king); wave.hit.clear(); if (player.px != null) Audio.tone(260, 0.6, 'sawtooth', 0.18, -180); } }
      else if (wave.st === 2) { wave.t += dt; const r = 1 + wave.t / 0.9 * 28;
        for (const c of cars) { if (c === king || c.fin || wave.hit.has(c)) continue; const dd = Math.abs(wrapD(carD(c) - wave.d0)); if (dd < r && dd > r - 4 && c.yOff < 3) { wave.hit.add(c); hit(c, 'static', king); } }
        if (wave.t > 0.9) { wave.st = 0; wave.cd = 15; } }
    }
  };

  /* ---------- AI: steer away from live pups and spark spots ahead ---------- */
  o.aiAvoid = (c, miss) => {
    const d = carD(c), hwL = (TABLE[0].hw - 1.6);
    for (const p of o.pups) { if (p.st !== 'alert' && p.st !== 'lunge' && p.st !== 'hold') continue; const a = wrapD(p.d - d); if (a < -2 || a > 28) continue;
      if (c.pupSeen !== p || c.pupEp !== p.ep) { c.pupSeen = p; c.pupEp = p.ep; c.pupDodge = Math.random() > miss * 2.2; }
      if (c.pupDodge) return { lat: -p.side * 5.6, slow: false }; }
    const ph = phase(simTRef.t); if (ph.st === 0) return null;
    const pa = sampleAt(startDist + c.s + 10), ax = pa.x + pa.lx * c.lat, az = pa.z + pa.lz * c.lat;
    for (const s of spots) { if (!s.on) continue; if (Math.hypot(s.x - ax, s.z - az) > SP.RAD + 4) continue;
      if (c.sparkSeen !== ph.n) { c.sparkSeen = ph.n; c.sparkDodge = Math.random() > miss * 2.5; } if (!c.sparkDodge) return null;
      const sl = (s.x - pa.x) * pa.lx + (s.z - pa.z) * pa.lz; let lat = sl > c.lat ? sl - (SP.RAD + 2.6) : sl + (SP.RAD + 2.6);
      const cl = clamp(lat, -hwL, hwL); return { lat: cl, slow: Math.abs(cl - lat) > 1.5 }; }
    return null;
  };
  o.spots = spots; o.phase = phase; o.tvYaw = tvYaw;
  const simTRef = { t: 0 }; const upd0 = o.update; o.update = (t, pl) => { simTRef.t = t; upd0(t, pl); };
  return o;
}
