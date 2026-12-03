// Sofa Hills: a pastel, bouncy sofa world at evening. The road is an upholstered ribbon (knitted top, tufted fabric sides down
// to the rug) that climbs from the seat to the armrest to the top of the backrest and slides back down.
// Hazards decided here and applied by race.js (stage.hazards / stage.aiAvoid / stage.onBounce):
//  - bounce cushions before each climb (the physics lives in race.js; here: models, squish, cues)
//  - pom-pom pillows hopping across the road on a fixed rhythm (dodge, or pass under one mid-hop)
//  - a giant cat paw that swats in from the side on the backrest run, after a shadow warning
//  - Remote Royale's Pillow Fight: a pillow thrown back down the road at the cars behind
import * as T from '../voxel/toolkit.js';
import { cloudSprites } from './toy.js';
import { Audio } from '../core/audio.js';
import { TABLE, LAPLEN, START_U, BOOST_PADS, GAPS, EXTRA, sampleAt, startDist } from '../race/track.js';
const THREE = window.THREE;
const { WB } = T;
let sd = 23; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;
const PASTEL = { pink: 0xff8fbb, mint: 0x7fdcb8, lilac: 0xb08cff, cream: 0xfff3dc, butter: 0xffe680, peach: 0xffc9a8, sky: 0xa8d8ff };

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function knitTex() {   // knitted blanket: rows of V stitches in pastel bands, white edge piping lines, button tufts down the middle
  const [c, x] = canvas(256, 256), rows = ['#ff8fbb', '#ffb0cc', '#ffd59a', '#8fe0c0', '#b79cff', '#ffb0cc'];
  for (let r = 0; r < 16; r++) { x.fillStyle = rows[(r >> 1) % rows.length]; x.fillRect(0, r * 16, 256, 16);
    x.strokeStyle = 'rgba(120,50,100,.3)'; x.lineWidth = 3; for (let k = 0; k < 16; k++) { x.beginPath(); x.moveTo(k * 16 + 2, r * 16 + 3); x.lineTo(k * 16 + 8, r * 16 + 13); x.lineTo(k * 16 + 14, r * 16 + 3); x.stroke(); } }
  x.fillStyle = '#ffffff'; x.fillRect(10, 0, 8, 256); x.fillRect(238, 0, 8, 256);
  x.fillStyle = 'rgba(255,120,170,.85)'; for (const y of [64, 192]) { x.beginPath(); x.arc(128, y, 7, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function fabricTex() {   // tufted upholstery for the sofa sides: soft vertical channels with buttons
  const [c, x] = canvas(128, 128); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 4; k++) { const g = x.createLinearGradient(k * 32, 0, k * 32 + 32, 0); g.addColorStop(0, 'rgba(0,0,0,.16)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.16)'); x.fillStyle = g; x.fillRect(k * 32, 0, 32, 128); }
  x.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(k * 32 + 16, 64, 4, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function rugTex() {
  const [c, x] = canvas(512, 512); x.fillStyle = '#d99aa8'; x.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) { x.strokeStyle = ['#c46f8c', '#7fc4a8', '#9a84d8', '#e0a85a'][r % 4]; x.lineWidth = 14; x.beginPath(); x.arc(256, 256, 30 + r * 30, 0, TAU); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); return t;
}
// quad strip along sections with optional per-vertex colours
function stripC(sections, uvScale, colorOf) {
  const n = sections.length, pos = [], uv = [], col = [], idx = [], cc = new THREE.Color();
  sections.forEach((s, i) => { pos.push(...s[0], ...s[1]); const v = s.v * uvScale; uv.push(0, v, 1, v); if (colorOf) { cc.setHex(colorOf(s)); col.push(cc.r, cc.g, cc.b, cc.r, cc.g, cc.b); } if (i < n - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (colorOf) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function pomPom(col) {   // fluffy pom-pom pillow with a cute face
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: col, emissive: 0x2a1a22 });
  const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7, 1), m); b.position.y = 1.7; g.add(b);
  for (let k = 0; k < 14; k++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), m); const a = k * 2.4, e = Math.sin(k * 1.7) * 1.2; t.position.set(Math.cos(a) * 1.6 * Math.cos(e), 1.7 + Math.sin(e) * 1.6, Math.sin(a) * 1.6 * Math.cos(e)); t.rotation.set(a, e, 0); g.add(t); }
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.2), new THREE.MeshBasicMaterial({ color: 0x2a2233 })); e.position.set(s * 0.55, 2.0, 1.62); g.add(e); }
  const ch = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 0.2), new THREE.MeshBasicMaterial({ color: 0xff7aa8 })); ch.position.set(0, 1.45, 1.66); g.add(ch);
  return g;
}

