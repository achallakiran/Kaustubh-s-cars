// Race hazards (rolling beach-ball pals, spring clowns), item boxes and five items.
// Everything is built once up front and pooled, so using an item never allocates or compiles anything mid-race.
import * as T from '../voxel/toolkit.js';
import { Audio } from '../core/audio.js';
import { makeStego } from '../voxel/dinos.js';
import { makeClown, makeDuckie, makeBabyDino } from '../voxel/characters.js';
import { sampleAt, LAPLEN, startDist, HAZ } from './track.js';
const THREE = window.THREE;
const { WB, SPH, CYL } = T;
export const ITEMS = {
  shoe: ['👟', 'Rocket Sneakers', 'Huge speed burst'], banana: ['🍌', 'Banana Peel', 'Drops behind you'], ball: ['🏐', 'Bouncy Ball', 'Bounces and bonks'],
  bubble: ['🛡️', 'Bubble Shield', 'Blocks and reflects'], glove: ['🥊', 'Spring Glove', 'Punches the car ahead'],
};
const wrap = d => ((d % LAPLEN) + LAPLEN + LAPLEN / 2) % LAPLEN - LAPLEN / 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = w => { let t = 0; for (const k in w) t += w[k]; let r = Math.random() * t; for (const k in w) { r -= w[k]; if (r <= 0) return k; } return 'shoe'; };
const WEIGHTS = [{ bubble: 3, banana: 3, shoe: 1, ball: 1, glove: 1 }, { glove: 3, ball: 3, shoe: 2, banana: 1, bubble: 1 }, { glove: 3, ball: 3, shoe: 2, banana: 1, bubble: 1 }, { shoe: 4, glove: 3, ball: 3, bubble: 1 }, { shoe: 4, glove: 3, ball: 3, bubble: 1 }];
const HITS = {   // stun seconds, hop, label colour and word
  ball: { stun: 1.3, vy: 0, txt: 'OUCH!' }, clown: { stun: 1.2, vy: 7, txt: 'BOING!' }, banana: { stun: 1.7, vy: 6, txt: 'SLIP!', spin: 20 },
  duck: { stun: 1.0, vy: 5, txt: 'QUACK!' }, drum: { stun: 1.6, vy: 12, txt: 'BOOM!' }, roar: { stun: 1.3, vy: 3, txt: 'ROAAAR!' },
  bonk: { stun: 1.4, vy: 14, txt: 'BONK!' }, zap: { stun: 0.9, vy: 3, txt: 'ZAP!', spin: 16 }, pup: { stun: 1.0, vy: 4, txt: 'WOOF!', spin: 18 }, static: { stun: 0.5, vy: 2, txt: 'STATIC!' }, pom: { stun: 0.9, vy: 5, txt: 'BOOF!' }, paw: { stun: 1.1, vy: 4, txt: 'SWAT!', spin: 16 }, pillow: { stun: 1.2, vy: 6, txt: 'FWUMP!' }, cube: { stun: 1.0, vy: 5, txt: 'CLONK!', spin: 16 }, glove: { stun: 1.6, vy: 9, txt: 'POW!', shove: 14 },
};

/* ---- shared art ---- */
function beachBallGeo(r) {
  const g = new THREE.SphereGeometry(r, 24, 16), pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  const cols = [0xff4d6d, 0xffffff, 0xffd23f, 0xffffff, 0x4da6ff, 0xffffff];
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); const sec = Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI * 2) * 6) % 6; c.setHex(Math.abs(y) > r * 0.9 ? 0xffffff : cols[sec]); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
const BALL_GEO = beachBallGeo(1), BALL_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
const beachBall = r => { const m = new THREE.Mesh(BALL_GEO, BALL_MAT); m.scale.setScalar(r); return m; };
function qTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 128, 128); g.addColorStop(0, '#c9a5ff'); g.addColorStop(1, '#7a4bd8'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = '#ffd23f'; x.lineWidth = 10; x.strokeRect(6, 6, 116, 116); x.fillStyle = '#fff'; x.strokeStyle = '#4a2a99'; x.lineWidth = 8; x.font = '900 96px Fredoka, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText('?', 64, 70); x.fillText('?', 64, 70);
  const t = new THREE.CanvasTexture(c); return t;
}
function glowTex(hex) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, hex + 'cc'); g.addColorStop(1, hex + '00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
const noShadow = o => o.traverse(m => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } });

export function createObjects({ root, cars, fx, latMax, onHit }) {
  const objs = new THREE.Group(); root.add(objs);
  const at = (s, lat) => { const p = sampleAt(startDist + s); return { p, x: p.x + p.lx * lat, y: p.y + (p.ly || 0) * lat, z: p.z + p.lz * lat }; };
  const hidden = [];   // pooled things switched on and off
  const pool = (n, make) => { const a = []; for (let i = 0; i < n; i++) { const o = make(); o.visible = false; objs.add(o); hidden.push(o); a.push(o); } return a; };
  const blobMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false });
  const blobGeo = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2);
  const blob = () => { const m = new THREE.Mesh(blobGeo, blobMat); m.renderOrder = 1; return m; };

  /* ---- rolling beach-ball pals: bounce side to side with a cute face ---- */
  HITS.drum.txt = HAZ.boulder ? 'STOMP!' : 'BOOM!';
  const BALL_U = HAZ.ball, POP_U = HAZ.pop, DUCK_U = HAZ.duck, DRUM_U = HAZ.drum, BOX_U = HAZ.box;
  const balls = BALL_U.map((u, i) => {
    const g = new THREE.Group(), roll = new THREE.Group(), face = new THREE.Group(); g.add(roll, face);
    roll.add(beachBall(1.4));
    for (const s of [-1, 1]) { SPH(face, s * 0.5, 0.45, 1.25, 0.34, 0xffffff, {}, 10, 8); SPH(face, s * 0.5, 0.45, 1.5, 0.17, 0x1a1a2e, {}, 8, 6); WB(face, s * 0.78 - 0.18, 0.98, 1.1, 0.36, 0.08, 0.1, 0x6b3a1f); }
    WB(face, -0.5, -0.45, 1.28, 1.0, 0.16, 0.14, 0x7a1d2e); WB(face, -0.62, -0.38, 1.28, 0.16, 0.16, 0.14, 0x7a1d2e); WB(face, 0.46, -0.38, 1.28, 0.16, 0.16, 0.14, 0x7a1d2e);
    SPH(face, -0.95, -0.2, 1.1, 0.26, 0xff9aa8, {}, 8, 6); SPH(face, 0.95, -0.2, 1.1, 0.26, 0xff9aa8, {}, 8, 6);
    const b = blob(); b.scale.setScalar(1.5); g.userData.blob = b; objs.add(g); objs.add(b); noShadow(g);
    return { g, roll, face, blob: b, d: u * LAPLEN, ph: i * 1.7, sp: 0.55 + (i % 3) * 0.15, lat: 0, h: 0, vx: 0 };
  });

  /* ---- spring clowns: jack-in-the-box, warning shake, high boing, landing marker ---- */
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false });
  const ringGeo = new THREE.RingGeometry(1.6, 2.3, 24).rotateX(-Math.PI / 2);
  const SPR_N = 8, SPR_Y0 = 1.6, SPR_STEP = 0.4, TORSO_Y = 6 * 0.12 * 1.6;   // torso of the clown model starts 6 voxels up at scale 1.6
  const pops = POP_U.map((u, i) => {
    const g = new THREE.Group(), box = new THREE.Group(); g.add(box);
    WB(box, 0, 0, 0, 3.6, 1.6, 3.6, 0x4da6ff); WB(box, 0, 1.5, 0, 3.9, 0.25, 3.9, 0xffd23f);
    for (const [px, pz] of [[-1.2, 1.84], [0, 1.84], [1.2, 1.84]]) SPH(box, px, 0.8, pz, 0.3, 0xffffff, {}, 8, 6);
    for (const [px, pz] of [[-1.2, -1.84], [0, -1.84], [1.2, -1.84]]) SPH(box, px, 0.8, pz, 0.3, 0xffffff, {}, 8, 6);
    const rings = []; for (let k = 0; k < SPR_N; k++) { const r = CYL(g, 0, 0, 0, 1.0, 1.0, 0.26, k % 2 ? 0xff4d6d : 0xe8edf0, 14); rings.push(r); }
    const plate = CYL(g, 0, 0, 0, 1.55, 1.55, 0.3, 0xe63946, 16), frill = CYL(g, 0, 0, 0, 1.9, 1.2, 0.5, 0xffd23f, 16);   // plate and ruffle hide the join with the torso
    const cl = makeClown(); cl.scale.setScalar(1.6); cl.userData.legs.visible = false; g.add(cl);
    const bang = T.label('!', '#ff3b3b', 1.1); bang.position.y = 10; bang.visible = false; g.add(bang);
    const ring = new THREE.Mesh(ringGeo, ringMat); ring.renderOrder = 2; objs.add(ring); objs.add(g); noShadow(g);
    return { g, rings, plate, frill, cl, bang, ring, d: u * LAPLEN, per: 3.4, off: i * 0.9, lat: 0, h: 0 };
  });

  /* ---- waddling duck family: mum and three ducklings march across the road ---- */
  const ducks = (HAZ.baby ? [] : DUCK_U).map((u, i) => { const row = [], g = new THREE.Group(); for (let k = 0; k < 4; k++) { const d = HAZ.baby ? makeBabyDino(k) : makeDuckie(); d.scale.setScalar(k ? 1.05 : 1.6); g.add(d); row.push({ d, k }); } objs.add(g); noShadow(g); return { g, row, d: u * LAPLEN, per: 11 + i, off: i * 3.7, lat: 0, dir: 1 }; });
  /* ---- rolling drum: a big marching-band drum rolls down the road towards you ---- */
  const drums = DRUM_U.map((u, i) => { const g = new THREE.Group(), roll = new THREE.Group(); g.add(roll); let dino = null; if (HAZ.boulder) { dino = makeStego({ col: [0x8fd14f, 0xffa23c, 0x59c9ff][i % 3], plateA: 0xffffff, plateB: [0xff5d73, 0xffd23f, 0xb388ff][i % 3], band: 0xff3b3b }); dino.g.scale.setScalar(1.7); roll.add(dino.g); }
    else {
    const body = CYL(roll, 0, 0, 0, 2.3, 2.3, 7.4, 0xe63946, 18); body.rotation.z = Math.PI / 2;
    for (const sx of [-3.7, 3.7]) { const r = CYL(roll, sx, 0, 0, 2.4, 2.4, 0.5, 0xcfd8dc, 18); r.rotation.z = Math.PI / 2; }
    for (const sx of [-1.8, 0, 1.8]) { const r = CYL(roll, sx, 0, 0, 2.34, 2.34, 0.45, 0xffffff, 18); r.rotation.z = Math.PI / 2; }
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; WB(roll, 0, Math.sin(a) * 2.5, Math.cos(a) * 2.5, 7, 0.3, 0.3, 0xffd23f).rotation.x = -a; }
    }
    const b = blob(); b.scale.set(2.6, 1, 4.5); objs.add(g); objs.add(b); noShadow(g); return { g, roll, dino, blob: b, d0: u * LAPLEN, span: 90, sp: HAZ.boulder ? 12 : 10, lat: 0, d: 0, ph: i * 31 }; });
  /* ---- item boxes: purple "?" gifts with a glow, respawn after 4 s ---- */
  const qMat = new THREE.MeshBasicMaterial({ map: qTex() }), qGeo = new THREE.BoxGeometry(1.7, 1.7, 1.7), glowMat = new THREE.SpriteMaterial({ map: glowTex('#d9b8ff'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const boxes = []; BOX_U.forEach(u => { for (let i = 0; i < 9; i++) { const g = new THREE.Group(), cube = new THREE.Mesh(qGeo, qMat), glow = new THREE.Sprite(glowMat); glow.scale.set(3.6, 3.6, 1); g.add(cube, glow); const b = blob(); b.scale.setScalar(1.1); objs.add(g); objs.add(b); boxes.push({ g, cube, blob: b, d: u * LAPLEN, lat: (i - 4) * 2.9, t: 0 }); } });

  /* ---- effects pools: shock rings and comic words ---- */
  const shockMat = i => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
  const shocks = pool(8, () => new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 28).rotateX(-Math.PI / 2), shockMat())).map(m => ({ m, t: 0, col: 0xffffff }));
  const WORDS = { 'POW!': '#ff4d6d', 'BONK!': '#ff8c2e', 'BOING!': '#4da6ff', 'SLIP!': '#d9a400', 'QUACK!': '#ff9d00', 'BOOM!': '#e63946', 'OUCH!': '#ff4d6d', 'WHOOSH!': '#2fb44a', 'BLOCKED!': '#4da6ff', 'REFLECT!': '#b388ff' };
  const words = []; for (const w in WORDS) for (let k = 0; k < 2; k++) { const s = T.label(w, WORDS[w], 1.5); s.visible = false; objs.add(s); hidden.push(s); words.push({ s, w, t: 0, busy: false }); }
  function say(w, x, y, z) { const e = words.find(q => q.w === w && !q.busy); if (!e) return; e.busy = true; e.t = 0; e.s.visible = true; e.s.position.set(x, y + 3, z); }
  function shock(x, y, z, col, size) { const e = shocks.find(q => q.t <= 0) || shocks[0]; e.t = 0.01; e.m.visible = true; e.m.position.set(x, y + 0.2, z); e.m.material.color.setHex(col); e.size = size || 6; }

  /* ---- item pools ---- */
  const bananaPool = pool(8, () => { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; const peel = WB(g, 0, 0, 0, 1.9, 0.18, 0.7, 0xffe14d, { emissive: 0x5a4400 }); peel.position.set(Math.cos(a) * 0.9, 0.2 + (k % 2) * 0.12, Math.sin(a) * 0.9); peel.rotation.y = -a; peel.rotation.z = 0.25; }
    SPH(g, 0, 0.35, 0, 0.55, 0xffd23f, { emissive: 0x4a3a00 }, 8, 6); WB(g, -0.12, 0.6, -0.12, 0.24, 0.8, 0.24, 0x6b4a1f); noShadow(g); return g; }).map(g => ({ g, s: 0, lat: 0, life: 0, owner: null }));
  const ballPool = pool(3, () => { const g = new THREE.Group(); g.add(beachBall(1.5)); noShadow(g); return g; }).map(g => ({ g, s: 0, lat: 0, v: 0, life: 0, t: 0, owner: null, hit: [] }));
  const glovePool = pool(3, () => { const g = new THREE.Group(), fist = new THREE.Group(); g.add(fist);
    SPH(fist, 0, 0, 0, 1.15, 0xe63946, { emissive: 0x440c10 }, 10, 8); SPH(fist, 0, 0.5, 0.9, 0.5, 0xe63946, {}, 8, 6); WB(fist, -0.9, -0.3, -1.6, 1.8, 1.4, 0.9, 0xffffff); WB(fist, -0.8, 0.3, 0.9, 0.5, 0.3, 0.1, 0xffffff);
    for (let k = 0; k < 4; k++) CYL(g, 0, 0, -2.2 - k * 0.9, 0.8, 0.8, 0.3, k % 2 ? 0xcfd8dc : 0x78909c, 10).rotation.x = Math.PI / 2;
    noShadow(g); return g; }).map(g => ({ g, s: 0, lat: 0, v: 0, life: 0, owner: null, target: null }));
  const sneakers = cars.map(c => { const g = new THREE.Group(); for (const s of [-1, 1]) { WB(g, s * 0.62 - 0.3, 0.4, -2.3, 0.6, 0.5, 1.0, 0xff4d6d); WB(g, s * 0.62 - 0.3, 0.3, -2.3, 0.6, 0.14, 1.1, 0xffffff); WB(g, s * 0.62 - 0.26, 0.85, -2.25, 0.52, 0.3, 0.5, 0xffd23f); } g.visible = false; c.mesh.g.add(g); noShadow(g); return g; });
  const shieldGeo = new THREE.SphereGeometry(2.5, 18, 12);
  cars.forEach((c, i) => { const m = new THREE.Mesh(shieldGeo, new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.3, depthWrite: false })); m.visible = false; m.position.y = 1.2; c.mesh.g.add(m); c.shieldM = m; c.item = null; c.shield = 0; c.stun = 0; c.spinA = 0; c.mega = 0; c.sneak = sneakers[i]; });

  function hit(c, kind, owner) {
    if (c.stun > 0.6) return;
    if (c.shield > 0) { if (kind === 'glove' || kind === 'bonk') { c.shield = 0; say('REFLECT!', c.px || 0, c.py || 0, c.pz || 0); shock(c.px, c.py, c.pz, 0x9fe8ff, 7); if (owner && owner !== c) hit(owner, kind, null); } else { say('BLOCKED!', c.px || 0, c.py || 0, c.pz || 0); } if (!c.ai) Audio.tone(900, 0.12, 'triangle', 0.3, 1300); return; }
    const H = HITS[kind] || HITS.ball; c.stun = H.stun; c.v = Math.min(c.v, 3); c.boostT = 0; c.mega = 0; c.vLat = H.shove ? (Math.random() < 0.5 ? -1 : 1) * H.shove : 0; c.spinRate = H.spin || 11;
    if (H.vy) { c.air = true; c.vy = H.vy; }
    if (c.px) { fx.emit(c.px, c.py + 1.4, c.pz, [0xffffff, 0xffd23f, 0xff4d6d, 0x4da6ff], 16, 6, 5, 0.3, 0.7, 12); shock(c.px, c.py, c.pz, 0xffd23f, 7); say(H.txt, c.px, c.py + 1.6, c.pz); }
    if (!c.ai) Audio.tone(160, 0.35, 'sawtooth', 0.3, 60);
    if (onHit) onHit(c, kind, H.txt);
  }
  function give(c, rank) { if (c.item) return; c.item = pick(WEIGHTS[Math.min(4, rank - 1)]); c.useT = 1 + Math.random() * 2.5; if (!c.ai) Audio.tone(700, 0.18, 'triangle', 0.35, 1100); }
  const free = list => list.find(e => !e.g.visible);
  function use(c) {
    const k = c.item; if (!k) return; c.item = null;
    if (k === 'shoe') { c.boostT = Math.max(c.boostT, 3.2); c.mega = 3.2; c.sneak.visible = true; say('WHOOSH!', c.px || 0, c.py || 0, c.pz || 0); shock(c.px, c.py, c.pz, 0xff8c2e, 8); fx.emit(c.px, c.py + 1, c.pz, [0xff4d6d, 0xffd23f, 0x4da6ff, 0x7fd36b], 26, 7, 3, 0.35, 0.8, 0); if (onHit) onHit(c, 'shoe', 'WHOOSH!'); }
    else if (k === 'banana') { const b = free(bananaPool); if (b) { b.g.visible = true; b.s = c.s - 4.5; b.lat = c.lat; b.life = 20; b.owner = c; } }
    else if (k === 'ball') { const b = free(ballPool); if (b) { b.g.visible = true; b.s = c.s + 4; b.lat = c.lat; b.v = Math.max(c.v, 8) + 9; b.life = 7; b.t = 0; b.owner = c; b.hit.length = 0; } }
    else if (k === 'bubble') { c.shield = 6; shock(c.px, c.py, c.pz, 0x9fe8ff, 7); }
    else if (k === 'glove') { const b = free(glovePool); if (b) { b.g.visible = true; b.s = c.s + 3; b.lat = c.lat; b.v = Math.max(c.v, 8) + 30; b.life = 1.7; b.owner = c; b.target = null; } c.boostT = Math.max(c.boostT, 0.7); }
    if (!c.ai) Audio.tone(k === 'shoe' ? 330 : 520, 0.25, 'square', 0.3, k === 'shoe' ? 800 : 260);
  }
  const ahead = (c, min, max, lane) => cars.some(o => o !== c && o.s > c.s + min && o.s - c.s < max && Math.abs(o.lat - c.lat) < lane);

  function update(dt, t, rankOf, racing) {
    for (const b of balls) { const ph = t * b.sp + b.ph; b.lat = Math.sin(ph) * (latMax + 0.3); b.vx = Math.cos(ph) * b.sp * (latMax + 0.3); b.h = Math.abs(Math.sin(t * 3.4 + b.ph)) * 0.9; const a = at(b.d - startDist, b.lat); b.g.position.set(a.x, a.y + 1.45 + b.h, a.z);
      b.g.rotation.y = Math.atan2(-a.p.tx, -a.p.tz); b.roll.rotation.z -= b.vx / 1.4 * dt; const sq = 1 - 0.12 * (1 - b.h / 0.9); b.roll.scale.set(1 + (1 - sq), sq, 1 + (1 - sq)); b.blob.position.set(a.x, a.y + 0.06, a.z); b.blob.scale.setScalar(1.7 - b.h * 0.4); }
    for (const q of pops) { const L = latMax * 0.6, ph = ((t + q.off) % q.per) / q.per, n = Math.floor((t + q.off) / q.per), side0 = n % 2 ? 1 : -1, from = side0 * L, to = -side0 * L; let sq = 1, wave = 0;
      if (ph < 0.45) { q.lat = from; q.h = 0; if (ph < 0.2) { sq = 1; wave = 0.4 * Math.sin(t * 5); } else { const k = (ph - 0.2) / 0.25; sq = 1 - 0.42 * Math.sin(k * Math.PI * 0.5) - 0.04 * Math.sin(t * 40); wave = 0.9 * Math.sin(t * 22); } }
      else if (ph < 0.8) { const k = (ph - 0.45) / 0.35; q.lat = from + (to - from) * k; q.h = Math.sin(k * Math.PI) * 9; sq = 1.4; wave = 2.2 + Math.sin(t * 18) * 0.5; }
      else { q.lat = to; q.h = 0; const k = (ph - 0.8) / 0.2; sq = 1 - 0.34 * (1 - k) * Math.abs(Math.cos(k * 9)); wave = 0.5 * Math.sin(t * 9); }
      const a = at(q.d - startDist, q.lat); q.g.position.set(a.x, a.y + q.h, a.z); q.g.rotation.y = Math.atan2(-a.p.tx, -a.p.tz); const sy = SPR_STEP * sq; q.rings.forEach((r, k) => { r.position.y = SPR_Y0 + k * sy; r.rotation.y = k * 0.5; }); const top = SPR_Y0 + SPR_N * sy; q.plate.position.y = top; q.frill.position.y = top + 0.3; q.cl.position.y = top + 0.75 - TORSO_Y;
      const arms = q.cl.userData.arms; if (arms) { arms[0].rotation.z = -0.9 - wave; arms[1].rotation.z = 0.9 + wave; } if (q.cl.userData.head) q.cl.userData.head.rotation.z = 0.12 * Math.sin(t * 6 + q.off);
      q.bang.visible = ph > 0.12 && ph < 0.45 && Math.floor(t * 8) % 2 === 0;
      const ta = at(q.d - startDist, to), mk = ph < 0.8 ? 1 : 0; q.ring.visible = mk === 1 || ph < 0.9; q.ring.position.set(ta.x, ta.y + 0.1, ta.z); q.ring.scale.setScalar(ph > 0.45 && ph < 0.8 ? 0.6 + (ph - 0.45) / 0.35 * 0.5 : 1);
      q.ring.rotation.y = Math.atan2(ta.p.tx, ta.p.tz); }
    for (const q of ducks) { const ph = ((t + q.off) % q.per) / q.per, n = Math.floor((t + q.off) / q.per), L = latMax * 0.9, from = n % 2 ? L : -L, to = -from; q.dir = Math.sign(to - from); q.lat = from + (to - from) * Math.min(1, ph / 0.8); const walking = ph < 0.8; const base = at(q.d - startDist, 0);
      q.g.position.set(base.x, base.y, base.z); q.g.rotation.y = 0; q.g.visible = true;   // children are placed in world offsets from the group
      q.row.forEach((r, k) => { const lat = q.lat - q.dir * (k ? 2.6 + k * 1.8 : 0), a = at(q.d - startDist, lat); r.d.position.set(a.x - base.x, a.y - base.y + (walking ? Math.abs(Math.sin(t * 9 + k)) * 0.35 : 0), a.z - base.z); r.d.rotation.y = Math.atan2(q.dir * a.p.lx, q.dir * a.p.lz); r.d.rotation.z = walking ? Math.sin(t * 9 + k) * 0.18 : 0; r.lat = lat; }); q.walk = walking; }
    for (const q of drums) { const tt = (t * q.sp + q.ph) % q.span, n = Math.floor((t * q.sp + q.ph) / q.span); q.d = q.d0 + q.span - tt; q.lat = Math.sin(n * 2.3 + q.ph) * latMax * 0.65; const a = at(q.d - startDist, q.lat); if (q.dino) { q.lat += 0; q.g.position.set(a.x, a.y, a.z); q.g.rotation.y = Math.atan2(-a.p.tx, -a.p.tz); q.dino.update(t + q.ph, 9.5, null); } else { q.g.position.set(a.x, a.y + 2.3, a.z); q.g.rotation.y = Math.atan2(a.p.lx, a.p.lz); q.roll.rotation.x += q.sp / 2.3 * dt * -1; } q.blob.position.set(a.x, a.y + 0.06, a.z); q.blob.rotation.y = q.g.rotation.y; q.hr = q.dino ? 2.3 : 4.6; }
    for (const b of boxes) { if (b.t > 0) { b.t -= dt; b.g.visible = b.t <= 0; b.blob.visible = b.g.visible; } const a = at(b.d - startDist, b.lat); const bob = Math.sin(t * 3 + b.lat) * 0.2; b.g.position.set(a.x, a.y + 1.6 + bob, a.z); b.cube.rotation.y = t * 1.8; b.cube.rotation.x = Math.sin(t * 1.3 + b.lat) * 0.25; b.blob.position.set(a.x, a.y + 0.06, a.z); b.blob.scale.setScalar(1.1 - bob * 0.3); }
    for (const c of cars) {
      c.shield = Math.max(0, c.shield - dt); c.shieldM.visible = c.shield > 0 && (c.shield > 1.2 || Math.floor(t * 8) % 2 === 0); if (c.shield > 0) c.shieldM.scale.setScalar(1 + Math.sin(t * 6) * 0.04);
      if (c.mega > 0) { c.mega -= dt; if (c.px) fx.emit(c.px, c.py + 0.8, c.pz, [0xff4d6d, 0xffd23f, 0x4da6ff, 0x7fd36b], 1, 1.5, 0.5, 0.35, 0.7, 0); if (c.mega <= 0) c.sneak.visible = false; }
      if (!racing) continue;
      if (c.ai && c.item) { c.useT -= dt; if (c.useT <= 0) { let ok = true; if (c.item === 'ball') ok = ahead(c, 0, 45, 6); else if (c.item === 'glove') ok = ahead(c, 0, 50, 5); else if (c.item === 'banana') ok = cars.some(o => o !== c && o.s < c.s && c.s - o.s < 30); else if (c.item === 'shoe') ok = c.boostT <= 0; if (ok) use(c); else c.useT = 0.5; } }
      if (c.stun <= 0) {
        for (const b of balls) if (Math.abs(wrap(startDist + c.s - b.d)) < 1.9 && Math.abs(c.lat - b.lat) < 2.1 && c.yOff < 1.5 + b.h) hit(c, 'ball');
        for (const q of ducks) if (q.walk && Math.abs(wrap(startDist + c.s - q.d)) < 1.6 && q.row.some(r => Math.abs(c.lat - r.lat) < 1.5) && c.yOff < 1.1) hit(c, 'duck');
        for (const q of drums) if (Math.abs(wrap(startDist + c.s - q.d)) < 2.8 && Math.abs(c.lat - q.lat) < (q.hr || 4.6) && c.yOff < 2.7) hit(c, 'drum');
        for (const q of pops) if (Math.abs(wrap(startDist + c.s - q.d)) < 2.0 && Math.abs(c.lat - q.lat) < 2.4 && c.yOff < 1.3 && q.h < 3.2) hit(c, 'clown');
        for (const p of bananaPool) if (p.g.visible && Math.abs(wrap(c.s - p.s)) < 2.1 && Math.abs(c.lat - p.lat) < 2.1 && c.yOff < 0.8) { hit(c, 'banana', p.owner); p.life = 0.001; }
      }
      for (const b of boxes) if (b.t <= 0 && Math.abs(wrap(startDist + c.s - b.d)) < 1.9 && Math.abs(c.lat - b.lat) < 1.9) { b.t = 4; b.g.visible = false; b.blob.visible = false; give(c, rankOf(c)); if (c.px) { fx.emit(c.px, c.py + 1.5, c.pz, [0xb388ff, 0xffd23f, 0xffffff], 14, 5, 4, 0.28, 0.6, 6); shock(c.px, c.py, c.pz, 0xb388ff, 5); } }
      if (c.shield > 0) for (const o of cars) if (o !== c && Math.abs(o.s - c.s) < 3.2 && Math.abs(o.lat - c.lat) < 3.0) o.lat = clamp(o.lat + Math.sign(o.lat - c.lat || 1) * 9 * dt, -latMax, latMax);   // bubble bumps neighbours away
    }
    /* banana peels */
    for (const p of bananaPool) { if (!p.g.visible) continue; p.life -= dt; const a = at(p.s, p.lat); p.g.position.set(a.x, a.y + 0.05, a.z); p.g.rotation.y = Math.atan2(a.p.tx, a.p.tz) + t * 0.0; p.g.scale.setScalar(1 + 0.05 * Math.sin(t * 6)); if (p.life <= 0) p.g.visible = false; }
    /* bouncy balls: hop down the road, bonk every car they touch once */
    for (const b of ballPool) { if (!b.g.visible) continue; b.life -= dt; b.t += dt; b.s += b.v * dt; let tg = null; for (const o of cars) if (o !== b.owner && o.s > b.s && o.s - b.s < 40 && (!tg || o.s < tg.s)) tg = o; if (tg) b.lat += clamp(tg.lat - b.lat, -1, 1) * 3 * dt;
      b.lat = clamp(b.lat, -latMax, latMax); const h = Math.abs(Math.sin(b.t * 4.6)) * 3.2, a = at(b.s, b.lat); b.g.position.set(a.x, a.y + 1.5 + h, a.z); b.g.rotation.x += dt * 9; b.g.rotation.z += dt * 4; if (h < 0.15 && Math.random() < 0.5) fx.emit(a.x, a.y + 0.2, a.z, [0xffffff, 0xfff1b8], 2, 2, 1.5, 0.2, 0.35, 8);
      for (const o of cars) if (o !== b.owner && !b.hit.includes(o) && Math.abs(o.s - b.s) < 2.3 && Math.abs(o.lat - b.lat) < 2.3 && h < 2.6) { b.hit.push(o); hit(o, 'bonk', b.owner); }
      if (b.life <= 0) { b.g.visible = false; fx.emit(a.x, a.y + 1.5, a.z, [0xff4d6d, 0xffffff, 0x4da6ff], 12, 5, 3, 0.3, 0.5, 8); } }
    /* spring gloves: fast and homing; the coil trails behind */
    for (const b of glovePool) { if (!b.g.visible) continue; b.life -= dt; b.s += b.v * dt; if (!b.target || b.target.s < b.s - 3) { b.target = null; for (const o of cars) if (o !== b.owner && o.s > b.s - 2 && o.s - b.s < 70 && (!b.target || o.s < b.target.s)) b.target = o; }
      if (b.target) b.lat += clamp(b.target.lat - b.lat, -1.2, 1.2) * 12 * dt; b.lat = clamp(b.lat, -latMax, latMax); const a = at(b.s, b.lat); b.g.position.set(a.x, a.y + 1.3, a.z); b.g.rotation.y = Math.atan2(a.p.tx, a.p.tz);
      let done = b.life <= 0; if (b.target && Math.abs(b.target.s - b.s) < 2.6 && Math.abs(b.target.lat - b.lat) < 2.4) { hit(b.target, 'glove', b.owner); done = true; if (b.owner) b.owner.boostT = Math.max(b.owner.boostT, 1.0); }
      if (done) { b.g.visible = false; } }
    for (const e of shocks) if (e.t > 0) { e.t += dt; const k = e.t / 0.55; if (k >= 1) { e.t = 0; e.m.visible = false; } else { e.m.scale.setScalar(0.5 + k * e.size); e.m.material.opacity = 0.8 * (1 - k); } }
    for (const e of words) if (e.busy) { e.t += dt; e.s.position.y += dt * 3.2; const k = e.t / 1.0; if (k >= 1) { e.busy = false; e.s.visible = false; } else { e.s.material.opacity = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1; e.s.scale.set(1.5 * 3.6 * (0.7 + Math.min(1, e.t * 6) * 0.3), 1.5 * (0.7 + Math.min(1, e.t * 6) * 0.3), 1); } }
  }
  // show every pooled thing once so the renderer builds all of its shaders before the race starts
  function warm(renderer, scene, camera) { hidden.forEach(o => o.visible = true); cars.forEach(c => { c.sneak.visible = true; c.shieldM.visible = true; }); try { renderer.compile(scene, camera); } catch (e) { } hidden.forEach(o => o.visible = false); cars.forEach(c => { c.sneak.visible = false; c.shieldM.visible = false; }); }
  return { hit, balls, pops, ducks, drums, update, use, give, warm, dispose() { root.remove(objs); } };
}
