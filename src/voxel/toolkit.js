/* Voxel toolkit (ES module). Uses global THREE (vendor/three.min.js). Ported from the concept sheets. */
const THREE = window.THREE;
const V = 0.12;
let SH = true;
const _m = {};
function M(c, o) { const k = c + (o ? JSON.stringify(o) : ''); return _m[k] || (_m[k] = new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}))); }
const BOX = new THREE.BoxGeometry(1, 1, 1);
function mk(g, geo, mat, x, y, z) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = SH; m.receiveShadow = SH; g.add(m); return m; }
function B(g, x, y, z, w, h, d, c, o) { const m = mk(g, BOX, M(c, o), (x + w / 2) * V, (y + h / 2) * V, (z + d / 2) * V); m.scale.set(w * V, h * V, d * V); return m; }
function WB(g, x, y, z, w, h, d, c, o) { const m = mk(g, BOX, M(c, o), x, y + h / 2, z); m.scale.set(w, h, d); return m; }
function CYL(g, x, y, z, rt, rb, h, c, seg, o) { return mk(g, new THREE.CylinderGeometry(rt, rb, h, seg || 12), M(c, o), x, y + h / 2, z); }
function SPH(g, x, y, z, r, c, o, ws, hs) { return mk(g, new THREE.SphereGeometry(r, ws || 12, hs || 10), M(c, o), x, y, z); }
function angDiff(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }
function turnTo(a, b, s) { const d = angDiff(a, b); return a + Math.max(-s, Math.min(s, d)); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lights(scene, o) {
  o = o || {};
  scene.add(new THREE.HemisphereLight(o.sky || 0xdfefff, o.ground || 0x9a7a60, o.hemi || 0.75));
  scene.add(new THREE.AmbientLight(0xffffff, o.amb || 0.28));
  const d = new THREE.DirectionalLight(o.sun || 0xfff1d6, o.sunI || 0.85);
  d.position.set.apply(d.position, o.pos || [-12, 24, 10]);
  d.castShadow = true;
  const s = d.shadow; s.mapSize.set(o.map || 1024, o.map || 1024);
  const e = o.ext || 26; s.camera.left = -e; s.camera.right = e; s.camera.top = e; s.camera.bottom = -e; s.camera.near = 1; s.camera.far = 90; s.bias = -0.0008; s.normalBias = 0.03;
  scene.add(d); scene.add(d.target); return d;
}
const SKIN = 0xf3c9a3, HAIR = 0x9b4a32, HAIR2 = 0xb55d3d, TEE = 0x7fd36b, TEE2 = 0xc9ef9c, SHORT = 0x3a4a8c, SHOE = 0x8a4a2c, DK = 0x2b1b17;
function buildFace(f, e) {
  while (f.children.length) f.remove(f.children[0]);
  const eyes = () => {
    B(f, -4.9, 2.4, 5, 3, 3.8, 0.4, DK); B(f, 1.9, 2.4, 5, 3, 3.8, 0.4, DK);
    B(f, -3.9, 4.8, 5.35, 1.1, 1.1, 0.2, 0xffffff); B(f, 2.9, 4.8, 5.35, 1.1, 1.1, 0.2, 0xffffff);
    B(f, -3.0, 2.8, 5.35, 0.6, 0.6, 0.2, 0xffffff); B(f, 3.8, 2.8, 5.35, 0.6, 0.6, 0.2, 0xffffff);
  };
  if (e === 'happy') {
    for (const cx of [-3.4, 3.4]) { B(f, cx - 1.5, 3.0, 5, 1, 1, 0.4, DK); B(f, cx - 0.5, 4.0, 5, 1, 1, 0.4, DK); B(f, cx + 0.5, 3.0, 5, 1, 1, 0.4, DK); }
    B(f, -2.5, 0.3, 5, 5, 2.2, 0.3, 0x7a1f1f); B(f, -2.2, 1.9, 5.1, 4.4, 0.6, 0.2, 0xffffff); B(f, -1, 0.3, 5.1, 2, 0.8, 0.2, 0xe8626a);
    B(f, -5, 6.9, 5, 3.4, 0.8, 0.3, HAIR); B(f, 1.6, 7.0, 5, 3.4, 0.8, 0.3, HAIR);
  } else if (e === 'sad') {
    eyes();
    B(f, -4.2, 0.4, 5.2, 1, 2.2, 0.3, 0x6ec6ff); B(f, -4.2, -0.8, 5.2, 0.8, 1.2, 0.3, 0x6ec6ff);
    B(f, -5, 6.4, 5, 1.6, 0.8, 0.3, HAIR); B(f, -3.4, 7.2, 5, 1.8, 0.8, 0.3, HAIR); B(f, 3.2, 7.2, 5, 1.8, 0.8, 0.3, HAIR); B(f, 4.8, 6.4, 5, 1.6, 0.8, 0.3, HAIR);
    B(f, -1.4, 0.7, 5, 2.8, 0.6, 0.3, 0xd9534f); B(f, -2.0, 0.2, 5, 0.8, 0.6, 0.3, 0xd9534f); B(f, 1.2, 0.2, 5, 0.8, 0.6, 0.3, 0xd9534f);
  } else if (e === 'shout') {
    B(f, -4.9, 3.6, 5, 3, 1, 0.4, DK); B(f, 1.9, 3.6, 5, 3, 1, 0.4, DK);
    B(f, -5, 5.6, 5, 1.8, 0.8, 0.3, HAIR); B(f, -3.2, 5.0, 5, 1.8, 0.8, 0.3, HAIR); B(f, 1.4, 5.0, 5, 1.8, 0.8, 0.3, HAIR); B(f, 3.2, 5.6, 5, 1.8, 0.8, 0.3, HAIR);
    B(f, -2.4, -0.4, 5, 4.8, 3, 0.3, 0x5a1414); B(f, -1.4, -0.2, 5.1, 2.8, 1, 0.2, 0xe8626a); B(f, -2.2, 2.1, 5.1, 4.4, 0.6, 0.2, 0xffffff);
  } else {
    eyes();
    B(f, -5, 6.6, 5, 3.4, 0.8, 0.3, HAIR); B(f, 1.6, 6.6, 5, 3.4, 0.8, 0.3, HAIR);
    B(f, -1, 0.9, 5, 2, 0.6, 0.3, 0xd9534f);
  }
  B(f, -5.7, 0.8, 5, 2, 1.2, 0.25, 0xf29c8c); B(f, 3.7, 0.8, 5, 2, 1.2, 0.25, 0xf29c8c);
}
function makeKid() {
  const root = new THREE.Group(), upper = new THREE.Group(); upper.position.y = 5 * V; root.add(upper);
  const k = { root, upper, legs: [] };
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 2 * V, 5 * V, 0);
    B(p, -1, -3, -1.5, 2, 3, 3, SKIN); B(p, -1.5, -5, -2, 3, 2, 4.5, SHOE); root.add(p); k.legs.push(p);
  }
  B(upper, -4, 0, -2.5, 8, 3, 5, SHORT); B(upper, -4, 3, -2.5, 8, 6, 5, TEE);
  B(upper, -2.5, 4, 2.5, 5, 4, 0.3, TEE2); B(upper, 0.5, 5.5, 2.8, 1, 2, 0.2, 0xffffff);
  B(upper, -1.5, 9, -1.5, 3, 1, 3, SKIN);
  const head = new THREE.Group(); head.position.y = 9.5 * V; upper.add(head); k.head = head;
  B(head, -6, 0, -5, 12, 10, 10, SKIN);
  B(head, -6.8, 3, -1, 1, 3, 2, SKIN); B(head, 5.8, 3, -1, 1, 3, 2, SKIN);
  B(head, -6.5, 8, -5.5, 13, 3.5, 11, HAIR); B(head, -6.5, 3, -5.5, 1.2, 6, 11, HAIR); B(head, 5.3, 3, -5.5, 1.2, 6, 11, HAIR); B(head, -6.5, 2, -5.5, 13, 7, 2, HAIR);
  B(head, -6.5, 7.4, 4.6, 5, 2.6, 1.2, HAIR2); B(head, -1.5, 7.8, 4.6, 4, 2.2, 1.2, HAIR); B(head, 2.5, 7.2, 4.6, 4, 2.8, 1.2, HAIR2);
  B(head, -3, 11.5, -2, 3, 1.5, 3, HAIR2); B(head, 1, 11.5, 0, 3, 2, 3, HAIR); B(head, -5, 11, 1, 2.5, 1.5, 3, HAIR); B(head, 0, 13, -1, 1.5, 1.5, 1.5, HAIR2);
  const face = new THREE.Group(); head.add(face); k.face = face; buildFace(face, 'idle');
  k.arms = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 5.25 * V, 8.5 * V, 0); const inner = new THREE.Group(); inner.rotation.x = -Math.PI / 2; piv.add(inner);
    B(inner, -1.4, -2.6, -1.4, 2.8, 2.6, 2.8, TEE); B(inner, -1, -8.4, -1, 2, 5.8, 2, SKIN); B(inner, -1.4, -10, -1.4, 2.8, 2.6, 2.8, SKIN);
    piv.rotation.x = Math.PI / 2; upper.add(piv); k.arms.push(piv);
  }
  k.armL = k.arms[0]; k.armR = k.arms[1]; k.armLen = 10 * V;
  return k;
}