export function buildSofaStage(scene) {
  const g = new THREE.Group(); scene.add(g); const o = { group: g };
  const N = TABLE.length, DS = LAPLEN / N, STEPI = 2, LV = EXTRA.levels;
  const P = (i, a, b) => { const t = TABLE[((i % N) + N) % N]; return [t.x + t.lx * a + t.ux * b, t.y + t.ly * a + t.uy * b, t.z + t.lz * a + t.uz * b]; };
  const inGap = d => GAPS.some(q => d > q.a * LAPLEN && d < q.b * LAPLEN);
  scene.background = new THREE.Color(0xe8b4d0); scene.fog = new THREE.Fog(0xe2a8c8, 260, 640);

  /* ---------- evening sky, clouds and sparkles ---------- */
  const sky = new THREE.Group(); g.add(sky);
  { const [c, x] = canvas(4, 256), gr = x.createLinearGradient(0, 0, 0, 256); [[0, '#7a6ad8'], [0.35, '#b79cf0'], [0.55, '#ffc1d8'], [0.75, '#ffd9b8'], [1, '#ffe9d6']].forEach(s => gr.addColorStop(s[0], s[1])); x.fillStyle = gr; x.fillRect(0, 0, 4, 256);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 16), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -10; sky.add(dome); }
  try { cloudSprites(g); } catch (e) { }
  { const pos = []; for (let i = 0; i < 260; i++) pos.push((rnd() - 0.5) * 520, 8 + rnd() * 90, (rnd() - 0.5) * 420);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    o.sparkle = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.9, transparent: true, opacity: 0.9, depthWrite: false })); g.add(o.sparkle); }

  /* ---------- rug floor ---------- */
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(1300, 1100), new THREE.MeshLambertMaterial({ map: rugTex() })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; g.add(f); }

  /* ---------- the sofa ribbon: knitted top, piping, tufted sides down to the rug; nothing is drawn inside the climbing gaps ---------- */
  const levelCol = y => y < LV.Y_SEAT + 2.5 ? PASTEL.pink : y < LV.Y_ARM + 2.5 ? PASTEL.mint : PASTEL.lilac;
  const colY = s => { const c1 = new THREE.Color(PASTEL.pink), c2 = new THREE.Color(PASTEL.mint), c3 = new THREE.Color(PASTEL.lilac), y = s.y;
    if (y < LV.Y_ARM) return c1.lerp(c2, clamp((y - LV.Y_SEAT - 1) / (LV.Y_ARM - LV.Y_SEAT - 2), 0, 1)).getHex(); return c2.lerp(c3, clamp((y - LV.Y_ARM - 1) / (LV.Y_BACK - LV.Y_ARM - 2), 0, 1)).getHex(); };
  const kt = knitTex(), ft = fabricTex(), deckMat = new THREE.MeshLambertMaterial({ map: kt, side: THREE.DoubleSide }), sideMat = new THREE.MeshLambertMaterial({ map: ft, vertexColors: true, side: THREE.DoubleSide });
  const pipeMat = new THREE.MeshLambertMaterial({ color: 0xfff6e8, side: THREE.DoubleSide });
  const runs = []; { let cur = null; for (let i = 0; i <= N; i += STEPI) { const d = i * DS; if (inGap(d % LAPLEN)) { cur = null; continue; } if (!cur) { cur = []; runs.push(cur); } cur.push(i); } }
  if (runs.length > 1 && runs[0][0] === 0 && runs[runs.length - 1][runs[runs.length - 1].length - 1] >= N) { /* joined at the lap seam */ }
  const PH = 0.55;   // piping height
  for (const run of runs) {
    const deck = [], sL = [], sR = [], pL = [], pR = [];
    for (const i of run) { const t = TABLE[i % N], hw = t.hw, v = i * DS;
      deck.push(Object.assign([P(i, -hw, 0), P(i, hw, 0)], { v: v / 16 }));
      sL.push(Object.assign([[...P(i, -hw - 0.6, PH)].map((q, k) => q), [t.x + t.lx * (-hw - 0.6), 0, t.z + t.lz * (-hw - 0.6)]], { v: v / 8, y: t.y }));
      sR.push(Object.assign([[t.x + t.lx * (hw + 0.6), 0, t.z + t.lz * (hw + 0.6)], P(i, hw + 0.6, PH)], { v: v / 8, y: t.y }));
      pL.push(Object.assign([P(i, -hw - 0.7, PH), P(i, -hw + 0.1, PH)], { v })); pR.push(Object.assign([P(i, hw - 0.1, PH), P(i, hw + 0.7, PH)], { v })); }
    const dm = new THREE.Mesh(stripC(deck, 1), deckMat); dm.receiveShadow = true; g.add(dm);
    g.add(new THREE.Mesh(stripC(sL, 1, colY), sideMat)); g.add(new THREE.Mesh(stripC(sR, 1, colY), sideMat));
    g.add(new THREE.Mesh(stripC(pL, 1), pipeMat)); g.add(new THREE.Mesh(stripC(pR, 1), pipeMat));
    // inner piping wall (low soft kerb) so the edge reads as a cushion seam
    const kL = [], kR = []; for (const i of run) { const t = TABLE[i % N], hw = t.hw, v = i * DS; kL.push(Object.assign([P(i, -hw + 0.1, PH), P(i, -hw + 0.1, 0)], { v })); kR.push(Object.assign([P(i, hw - 0.1, 0), P(i, hw - 0.1, PH)], { v })); }
    g.add(new THREE.Mesh(stripC(kL, 1), pipeMat)); g.add(new THREE.Mesh(stripC(kR, 1), pipeMat));
  }
  // end faces at each gap: the drop-off on the low side and the tall cushion face on the high side
  for (const q of GAPS) { if (GAPS.indexOf(q) === 2) continue;
    for (const [dd, sgn] of [[q.a * LAPLEN, 1], [q.b * LAPLEN, -1]]) { const i = Math.round(dd / DS) % N, t = TABLE[i], hw = t.hw + 0.6, w = 2 * hw;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(w, t.y + PH), new THREE.MeshLambertMaterial({ map: ft, color: levelCol(t.y), emissive: 0x241820, side: THREE.DoubleSide })); face.position.set(t.x, (t.y + PH) / 2, t.z); face.rotation.y = Math.atan2(t.tx, t.tz); g.add(face);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, w, 10), pipeMat); pipe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(t.lx, 0, t.lz).normalize()); pipe.position.set(t.x, t.y + 0.2, t.z); g.add(pipe); } }
  // tassels hanging from the outer piping
  { const pts = []; for (let i = 0; i < N; i += 14) { const t = TABLE[i]; if (inGap(i * DS)) continue; for (const s of [-1, 1]) pts.push(P(i, s * (t.hw + 0.75), 0.1)); }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 1.6, 0.5), new THREE.MeshLambertMaterial({ color: 0xffd23f, emissive: 0x3a2a00 }), pts.length), d = new THREE.Object3D();
    pts.forEach((p, k) => { d.position.set(p[0], p[1] - 0.8, p[2]); d.updateMatrix(); im.setMatrixAt(k, d.matrix); }); im.frustumCulled = false; g.add(im); o.tassels = { im, pts }; }

  /* ---------- the crevices under each climb: dark fabric fold with lost coins, popcorn and a TV remote ---------- */
  for (const q of GAPS) { if (GAPS.indexOf(q) === 2) continue; const i = Math.round((q.a + q.b) / 2 * LAPLEN / DS) % N, t = TABLE[i], cv = new THREE.Group(); cv.position.set(t.x, 0, t.z); cv.rotation.y = Math.atan2(t.tx, t.tz); g.add(cv);
    WB(cv, 0, 0, 0, 2 * t.hw + 2, 0.8, 10, 0xc27a9a); WB(cv, 0, 0.8, 0, 2 * t.hw + 2, 0.3, 3, 0x9a5578);
    for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.25, 16), new THREE.MeshLambertMaterial({ color: 0xffd23f, emissive: 0x5a4400 })); c.position.set((rnd() - 0.5) * t.hw * 1.6, 1.0 + rnd() * 0.3, (rnd() - 0.5) * 6); c.rotation.set(rnd(), 0, rnd()); cv.add(c); }
    for (let k = 0; k < 6; k++) WB(cv, (rnd() - 0.5) * t.hw * 1.6, 0.9, (rnd() - 0.5) * 6, 1.1, 1.1, 1.1, 0xfffbe8);
    const rm = WB(cv, t.hw * 0.4, 0.9, 1, 1.6, 0.7, 6, 0x3a3d52); rm.rotation.y = 0.6; }

  /* ---------- bounce cushions (squish when used) with glow rings and arrow cues; band boost strips ---------- */
  o.cushions = [];
  for (const q of GAPS) { const A = q.a * LAPLEN, i0 = Math.round((A - 3) / DS) % N, t = TABLE[i0], lc = (q.l0 + q.l1) / 2, w = q.l1 - q.l0, gp = new THREE.Group(); const p = P(i0, lc, 0); gp.position.set(p[0], p[1], p[2]); gp.rotation.y = Math.atan2(t.tx, t.tz); g.add(gp);
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), new THREE.MeshLambertMaterial({ color: [PASTEL.butter, PASTEL.sky, PASTEL.peach][GAPS.indexOf(q) % 3], emissive: 0x3a2a20 })); body.scale.set(w / 2, 1.4, 3.6); body.position.y = 0.2; gp.add(body);
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 12), new THREE.MeshLambertMaterial({ color: 0xff7aa8 })); btn.position.y = 1.55; gp.add(btn);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); ring.rotation.x = Math.PI / 2; ring.scale.set(w / 2 + 0.6, 4.2, 1); ring.position.y = 0.08; gp.add(ring);
    o.cushions.push({ q, gp, body, ring, d: A, lc, sq: 0 });
    // arrows on the road leading to the cushion, and a boost strip in its lane
    for (let k = 1; k <= 3; k++) { const ia = Math.round((A - 10 - k * 7) / DS) % N, ta = TABLE[ia], pa = P(ia, lc, 0.07), ar = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(3.2, w * 0.6), 2.4), new THREE.MeshBasicMaterial({ map: arrowTex(), transparent: true, depthWrite: false })); ar.position.set(pa[0], pa[1], pa[2]); ar.rotation.order = 'YXZ'; ar.rotation.set(-Math.PI / 2, Math.atan2(ta.tx, ta.tz) + Math.PI, 0); g.add(ar); }
    const sec = []; for (let k = 0; k <= 10; k++) { const i = Math.round((A - 16) / DS) + k; sec.push(Object.assign([P(i, q.l0 + 0.3, 0.06), P(i, q.l1 - 0.3, 0.06)], { v: k / 10 })); } g.add(new THREE.Mesh(stripC(sec, 1), padMat())); }
  function arrowTex() { if (arrowTex.t) return arrowTex.t; const [c, x] = canvas(64, 64); x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.moveTo(32, 4); x.lineTo(60, 40); x.lineTo(42, 40); x.lineTo(42, 60); x.lineTo(22, 60); x.lineTo(22, 40); x.lineTo(4, 40); x.closePath(); x.fill(); return (arrowTex.t = new THREE.CanvasTexture(c)); }
  function padMat() { if (padMat.m) return padMat.m; const [c, x] = canvas(128, 128); x.fillStyle = '#ffe680'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#ff7aa8'; x.lineWidth = 12; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(14, 20 + i * 40); x.lineTo(64, 4 + i * 40); x.lineTo(114, 20 + i * 40); x.stroke(); } return (padMat.m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide })); }
  for (const bu of BOOST_PADS) { const i0 = Math.round(bu * N), sec = []; for (let k = 0; k <= 12; k++) { const i = i0 + k, hw = TABLE[i % N].hw - 1.6; sec.push(Object.assign([P(i, -hw, 0.06), P(i, hw, 0.06)], { v: k / 12 })); } g.add(new THREE.Mesh(stripC(sec, 1), padMat())); }
  o.onBounce = (c, gq) => { const cu = o.cushions.find(q => q.q === gq); if (cu) cu.sq = 0.45; };

  /* ---------- start arch: two giant pillows and a ribbon banner ---------- */
  { const i = Math.round(START_U * N) % N, t = TABLE[i], gr = new THREE.Group(); gr.position.set(t.x, t.y, t.z); gr.rotation.y = Math.atan2(t.tx, t.tz); g.add(gr); const w = t.hw + 2.2;
    for (const s of [-1, 1]) { WB(gr, s * w, 0, 0, 1.4, 12, 1.4, PASTEL.lilac); const pl = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshLambertMaterial({ color: PASTEL.pink })); pl.scale.set(2.4, 2.4, 1.2); pl.position.set(s * w, 13, 0); gr.add(pl); }
    const [c, x] = canvas(1024, 128); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 1024, 128); for (let k = 0; k < 16; k++) { x.fillStyle = k % 2 ? '#ffb3cf' : '#cdb4ff'; x.fillRect(k * 64, 0, 64, 18); x.fillRect(k * 64 + 32, 110, 32, 18); }
    x.font = '900 72px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ff5d8f'; x.fillText('SOFA HILLS', 512, 66);
    const bn = new THREE.Mesh(new THREE.PlaneGeometry(2 * w - 2, 3.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide })); bn.position.set(0, 10.4, 0); bn.rotation.y = Math.PI; gr.add(bn); }

  /* ---------- living-room set dressing (far from the road) ---------- */
  const far = (x, z) => { let b = 1e9; for (let i = 0; i < N; i += 8) { const t = TABLE[i], d = Math.hypot(t.x - x, t.z - z) - t.hw; if (d < b) b = d; } return b; };
  const spot = (minD, rMin, rMax) => { for (let k = 0; k < 300; k++) { const a = rnd() * TAU, r = rMin + rnd() * (rMax - rMin), x = Math.cos(a) * r * 1.4, z = Math.sin(a) * r; if (far(x, z) > minD) return [x, z, a]; } return null; };
  o.lamps = [];
  for (let k = 0; k < 2; k++) { const s = spot(30, 140, 220); if (!s) continue; const lp = new THREE.Group(); lp.position.set(s[0], 0, s[1]); g.add(lp);
    WB(lp, 0, 0, 0, 10, 2, 10, 0xd9b48a); WB(lp, 0, 2, 0, 1.6, 50, 1.6, 0xd9b48a); const sh = new THREE.Mesh(new THREE.CylinderGeometry(9, 14, 14, 20, 1, true), new THREE.MeshLambertMaterial({ color: 0xfff1c8, emissive: 0xffc860, side: THREE.DoubleSide })); sh.position.y = 52; lp.add(sh);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0xffd890, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.set(70, 70, 1); gl.position.y = 50; lp.add(gl); o.lamps.push(gl); }
  function glow() { if (glow.t) return glow.t; const [c, x] = canvas(128, 128), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,230,170,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return (glow.t = new THREE.CanvasTexture(c)); }
  { const s = spot(30, 150, 230); if (s) { const tv = new THREE.Group(); tv.position.set(s[0], 0, s[1]); tv.rotation.y = Math.atan2(-s[0], -s[1]); g.add(tv); WB(tv, 0, 0, 0, 60, 14, 14, 0x6a4a3a); WB(tv, 0, 14, 0, 56, 34, 3, 0x1a1a24); o.tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(52, 30), new THREE.MeshBasicMaterial({ color: 0x7fd8ff })); o.tvScreen.position.set(0, 31, 1.6); tv.add(o.tvScreen); } }
  { const s = spot(26, 100, 200); if (s) { const tb = new THREE.Group(); tb.position.set(s[0], 0, s[1]); g.add(tb); WB(tb, 0, 9, 0, 40, 2, 24, 0xc98f5a); for (const [x, z] of [[-17, -9], [17, -9], [-17, 9], [17, 9]]) WB(tb, x, 0, z, 2, 9, 2, 0xa8723f);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(7, 5, 4, 20), new THREE.MeshLambertMaterial({ color: 0xff5d73 })); bowl.position.set(0, 13, 0); tb.add(bowl); for (let k = 0; k < 26; k++) WB(tb, (rnd() - 0.5) * 11, 14.5 + rnd() * 2.5, (rnd() - 0.5) * 11, 1.4, 1.4, 1.4, k % 4 ? 0xfffbe8 : 0xffe680); } }
  for (let k = 0; k < 10; k++) { const s = spot(18, 80, 240); if (!s) continue; const pw = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshLambertMaterial({ color: Object.values(PASTEL)[k % 7], emissive: 0x22181c })); pw.scale.set(9 + rnd() * 5, 6 + rnd() * 3, 7 + rnd() * 4); pw.position.set(s[0], 4, s[1]); pw.rotation.y = rnd() * 3; g.add(pw); }
  { const s = spot(26, 120, 230); if (s) { const pl = new THREE.Group(); pl.position.set(s[0], 0, s[1]); g.add(pl); const pot = new THREE.Mesh(new THREE.CylinderGeometry(8, 6, 12, 16), new THREE.MeshLambertMaterial({ color: 0xff9a7a })); pot.position.y = 6; pl.add(pot);
      for (let k = 0; k < 9; k++) { const lf = WB(pl, 0, 12, 0, 3, 22, 1, 0x6ccf8a); lf.rotation.set(Math.sin(k) * 0.6, k * 0.7, Math.cos(k * 1.3) * 0.6); } } }

  /* ---------- pom-pom pillows hopping across the road (pure functions of the clock) ---------- */
  const POMS = [0.04, 0.09, 0.30, 0.40, 0.70, 0.80, 0.88].map((u, k) => ({ d: u * LAPLEN, i: Math.round(u * N) % N, w: 0.55 + (k % 3) * 0.12, ph: k * 1.9, hp: 2.6 + (k % 2) * 0.6, g: pomPom(Object.values(PASTEL)[k % 7]), lat: 0, h: 0 }));
  POMS.forEach(p => g.add(p.g));
  const pomAt = (p, t) => { const hw = TABLE[p.i].hw - 1.8; p.lat = hw * Math.sin(t * p.w + p.ph); p.h = 3.2 * Math.abs(Math.sin(t * p.hp + p.ph)); };

  /* ---------- the cat paw on the backrest run: shadow warning, swat in from the side, back out ---------- */
  const back0 = EXTRA.gaps[1].b * LAPLEN + 25, back1 = EXTRA.slide[0] * LAPLEN - 5;
  const PAWS = [0, 1].map(k => { const d = back0 + (back1 - back0) * (0.3 + k * 0.45), i = Math.round(d / DS) % N; return { d, i, side: k ? 1 : -1, off: k * 3.5, st: 0, k: 0, lat: 0, h: 0 }; });
  const PAWC = { PERIOD: 7, TEL: 1.3, SW: 0.55, OUT: 0.6 };
  const pawState = (p, t) => { const m = ((t + p.off) % PAWC.PERIOD + PAWC.PERIOD) % PAWC.PERIOD, hw = TABLE[p.i].hw, start = p.side * (hw + 6), end = -p.side * 1.5;
    if (t < 4 || m >= PAWC.TEL + PAWC.SW + PAWC.OUT) { p.st = 0; p.lat = start; p.h = 14; return; }
    if (m < PAWC.TEL) { p.st = 1; p.k = m / PAWC.TEL; p.lat = start - p.side * 2 * p.k; p.h = 12 - 3 * p.k; return; }
    if (m < PAWC.TEL + PAWC.SW) { p.st = 2; p.k = (m - PAWC.TEL) / PAWC.SW; p.lat = start + (end - start) * p.k; p.h = 9 * (1 - p.k) + 0.6 * p.k; if (p.k > 0.4) p.h = 0.6; return; }
    p.st = 3; p.k = (m - PAWC.TEL - PAWC.SW) / PAWC.OUT; p.lat = end + (start - end) * p.k; p.h = 0.6 + 13 * p.k; };
  const pawMat = new THREE.MeshLambertMaterial({ color: 0xffa15a, emissive: 0x3a1a00 }), beanMat = new THREE.MeshLambertMaterial({ color: 0xff8fb8 });
  PAWS.forEach(p => { p.g = new THREE.Group(); g.add(p.g); const paw = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), pawMat); paw.scale.set(3.2, 1.6, 3.6); p.g.add(paw);
    for (const [x, z] of [[-1.8, 2.4], [-0.6, 3.0], [0.6, 3.0], [1.8, 2.4]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), beanMat); b.position.set(x, -1.2, z); p.g.add(b); }
    const pad = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 8), beanMat); pad.position.set(0, -1.3, 0.6); pad.scale.set(1, 0.4, 0.8); p.g.add(pad);
    p.arm = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 1, 12), pawMat); g.add(p.arm);
    p.head = new THREE.Group(); g.add(p.head); const hm = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), pawMat); hm.scale.set(5.5, 4.6, 4.6); p.head.add(hm);   // the cat peeking over the backrest
    for (const s2 of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3.6, 4), pawMat); ear.position.set(s2 * 3.2, 4.4, 0); ear.rotation.z = -s2 * 0.3; p.head.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), new THREE.MeshBasicMaterial({ color: 0x3a2a1a })); eye.position.set(s2 * 2.0, 0.8, 4.0); p.head.add(eye);
      const wh = new THREE.Mesh(new THREE.BoxGeometry(4, 0.15, 0.15), new THREE.MeshBasicMaterial({ color: 0xffffff })); wh.position.set(s2 * 4.6, -0.8, 3.6); wh.rotation.z = s2 * 0.15; p.head.add(wh); }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), beanMat); nose.position.set(0, -0.4, 4.5); p.head.add(nose);
    for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(1, 0.3, 1), new THREE.MeshLambertMaterial({ color: 0xe0782a })); st.position.set(0, 0.6 + k * 0.01, -1 - k * 1.1); st.scale.set(5, 1, 0.5); p.g.add(st); }
    p.shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x3a1838, transparent: true, opacity: 0.0, depthWrite: false })); p.shadow.rotation.x = -Math.PI / 2; g.add(p.shadow); });

  /* ---------- Pillow Fight (Remote Royale) ---------- */
  const pillow = { st: 0, cd: 12, t: 0, d: 0, lat: 0, h: 0, owner: null, hit: new Set() };
  pillow.g = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshLambertMaterial({ color: PASTEL.pink, emissive: 0x3a1a26 })); pillow.g.scale.set(2.2, 1.1, 1.8); pillow.g.visible = false; g.add(pillow.g);

  o.light = T.lights(scene, { pos: [-90, 200, 70], ext: 240, map: 2048, hemi: 0.42, amb: 0.2, sunI: 0.85, sun: 0xffe0c8, sky: 0xffd0e8, ground: 0x8a6090 });

  /* ---------- per frame ---------- */
  const carD = c => (((startDist + c.s) % LAPLEN) + LAPLEN) % LAPLEN;
  const wrapD = x => { x %= LAPLEN; if (x > LAPLEN / 2) x -= LAPLEN; if (x < -LAPLEN / 2) x += LAPLEN; return x; };
  const Yv = new THREE.Vector3(0, 1, 0), va = new THREE.Vector3(), vb = new THREE.Vector3();
  o.update = (t, pl) => {
    if (pl && pl.px != null) sky.position.set(pl.px, 0, pl.pz);
    for (const cu of o.cushions) { cu.sq = Math.max(0, cu.sq - 1 / 60); const k = cu.sq > 0 ? Math.sin((0.45 - cu.sq) / 0.45 * Math.PI * 3) * (cu.sq / 0.45) : 0, w = (cu.q.l1 - cu.q.l0) / 2;
      cu.body.scale.set(w * (1 + 0.25 * k), 1.4 * (1 - 0.45 * k) + 0.08 * Math.sin(t * 3 + cu.d), 3.6 * (1 + 0.2 * k)); cu.ring.material.opacity = 0.5 + 0.4 * Math.abs(Math.sin(t * 4)); }
    for (const p of POMS) { pomAt(p, t); const q = P(p.i, p.lat, p.h); p.g.position.set(q[0], q[1], q[2]); const sq = p.h < 0.4 ? 1 - (0.4 - p.h) : 1; p.g.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); p.g.rotation.y = Math.atan2(TABLE[p.i].tx, TABLE[p.i].tz) + Math.PI; }
    for (const p of PAWS) { pawState(p, t); p.g.visible = p.arm.visible = p.st !== 0; const tt = TABLE[p.i], q = P(p.i, p.lat, p.h + 1.5); p.g.position.set(q[0], q[1], q[2]); p.g.rotation.y = Math.atan2(-p.side * tt.lx, -p.side * tt.lz);
      const sh = P(p.i, p.st === 1 ? p.side * (tt.hw * 0.5) : p.lat, 0.08); p.shadow.position.set(sh[0], sh[1], sh[2]); const so = p.st === 1 ? 0.15 + 0.35 * p.k : p.st === 2 ? 0.45 : 0; p.shadow.material.opacity = so; p.shadow.scale.setScalar(p.st === 1 ? 2 + 3 * p.k : 4.5); p.shadow.visible = so > 0;
      const top = P(p.i, p.side * (tt.hw + 11), 11); p.head.position.set(top[0], top[1] + 2.5, top[2]); p.head.rotation.y = p.g.rotation.y; p.head.visible = p.g.visible; va.set(q[0], q[1], q[2]); vb.set(top[0], top[1], top[2]); p.arm.position.copy(va).add(vb).multiplyScalar(0.5); p.arm.scale.set(1, va.distanceTo(vb), 1); p.arm.quaternion.setFromUnitVectors(Yv, vb.sub(va).normalize()); }
    if (pillow.st === 2) { const q = P(Math.round(pillow.d / DS), pillow.lat, pillow.h + 1); pillow.g.position.set(q[0], q[1], q[2]); pillow.g.rotation.x += 0.2; pillow.g.visible = true; }
    else if (pillow.st === 1 && pillow.owner && pillow.owner.px != null) { pillow.g.visible = true; pillow.g.position.set(pillow.owner.px, pillow.owner.py + 5 + Math.sin(t * 20) * 0.3, pillow.owner.pz); }
    else pillow.g.visible = false;
    if (o.tvScreen) o.tvScreen.material.color.setHSL((t * 0.05) % 1, 0.6, 0.72);
    o.lamps.forEach((l, k) => l.material.opacity = 0.75 + 0.1 * Math.sin(t * 2 + k));
    o.sparkle.material.opacity = 0.6 + 0.35 * Math.sin(t * 3);
  };

  /* ---------- hits ---------- */
  o.hazards = (dt, t, cars, hit, player) => {
    for (const c of cars) { c.pomCd = Math.max(0, (c.pomCd || 0) - dt); c.pawCd = Math.max(0, (c.pawCd || 0) - dt); }
    for (const p of POMS) { pomAt(p, t); if (p.h > 1.6) continue; for (const c of cars) { if (c.fin || c.pen > 0 || c.pomCd > 0) continue; if (Math.abs(wrapD(carD(c) - p.d)) < 2.2 && Math.abs(c.lat - p.lat) < 2.6 && c.yOff < 1.4) { hit(c, 'pom', null); c.pomCd = 1.5; } } }
    for (const p of PAWS) { pawState(p, t); if (p.st !== 2 || p.k < 0.35) continue; for (const c of cars) { if (c.fin || c.pen > 0 || c.pawCd > 0) continue; const lo = Math.min(p.lat, p.side * (TABLE[p.i].hw + 1)), hi = Math.max(p.lat, p.side * (TABLE[p.i].hw + 1));
        if (Math.abs(wrapD(carD(c) - p.d)) < 3.4 && c.lat > lo - 2.2 && c.lat < hi + 2.2 && c.yOff < 2.5) { hit(c, 'paw', null); c.pawCd = 2; c.vLat += -p.side * 9; if (c === player) Audio.tone(320, 0.18, 'sawtooth', 0.25, -200); } } }
    // Pillow Fight: the boss winds up when the player is close behind, then throws a pillow that bounces back down the road
    const boss = cars.find(c => c.type === 'rmt');
    if (boss && player && t > 8) {
      if (pillow.st === 0) { pillow.cd -= dt; const gap = boss.s - player.s; if (pillow.cd <= 0 && !boss.fin && boss.stun <= 0 && gap > 4 && gap < 55) { pillow.st = 1; pillow.t = 0; pillow.owner = boss; Audio.tone(300, 0.6, 'triangle', 0.15, 300); } }
      else if (pillow.st === 1) { pillow.t += dt; if (pillow.t > 0.8) { pillow.st = 2; pillow.t = 0; pillow.d = carD(boss) - 2; pillow.lat = boss.lat; pillow.hit.clear(); } }
      else if (pillow.st === 2) { pillow.t += dt; pillow.d = (pillow.d - 7 * dt + LAPLEN) % LAPLEN; pillow.lat += clamp(player.lat - pillow.lat, -1, 1) * 2.2 * dt; pillow.h = 2.4 * Math.abs(Math.sin(pillow.t * 5));
        for (const c of cars) { if (c === boss || c.fin || pillow.hit.has(c) || c.pen > 0) continue; if (Math.abs(wrapD(carD(c) - pillow.d)) < 2.4 && Math.abs(c.lat - pillow.lat) < 2.6 && pillow.h < 1.7 && c.yOff < 1.5) { pillow.hit.add(c); hit(c, 'pillow', boss); pillow.t = 99; } }
        if (pillow.t > 4.2) { pillow.st = 0; pillow.cd = 14; } }
    }
  };

  /* ---------- AI: dodge the swatting paw and low pom-poms ahead ---------- */
  o.aiAvoid = (c, miss) => {
    const d = carD(c), t = simT.t;
    for (const p of PAWS) { const a = wrapD(p.d - d); if (a < -2 || a > 26) continue; pawState(p, t); if (p.st === 1 || p.st === 2) { if (c.pawEp !== Math.floor((t + p.off) / PAWC.PERIOD) + p.side * 1000) { c.pawEp = Math.floor((t + p.off) / PAWC.PERIOD) + p.side * 1000; c.pawDodge = Math.random() > miss * 2.2; } if (c.pawDodge) return { lat: -p.side * (TABLE[p.i].hw - 1.6), slow: false }; } }
    for (const p of POMS) { const a = wrapD(p.d - d); if (a < 3 || a > 16) continue; const tt = t + a / Math.max(5, c.v); const q = { i: p.i, w: p.w, ph: p.ph, hp: p.hp }; pomAt(q, tt); if (q.h < 1.6 && Math.abs(q.lat - c.lat) < 3) { if (c.pomEp !== p) { c.pomEp = p; c.pomDodge = Math.random() > miss * 2; } if (c.pomDodge) return { lat: q.lat > 0 ? q.lat - 5 : q.lat + 5, slow: false }; } }
    return null;
  };
  const simT = { t: 0 }; const u0 = o.update; o.update = (t, pl) => { simT.t = t; u0(t, pl); };
  return o;
}
