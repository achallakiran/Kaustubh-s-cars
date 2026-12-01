// Loop-de-Loop Speedway: a glow-in-the-dark plastic toy track on stilts, in a kid's room at night.
// The ribbon (deck, rails, stilts) is built from the road frame table, so loops and banked bends come out right by construction.
import * as T from '../voxel/toolkit.js';
import { makeToyFan } from '../voxel/dinos.js';
import { skyDome, checkerTex } from './toy.js';
import { TABLE, LAPLEN, START_U, BOOST_PADS, SPANS, sampleAt } from '../race/track.js';
const THREE = window.THREE;
const { WB } = T;
let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

function deckTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#2a7fe0'; x.fillRect(0, 0, 256, 256);
  const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.18)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#ff8c1f'; x.fillRect(0, 0, 14, 256); x.fillRect(242, 0, 14, 256);
  x.fillStyle = '#ffffff'; for (let i = 1; i < 6; i++) { const lx = i * 256 / 6; x.fillRect(lx - 2, 20, 4, 90); x.fillRect(lx - 2, 148, 4, 90); }
  x.fillStyle = 'rgba(0,30,90,.25)'; x.fillRect(0, 126, 256, 4);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function padTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#ffe25a'; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = '#ff7a00'; x.lineWidth = 12; x.lineJoin = 'miter'; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(14, 20 + i * 40); x.lineTo(64, 56 + i * 40 - 36); x.lineTo(114, 20 + i * 40); x.stroke(); }
  return new THREE.CanvasTexture(c);
}
function floorTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#3a3066'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#463b7a'; x.fillRect(0, 0, 128, 128); x.fillRect(128, 128, 128, 128); x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 3; x.strokeRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 45); return t;
}