/* ---------- Cars ---------- */
const CARS = {
  monkey: { n: 'Cymbal Kart', c: 0x9a6a3a, a: 0xffd23f, l: 0xffd23f },
  clown: { n: 'Boing Buggy', c: 0xff5d73, a: 0xffffff, l: 0x4da6ff },
  soldier: { n: 'Tin Tank', c: 0x2a5db0, a: 0xffd23f, l: 0xe63946 },
  duck: { n: 'Quacker', c: 0xffd23f, a: 0xff8c2e, l: 0xff8c2e },
  trex: { n: 'Rexy Roller', c: 0x58c26b, a: 0xe9f7c8, l: 0x3c9a4e },
  tric: { n: 'Tri Trike', c: 0x4da6ff, a: 0xfff1b0, l: 0x2f78c8 },
  stego: { n: 'Stompy', c: 0xff9a3c, a: 0xffd23f, l: 0xd9741a },
  ptero: { n: 'Wingo', c: 0xb388ff, a: 0xffd23f, l: 0x8a5fd6 },
  bot: { n: 'Royal Circuit', c: 0x5b3fd6, a: 0xffd23f, l: 0x3ff0ff },
  spk: { n: 'Bass Buggy', c: 0x26283a, a: 0x3ff0ff, l: 0xff4fd8 },
  tvh: { n: 'Telly Roller', c: 0xff4fd8, a: 0xffffff, l: 0x7fffb0 },
  volt: { n: 'Bolt Kart', c: 0x2f6fe0, a: 0xffe14a, l: 0xffe14a },
  rmt: { n: 'Channel Cruiser', c: 0x3a3d52, a: 0xff5d73, l: 0xffd23f },
  pil: { n: 'Puff Buggy', c: 0xff8fb8, a: 0xfff1b0, l: 0xffffff },
  tas: { n: 'Yarn Roller', c: 0xa98cff, a: 0xffd23f, l: 0xf4e6ff },
  pop: { n: 'Pop Kart', c: 0xffd23f, a: 0xff5d73, l: 0xffffff },
  brc: { n: 'Floret Flyer', c: 0x3f8f3a, a: 0xbfefff, l: 0x8fcf6a },
  crt: { n: 'Carrot Rocket', c: 0xff8a2a, a: 0x4aa040, l: 0xffd23f },
  tom: { n: 'Tomato Tumbler', c: 0xff3a3a, a: 0x3f8f3a, l: 0xffffff },
  stb: { n: 'Berry Buggy', c: 0xe8304a, a: 0x4aa040, l: 0xffe680 },
  pea: { n: 'Pod Racer', c: 0x7fcf5a, a: 0xa8e868, l: 0xffffff },
  zoomy: { n: 'Zoomy', c: 0xe63946, a: 0xffffff, l: 0x555566, pw: 'Turbo Dash', btn: 'TURBO', tag: 'Rockets ahead in a flaming dash that leaps small gaps' },
  hoppy: { n: 'Hoppy', c: 0x58c26b, a: 0xffd23f, l: 0xffd23f, pw: 'Spring Jump', btn: 'JUMP', tag: 'Spring-loaded wheel-legs bounce high over anything' },
  bubbles: { n: 'Bubbles', c: 0x4da6ff, a: 0xbff3ff, l: 0xbff3ff, pw: 'Bubble Float', btn: 'FLOAT', tag: 'Wraps up in a bubble and drifts across the sky' },
  starry: { n: 'Starry', c: 0x9b5de5, a: 0xffd23f, l: 0xffd23f, pw: 'Star Glide', btn: 'GLIDE', tag: 'Unfolds star wings and glides on sparkly wind' }
};
function makeCar(type, driver) {
  const T = CARS[type], g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  const c = { g, b, type, wheels: [], flames: [], kid: null, bubble: null, wings: [] };
  B(b, -5, 4, -8, 10, 4, 16, T.c);
  B(b, -5.5, 3.4, 7, 11, 1, 2.2, T.a); B(b, -5.5, 3.4, -9.2, 11, 1, 2.2, T.a);
  B(b, -4.5, 5, -8.4, 2, 1.4, 0.5, 0xff5555); B(b, 2.5, 5, -8.4, 2, 1.4, 0.5, 0xff5555);
  for (const x of [-4.1, 0.9]) {
    B(b, x, 5, 8, 3.2, 3, 0.5, 0xffffff); B(b, x + 0.7, 5.2, 8.5, 1.8, 2.2, 0.3, 0x222233); B(b, x + 1.9, 6.6, 8.8, 0.7, 0.7, 0.2, 0xffffff);
  }
  B(b, -1, 4.4, 8, 2, 0.6, 0.5, 0x333344);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 5.9, z = sz * 5;
    B(b, sx > 0 ? 4.2 : -5.4, 2.4, z - 0.6, 1.2, 1.8, 1.2, T.l);
    const w = new THREE.Group(); w.position.set(x * V, 2 * V, z * V);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(2.1 * V, 2.1 * V, 2.2 * V, 12), M(0x2b2b35)); tire.rotation.z = Math.PI / 2; tire.castShadow = SH; w.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.1 * V, 1.1 * V, 2.5 * V, 8), M(T.a)); hub.rotation.z = Math.PI / 2; w.add(hub);
    const sp1 = new THREE.Mesh(BOX, M(T.a)); sp1.scale.set(2.6 * V, 0.6 * V, 3.4 * V); w.add(sp1);
    const sp2 = new THREE.Mesh(BOX, M(T.a)); sp2.scale.set(2.6 * V, 3.4 * V, 0.6 * V); w.add(sp2);
    b.add(w); c.wheels.push(w);
  }
  if (driver) {
    B(b, -3.5, 8, -5.5, 7, 0.8, 5, 0x3a3a4a); B(b, -3.5, 8, -6.5, 7, 3.5, 1, 0x3a3a4a);
    B(b, -5, 8, -8, 1, 2, 10, T.c); B(b, 4, 8, -8, 1, 2, 10, T.c); B(b, -5, 8, -8, 10, 2.5, 1.5, T.c);
    B(b, -4, 8, 2.2, 8, 3.4, 0.5, 0xcfefff, { transparent: true, opacity: 0.45 });
    B(b, -4.8, 8, 2, 0.9, 3.6, 0.9, T.a); B(b, 3.9, 8, 2, 0.9, 3.6, 0.9, T.a);
    const sw = new THREE.Group(); sw.position.set(0, 9.4 * V, 1.2 * V); sw.rotation.x = -0.5; b.add(sw);
    B(sw, -2.2, -0.3, -0.3, 4.4, 0.6, 0.6, 0x333344); B(sw, -2.2, -2.2, -0.3, 4.4, 0.6, 0.6, 0x333344); B(sw, -2.2, -2.2, -0.3, 0.6, 2.4, 0.6, 0x333344); B(sw, 1.6, -2.2, -0.3, 0.6, 2.4, 0.6, 0x333344);
  } else {
    B(b, -4.8, 11.2, -7, 9.6, 1, 10, T.c);
    for (const px of [-4.8, 3.9]) for (const pz of [-7, 2.1]) B(b, px, 8, pz, 0.9, 3.2, 0.9, T.a);
    B(b, -4.2, 8, -6.5, 8.4, 3.2, 8.6, 0xcfefff, { transparent: true, opacity: 0.5 });
  }
  if (type === 'zoomy') {
    B(b, -0.8, 8, 2.5, 1.6, 0.3, 5.5, T.a);
    B(b, -5.5, 10.6, -9.5, 11, 1, 3, T.a); B(b, -4, 8.5, -9, 1, 2.2, 1, T.c); B(b, 3, 8.5, -9, 1, 2.2, 1, T.c);
    for (const x of [-3.5, 2]) {
      B(b, x, 4.5, -9.8, 1.5, 1.5, 1.5, 0x777788);
      const f1 = B(b, x + 0.2, 4.6, -13, 1.1, 1.1, 3.2, 0xff8c2e), f2 = B(b, x + 0.35, 4.75, -12.2, 0.8, 0.8, 2.4, 0xffe066);
      f1.visible = f2.visible = false; c.flames.push(f1, f2);
    }
  } else if (type === 'hoppy') {
    B(b, -4.8, 9.5, -7.5, 0.8, 3.2, 0.8, T.a); B(b, 4, 9.5, -7.5, 0.8, 3.2, 0.8, T.a); B(b, -4.8, 12.5, -7.5, 9.6, 0.8, 0.8, T.a);
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(2.2 * V, 2.2 * V, 1.4 * V, 12), M(0x2b2b35)); sp.rotation.x = Math.PI / 2; sp.position.set(0, 6.5 * V, -9.8 * V); b.add(sp);
    B(b, 4.2, 8, 0, 0.5, 5, 0.5, 0x444455); SPH(b, 4.45 * V, 13.4 * V, 0.2 * V, 0.9 * V, 0xff6b6b);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(b, sx * 5.9 - 0.9, 2.2, sz * 5 - 0.9, 1.8, 0.5, 1.8, 0xb88a00);
  } else if (type === 'bubbles') {
    B(b, 4.5, 8, -6, 0.8, 6, 0.8, T.a); B(b, 3, 13.4, -6, 2.3, 0.8, 0.8, T.a);
    B(b, 5.2, 5, -2, 1, 2.5, 5, T.a); B(b, -6.2, 5, -2, 1, 2.5, 5, T.a);
    for (const p of [[-3, 9, 4], [2, 8.5, 5], [-1, 11, 3]]) SPH(b, p[0] * V, p[1] * V + 0.1, p[2] * V, 1.1 * V, 0xe6fbff, { transparent: true, opacity: 0.55 });
    const bub = new THREE.Mesh(new THREE.SphereGeometry(14 * V, 20, 14), new THREE.MeshLambertMaterial({ color: 0xbff3ff, transparent: true, opacity: 0.28, emissive: 0x335566 }));
    bub.position.set(0, 7 * V, 0); bub.visible = false; g.add(bub); c.bubble = bub;
  } else if (type === 'starry') {
    for (const s of [-1, 1]) {
      const wg = new THREE.Group(); wg.position.set(s * 5 * V, 8.2 * V, -4 * V); wg.userData.s = s;
      const x0 = s > 0 ? 0 : -6;
      B(wg, x0, 0, -2.5, 6, 0.8, 6, T.a); B(wg, s > 0 ? 2 : -9, 0, -1.5, 7, 0.8, 4, 0xffe99a); B(wg, s > 0 ? 6 : -10, 0, -0.5, 4, 0.8, 2, T.a);
      wg.rotation.z = s * 1.3; b.add(wg); c.wings.push(wg);
    }
    B(b, -0.6, 8, 4.5, 1.2, 3, 0.6, T.a); B(b, -1.5, 9, 4.5, 3, 1.2, 0.6, T.a);
    B(b, 0, 8, -7.5, 0.5, 5, 0.5, 0x444455); B(b, -1, 13, -7.8, 2.4, 1.4, 0.6, T.a); B(b, -0.5, 12.6, -7.8, 1.4, 2.4, 0.6, T.a);
  }
  if (driver) {
    const k = makeKid(), s = 0.8; k.root.scale.setScalar(s); k.root.position.set(0, (7.2 - 5 * s) * V, -2.6 * V);
    k.legs.forEach(l => l.visible = false);
    k.armL.rotation.x = k.armR.rotation.x = Math.PI / 2 - 0.85; k.armL.rotation.z = -0.08; k.armR.rotation.z = 0.08;
    buildFace(k.face, 'happy'); b.add(k.root); c.kid = k;
  }
  return c;
}
function spinWheels(c, ang) { for (const w of c.wheels) w.rotation.x += ang; }
function setWings(c, open, dt) { for (const wg of c.wings) { const tgt = wg.userData.s * (open ? 0.12 : 1.3); wg.rotation.z += (tgt - wg.rotation.z) * Math.min(1, dt * 10); } }