// strip geometry along the table: each section gives [left, right] points; builds a quad strip with uv (u across, v along in metres/8)
function strip(sections, uvScale) {
  const n = sections.length, pos = [], uv = [], idx = [];
  sections.forEach((s, i) => { pos.push(s[0][0], s[0][1], s[0][2], s[1][0], s[1][1], s[1][2]); const v = s.v * uvScale; uv.push(0, v, 1, v); if (i < n - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function buildLoopStage(scene) {
  const g = new THREE.Group(); scene.add(g); const o = { group: g };
  scene.add(skyDome([[0, '#0f1030'], [0.4, '#2a2a66'], [0.5, '#4a3a86'], [0.6, '#6a4f99'], [1, '#9a6fa8']]));
  scene.background = new THREE.Color(0x2a2650); scene.fog = new THREE.Fog(0x2a2650, 200, 620);
  const N = TABLE.length, STEPI = 2;   // one section per metre
  const P = (i, a, b) => { const t = TABLE[i % N]; return [t.x + t.lx * a + t.ux * b, t.y + t.ly * a + t.uy * b, t.z + t.lz * a + t.uz * b]; };

  /* ---------- toy-room floor ---------- */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1100), new THREE.MeshLambertMaterial({ map: floorTex() })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0; floor.receiveShadow = true; g.add(floor);

  /* ---------- deck, underside, rails ---------- */
  const deck = [], under = [], railL = [], railR = [], capL = [], capR = [];
  for (let i = 0; i <= N; i += STEPI) { const t = TABLE[i % N], hw = t.hw, v = i * (LAPLEN / N);
    deck.push(Object.assign([P(i, -hw, 0), P(i, hw, 0)], { v: v / 8 })); under.push(Object.assign([P(i, hw, -0.7), P(i, -hw, -0.7)], { v: v / 8 }));
    railL.push(Object.assign([P(i, -hw, 0), P(i, -hw, 1.3)], { v })); railR.push(Object.assign([P(i, hw, 1.3), P(i, hw, 0)], { v }));
    capL.push(Object.assign([P(i, -hw - 0.5, 1.3), P(i, -hw + 0.2, 1.3)], { v })); capR.push(Object.assign([P(i, hw - 0.2, 1.3), P(i, hw + 0.5, 1.3)], { v })); }
  const tex = deckTex(); const deckM = new THREE.Mesh(strip(deck, 1), new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0x6688ff, side: THREE.DoubleSide })); deckM.receiveShadow = true; g.add(deckM);
  const underM = new THREE.Mesh(strip(under, 1), new THREE.MeshLambertMaterial({ color: 0x1b4fb0, side: THREE.DoubleSide })); g.add(underM);
  const railMat = new THREE.MeshLambertMaterial({ color: 0xff8c1f, emissive: 0xaa3a00, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
  for (const s of [railL, railR]) { const m = new THREE.Mesh(strip(s, 1), railMat); m.castShadow = true; g.add(m); }
  for (const s of [capL, capR]) { const m = new THREE.Mesh(strip(s, 1), new THREE.MeshBasicMaterial({ color: 0xffd24a, side: THREE.DoubleSide })); g.add(m); }
  // sides of the deck (blue edge)
  { const sl = [], sr = []; for (let i = 0; i <= N; i += STEPI) { const t = TABLE[i % N]; sl.push(Object.assign([P(i, -t.hw, -0.7), P(i, -t.hw, 0)], { v: 0 })); sr.push(Object.assign([P(i, t.hw, 0), P(i, t.hw, -0.7)], { v: 0 })); }
    for (const s of [sl, sr]) g.add(new THREE.Mesh(strip(s, 1), new THREE.MeshLambertMaterial({ color: 0x2a6fd8, side: THREE.DoubleSide }))); }

  /* ---------- boost pads ---------- */
  const pt = padTex(); const padMat = new THREE.MeshBasicMaterial({ map: pt, side: THREE.DoubleSide }); o.pads = [];
  for (const bu of BOOST_PADS) { const i0 = Math.round(bu * N), sec = []; for (let k = 0; k <= 12; k++) { const i = i0 + k; const t = TABLE[i % N], hw = t.hw - 1.2; sec.push(Object.assign([P(i, -hw, 0.06), P(i, hw, 0.06)], { v: k / 12 })); }
    const m = new THREE.Mesh(strip(sec, 1), padMat); g.add(m); }

  /* ---------- stilts ---------- */
  const stil = []; for (let i = 0; i < N; i += 28) { const t = TABLE[i]; if (t.lp > 0.33 && t.lp < 0.67) continue; const by = t.y - 0.7 + (t.uy < 0 ? 0 : 0); if (by < 1.2) continue; stil.push([t.x, t.z, t.y, t.lp >= 0, i]); }
  { const sm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0x2a5bd9 }), stil.length * 2); sm.frustumCulled = false; const d = new THREE.Object3D(); let k = 0;
    stil.forEach(s => { const h = s[2] - 0.8; d.position.set(s[0], h / 2, s[1]); d.scale.set(2.2, h, 2.2); d.rotation.set(0, 0, 0); d.updateMatrix(); sm.setMatrixAt(k++, d.matrix); d.position.set(s[0], 0.5, s[1]); d.scale.set(5.2, 1, 5.2); d.updateMatrix(); sm.setMatrixAt(k++, d.matrix); });
    sm.count = k; sm.castShadow = true; g.add(sm); }

  /* ---------- start gantry ---------- */
  { const i = Math.round(START_U * N), t = TABLE[i]; const gr = new THREE.Group(); gr.position.set(t.x, t.y, t.z); gr.rotation.y = Math.atan2(t.tx, t.tz); g.add(gr);
    WB(gr, -t.hw - 0.4, 0, 0, 1.2, 13, 1.2, 0xff8c1f); WB(gr, t.hw + 0.4, 0, 0, 1.2, 13, 1.2, 0xff8c1f); WB(gr, 0, 12.2, 0, t.hw * 2 + 2, 1.6, 1.4, 0x2a6fd8);
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(t.hw * 2, 1.6), new THREE.MeshBasicMaterial({ map: checkerTex(), side: THREE.DoubleSide })); ban.position.set(0, 10.6, 0); gr.add(ban);
    WB(gr, 0, 0.03, 0, t.hw * 2, 0.05, 0.7, 0xffffff); }

  const far2 = (x, z, i0) => { let best = 1e9; for (let i = 0; i < N; i += 4) { const di = Math.min(Math.abs(i - i0), N - Math.abs(i - i0)); if (di < 14) continue; const t = TABLE[i], dd = Math.hypot(t.x - x, t.z - z); if (dd < best) best = dd; } return best; };
  /* ---------- toy-room scenery: giant blocks, lamps, toy trees ---------- */
  const far = (x, z) => { let best = 1e9; for (let i = 0; i < N; i += 6) { const t = TABLE[i]; const d = Math.hypot(t.x - x, t.z - z); if (d < best) best = d; } return best; };
  { const bl = [], BC = [0xff5d73, 0xffd23f, 0x4da6ff, 0x7fd36b, 0xb388ff, 0xff9a3c]; let tries = 0; while (bl.length < 46 && tries++ < 600) { const x = (rnd() - 0.5) * 640, z = (rnd() - 0.5) * 460; if (far(x, z) < 32) continue; bl.push([x, z, 8 + rnd() * 16, rnd() * 3, BC[(rnd() * 6) | 0]]); }
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), bl.length); m.frustumCulled = false; const d = new THREE.Object3D(), c = new THREE.Color();
    bl.forEach((b, k) => { d.position.set(b[0], b[2] / 2, b[1]); d.scale.set(b[2], b[2], b[2]); d.rotation.set(0, b[3], 0); d.updateMatrix(); m.setMatrixAt(k, d.matrix); m.setColorAt(k, c.setHex(b[4])); }); m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.castShadow = true; g.add(m); }
  for (let k = 0; k < 14; k++) { let x, z, tr = 0; do { x = (rnd() - 0.5) * 560; z = (rnd() - 0.5) * 380; } while (far(x, z) < 26 && tr++ < 80); const lp = new THREE.Group(); lp.position.set(x, 0, z); g.add(lp); WB(lp, 0, 0, 0, 0.8, 9, 0.8, 0x555a70); WB(lp, 0, 9, 0, 3, 1.4, 3, 0xffe9a0, { emissive: 0xffd36a }); }
  for (let k = 0; k < 22; k++) { let x, z, tr = 0; do { x = (rnd() - 0.5) * 620, z = (rnd() - 0.5) * 440; } while (far(x, z) < 22 && tr++ < 80); const tt = new THREE.Group(); tt.position.set(x, 0, z); g.add(tt); WB(tt, 0, 0, 0, 1.4, 3, 1.4, 0x7a4f2b); WB(tt, 0, 3, 0, 6, 4, 6, 0x2f9a45); WB(tt, 0, 6.6, 0, 4, 3.4, 4, 0x45b85a); }


  /* ---------- toy-block grandstands with cheering toy fans (teddies, robots, tin soldiers) ---------- */
  o.fans = []; { const spots = [[START_U - 0.012, 1], [START_U - 0.012, -1], [START_U + 0.02, 1], [0.15, -1], [0.27, 1], [0.38, -1], [0.5, 1], [0.62, -1], [0.7, 1], [0.78, -1], [0.88, 1]], BC = [0xff5d73, 0xffd23f, 0x4da6ff, 0x7fd36b, 0xb388ff, 0xff9a3c];
    const blocks = []; let n = 0;
    spots.forEach(([u, side], si) => { const i = Math.round(((u % 1) + 1) % 1 * N) % N, t = TABLE[i]; if (t.lp >= 0) return; const off = side * (t.hw + 8), cx = t.x + t.lx * off, cz = t.z + t.lz * off, top = Math.max(1.2, t.y - 0.2); if (far2(cx, cz, i) < t.hw + 5) return;
      blocks.push([cx, cz, top, 12, Math.atan2(t.tx, t.tz), BC[si % 6]]);
      for (let k = 0; k < 5; k++) { const fan = makeToyFan(k % 3, n), a = (k - 2) * 2.5; fan.g.position.set(cx + t.tx * a * 1.4 + t.lx * side * (k % 2 ? 1.2 : -0.6) * -1, top, cz + t.tz * a * 1.4 + t.lz * side * (k % 2 ? 1.2 : -0.6) * -1); fan.g.rotation.y = Math.atan2(-side * t.lx, -side * t.lz) + (rnd() - 0.5) * 0.4; fan.g.scale.setScalar(1.55); g.add(fan.g); o.fans.push(fan); n++; } });
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), blocks.length || 1); m.frustumCulled = false; const d = new THREE.Object3D(), c = new THREE.Color();
    blocks.forEach((b, k) => { d.position.set(b[0], b[2] / 2, b[1]); d.scale.set(12, b[2], 12); d.rotation.set(0, b[4], 0); d.updateMatrix(); m.setMatrixAt(k, d.matrix); m.setColorAt(k, c.setHex(b[5])); }); m.count = blocks.length; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.castShadow = true; g.add(m); }

  o.light = T.lights(scene, { pos: [-60, 150, 90], ext: 220, map: 2048, hemi: 0.55, amb: 0.3, sunI: 0.75, sun: 0xffe0c0, sky: 0x9fa8ff, ground: 0x5a4a8a });
  o.update = (t, pl) => { padMat.color.setScalar(0.85 + 0.15 * Math.sin(t * 6)); o.fans.forEach(f => { f.update(t, pl && Math.hypot((pl.px || 0) - f.g.position.x, (pl.pz || 0) - f.g.position.z) < 36); }); };
  return o;
}