/* ---------- misc props ---------- */
function makeStar() {
  const g = new THREE.Group(), c = 0xffd23f, o = { emissive: 0x8a6400 }; const p = SH; SH = false;
  B(g, -1, -1, -0.5, 2, 2, 1, c, o); B(g, -2.6, -0.6, -0.5, 1.6, 1.2, 1, c, o); B(g, 1, -0.6, -0.5, 1.6, 1.2, 1, c, o); B(g, -0.6, 1, -0.5, 1.2, 1.6, 1, c, o); B(g, -0.6, -2.6, -0.5, 1.2, 1.6, 1, c, o);
  SH = p; g.scale.setScalar(1.35); return g;
}
function Particles(scene, count) {
  const list = [];
  for (let i = 0; i < (count || 140); i++) { const m = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0xffffff })); m.visible = false; scene.add(m); list.push({ m, life: 0, max: 1, vx: 0, vy: 0, vz: 0, s: 0.1, g: 6 }); }
  let idx = 0;
  return {
    emit(x, y, z, col, n, sp, up, size, life, g) {
      for (let i = 0; i < n; i++) {
        const p = list[idx++ % list.length]; p.m.visible = true; p.m.position.set(x, y, z);
        p.m.material.color.setHex(Array.isArray(col) ? col[(Math.random() * col.length) | 0] : col);
        const a = Math.random() * 6.283, s = Math.random() * sp; p.vx = Math.cos(a) * s; p.vz = Math.sin(a) * s; p.vy = up * (0.3 + Math.random());
        p.s = size * (0.6 + Math.random() * 0.8); p.life = p.max = life * (0.6 + Math.random() * 0.6); p.g = g === undefined ? 6 : g; p.m.scale.setScalar(p.s);
      }
    },
    update(dt) {
      for (const p of list) {
        if (p.life <= 0) { p.m.visible = false; continue; }
        p.life -= dt; p.vy -= p.g * dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
        p.m.scale.setScalar(p.s * Math.max(0, p.life / p.max)); p.m.rotation.y += dt * 3;
      }
    }
  };
}

/* ===================== PLAYROOM (start stage) ===================== */
function plankTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const cols = ['#e3ae72', '#d9a266', '#e8b97e', '#d49c5e'];
  for (let r = 0; r < 8; r++) { const off = (r % 2) * 64; for (let i = -1; i < 3; i++) { x.fillStyle = cols[(r * 3 + i + 9) % 4]; x.fillRect(off + i * 128, r * 32, 128, 32); } }
  x.strokeStyle = 'rgba(100,58,25,.45)'; x.lineWidth = 2;
  for (let r = 0; r <= 8; r++) { x.beginPath(); x.moveTo(0, r * 32); x.lineTo(256, r * 32); x.stroke(); }
  for (let r = 0; r < 8; r++) { const off = (r % 2) * 64; for (let i = -1; i < 3; i++) { x.beginPath(); x.moveTo(off + i * 128, r * 32); x.lineTo(off + i * 128, r * 32 + 32); x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.anisotropy = 4; return t;
}
function label(txt, col, sc, fg) {
  const c = document.createElement('canvas'); c.width = 360; c.height = 100; const x = c.getContext('2d');
  let fs = 46; x.font = '700 ' + fs + 'px Fredoka, system-ui, sans-serif'; while (x.measureText(txt).width > 296 && fs > 20) { fs -= 2; x.font = '700 ' + fs + 'px Fredoka, system-ui, sans-serif'; } const w = Math.min(340, x.measureText(txt).width + 36);
  x.fillStyle = col || '#ff4d8d'; const l = 180 - w / 2, t = 10, h = 80, r = 30;
  x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); x.fill();
  x.fillStyle = fg || '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 180, 52);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  s.scale.set(sc * 3.6, sc, 1); s.renderOrder = 30; return s;
}
function letterTex(ch, bg, fg) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 64, 64); x.fillStyle = fg || '#fff'; x.font = '700 46px Fredoka, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 32, 36);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; return t;
}
function abc(g, x, y, z, s, col, ch, ry) {
  const b = WB(g, x, y, z, s, s, s, col); b.rotation.y = ry || 0;
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(s * 0.78, s * 0.78), new THREE.MeshBasicMaterial({ map: letterTex(ch, '#' + new THREE.Color(col).getHexString(), '#ffffff') }));
  pl.position.set(0, 0, s / 2 + 0.01); const h = new THREE.Group(); h.position.set(x, y + s / 2, z); h.rotation.y = ry || 0; h.add(pl); g.add(h);
  const pl2 = pl.clone(); pl2.rotation.y = Math.PI; pl2.position.z = -s / 2 - 0.01; h.add(pl2); return b;
}
function teddy(g, x, z, s, ry) {
  const b = new THREE.Group(); b.position.set(x, 0, z); b.scale.setScalar(s); b.rotation.y = ry || 0; g.add(b); const bc = 0xc98a4b, bd = 0xa86f38;
  WB(b, -1.1, 0.2, -0.85, 2.2, 2.2, 1.7, bc); WB(b, -0.95, 2.3, -0.7, 1.9, 1.7, 1.7, bc); WB(b, -1.4, 3.8, -0.6, 0.7, 0.7, 0.7, bd); WB(b, 0.7, 3.8, -0.6, 0.7, 0.7, 0.7, bd);
  WB(b, -0.45, 2.5, 0.75, 0.9, 0.7, 0.5, 0xf3d2a2); WB(b, -0.15, 2.9, 1.05, 0.3, 0.3, 0.2, 0x222222); WB(b, -0.7, 3.2, 0.65, 0.25, 0.3, 0.2, 0x222222); WB(b, 0.45, 3.2, 0.65, 0.25, 0.3, 0.2, 0x222222);
  WB(b, -1.9, 0.9, -0.2, 0.8, 1.4, 0.9, bc); WB(b, 1.1, 0.9, -0.2, 0.8, 1.4, 0.9, bc); WB(b, -1.3, 0, 0.3, 0.9, 0.8, 1.2, bd); WB(b, 0.4, 0, 0.3, 0.9, 0.8, 1.2, bd); WB(b, -0.65, 1.6, 0.35, 1.3, 0.5, 0.2, 0xff6b6b); return b;
}
function balloons(g, x, z, h) {
  const cols = [0xff4d6d, 0x4da6ff, 0xffd23f, 0x7fd36b, 0xb388ff];
  cols.forEach((c, i) => { const bx = x + (i - 2) * 1.2, by = h + (i % 2) * 1.4; SPH(g, bx, by, z + (i % 3 - 1) * 0.8, 1.15, c, { emissive: 0x222222 }, 12, 10).scale.y = 1.25; const l = WB(g, bx, 1.6, z, 0.05, by - 2.2, 0.05, 0xffffff); l.rotation.z = (i - 2) * 0.03; });
}
function sparkles(g, n, ax, ay, az, sp) {
  const prev = SH; SH = false;
  for (let i = 0; i < n; i++) { const m = WB(g, ax + (Math.random() - 0.5) * sp[0], ay + Math.random() * sp[1], az + (Math.random() - 0.5) * sp[2], 0.25, 0.25, 0.25, [0xffe066, 0xff9ec7, 0x8be9ff, 0xffffff][i % 4], { emissive: 0x555533 }); m.rotation.y = Math.random() * 3; }
  SH = prev;
}
function holdPose(kid, car, side, reach, carY, lean) {
  kid.upper.rotation.x = lean; kid.armR.rotation.x = Math.PI / 2 - 0.2; kid.armR.rotation.z = 0.2; kid.root.updateMatrixWorld(true);
  car.g.position.copy(kid.root.localToWorld(new THREE.Vector3(side, carY, reach))); car.g.rotation.y = kid.root.rotation.y; car.g.updateMatrixWorld(true);
  const v = new THREE.Vector3(), w = new THREE.Vector3(); car.g.localToWorld(v.set(0, 12.6 * V, -2.5 * V)); kid.armL.getWorldPosition(w);
  kid.armL.lookAt(v); kid.armL.scale.set(1, 1, clamp(w.distanceTo(v) / kid.armLen, 0.6, 1.5)); kid.legs[0].rotation.x = 0.5; kid.legs[1].rotation.x = -0.5;
}

export function setShadows(v) { SH = v; }
export { V, M, mk, B, WB, CYL, SPH, BOX, angDiff, turnTo, clamp, lights, makeKid, buildFace, CARS, makeCar, spinWheels, setWings, makeStar, Particles, plankTex, label, abc, teddy, balloons, sparkles, holdPose };
