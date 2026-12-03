// Cute voxel dinosaurs. Every rigid part is baked into ONE merged, vertex-coloured mesh (few draw calls per dino).
// Units are voxels (x V metres), origin at the feet, +z is forward. Each maker returns { g, update(...) }.
import { V } from './toolkit.js';
const THREE = window.THREE;
const BOXG = new THREE.BoxGeometry(1, 1, 1), tmpC = new THREE.Color(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), N3 = new THREE.Matrix3(), VV = new THREE.Vector3();
const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
function part() {
  const bx = [];
  const api = { box(x, y, z, w, h, d, c, rx, ry, rz) { bx.push([x, y, z, w, h, d, c, rx || 0, ry || 0, rz || 0]); return api; },
    mesh() {
      const n = bx.length, pos = new Float32Array(n * 24 * 3), nor = new Float32Array(n * 24 * 3), col = new Float32Array(n * 24 * 3), idx = new Uint16Array(n * 36);
      const bp = BOXG.attributes.position, bn = BOXG.attributes.normal, bi = BOXG.index.array;
      bx.forEach((b, i) => {
        P3.set((b[0] + b[3] / 2) * V, (b[1] + b[4] / 2) * V, (b[2] + b[5] / 2) * V); E.set(b[7], b[8], b[9], 'YXZ'); Q.setFromEuler(E); S3.set(b[3] * V, b[4] * V, b[5] * V); M4.compose(P3, Q, S3); N3.getNormalMatrix(M4); tmpC.setHex(b[6]);
        for (let k = 0; k < 24; k++) { VV.set(bp.getX(k), bp.getY(k), bp.getZ(k)).applyMatrix4(M4); pos.set([VV.x, VV.y, VV.z], (i * 24 + k) * 3); VV.set(bn.getX(k), bn.getY(k), bn.getZ(k)).applyMatrix3(N3).normalize(); nor.set([VV.x, VV.y, VV.z], (i * 24 + k) * 3); col.set([tmpC.r, tmpC.g, tmpC.b], (i * 24 + k) * 3); }
        for (let k = 0; k < 36; k++) idx[i * 36 + k] = bi[k] + i * 24;
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(g, MAT); m.castShadow = true; m.receiveShadow = true; return m;
    } };
  return api;
}
const grp = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x * V, y * V, z * V); if (parent) parent.add(g); return g; };
const sh = (c, k) => tmpC.setHex(c).multiplyScalar(k).getHex();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- Stegosaurus ---------- */
export function makeStego(o = {}) {
  const c = o.col ?? 0xff9a3c, c2 = sh(c, 0.88), leg = sh(c, 0.8), bel = o.belly ?? 0xffeccc, pa = o.plateA ?? 0xffd23f, pb = o.plateB ?? 0xff5d73, W = 0xffffff, K = 0x222222;
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  const body = part().box(-4.5, 4.6, -9, 9, 7, 18, c).box(-3.8, 4.2, -8, 7.6, 0.6, 16, bel).box(-3.6, 11.6, -8, 7.2, 1.2, 16, c2).box(-3.9, 5.2, 8.8, 7.8, 5.6, 0.6, c2).box(-3.4, 5, -9.6, 6.8, 5, 0.8, c2);
  const sz = [1.8, 2.6, 3.4, 3.8, 3.4, 2.6, 1.8]; sz.forEach((s, i) => { body.box(-1.9, 12.8, -8.4 + i * 2.5, 1.2, s * 1.25, 1.9, i % 2 ? pa : pb); body.box(0.7, 12.8, -7.2 + i * 2.5, 1.2, s * 1.1, 1.9, i % 2 ? pb : pa); });
  b.add(body.mesh());
  const legs = []; for (const [x, z, ph] of [[-3.4, 6, 0], [3.4, 6, Math.PI], [-3.4, -6, Math.PI], [3.4, -6, 0]]) { const l = grp(b, x, 5, z); const lp = part().box(-1.5, -5, -1.5, 3, 5, 3, leg).box(-1.8, -5, -1.5, 3.6, 1.2, 4.2, sh(c, 0.6)); for (let k = -1; k <= 1; k++) lp.box(k * 1.1 - 0.4, -4.9, 2.4, 0.8, 0.9, 0.6, W); l.add(lp.mesh()); legs.push({ l, ph }); }
  const tail = grp(b, 0, 7.4, -9); tail.add(part().box(-1.8, -1.6, -3.6, 3.6, 3.2, 4, c).box(-1.4, -1.3, -7.2, 2.8, 2.6, 4, c).box(-1, -1, -10.4, 2, 2, 3.6, c).box(1, -0.7, -11.6, 2.6, 0.9, 1, W).box(-3.6, -0.7, -11.6, 2.6, 0.9, 1, W).box(1, -0.7, -13.4, 2.2, 0.9, 1, W).box(-3.2, -0.7, -13.4, 2.2, 0.9, 1, W).box(-0.5, 0.8, -12.4, 1, 2.6, 1, W).mesh());
  const head = grp(b, 0, 8.6, 9); const hp = part().box(-2.2, -1.8, -3.2, 4.4, 5.4, 5, c2).box(-3.2, -1, 1.2, 6.4, 5.6, 5.5, c).box(-1.8, -0.8, 6.7, 3.6, 3.4, 3.2, c).box(-1.4, 0.6, 9.8, 2.8, 1.4, 0.6, K)
    .box(-3, 2.4, 6.7, 2.5, 2.8, 0.7, W).box(0.5, 2.4, 6.7, 2.5, 2.8, 0.7, W).box(-2.3, 2.9, 7.3, 1.3, 1.7, 0.4, K).box(1.0, 2.9, 7.3, 1.3, 1.7, 0.4, K).box(-3.3, 0.2, 6.6, 1.2, 1, 0.5, 0xff8fa8).box(2.1, 0.2, 6.6, 1.2, 1, 0.5, 0xff8fa8);
  if (o.hat) hp.box(-2.8, 3.8, 1.6, 5.6, 0.7, 5, 0x2b2b55).box(-1.9, 4.5, 2.4, 3.8, 3.2, 3.2, 0x2b2b55).box(-1.95, 4.5, 2.35, 3.9, 0.8, 3.3, 0xff5d73);
  if (o.glasses) hp.box(-3.4, 2.5, 7.3, 6.8, 1.6, 0.6, K).box(-2.8, 2.7, 7.8, 1.6, 0.5, 0.3, 0x7fe0ff).box(1.2, 2.7, 7.8, 1.6, 0.5, 0.3, 0x7fe0ff);
  if (o.band) hp.box(-2.7, -1.6, -2.4, 5.4, 1.4, 5.2, o.band).box(-0.9, -2.4, 2.4, 1.8, 1.8, 0.9, o.band);
  head.add(hp.mesh());
  const ph = { t: 0 };
  return { g, b, head, tail, legs, update(t, v, st) {
    const run = clamp(v / 9, 0, 1), f = t * (2.2 + v * 0.95); const stun = st && st.stun;
    legs.forEach(L => { L.l.rotation.x = stun ? 0 : Math.sin(f + L.ph) * 0.95 * run; });
    b.position.y = stun ? 0 : Math.abs(Math.sin(f)) * 0.14 * run + Math.sin(t * 2) * 0.01; b.rotation.z = stun ? Math.sin(t * 20) * 0.08 : Math.sin(f) * 0.05 * run;
    tail.rotation.y = Math.sin(f * 0.5 + 1) * (0.25 + 0.2 * run); head.rotation.x = Math.sin(f * 2) * 0.07 * run + (stun ? 0.4 : 0); head.rotation.y = stun ? Math.sin(t * 14) * 0.5 : 0;
  } };
}

/* ---------- T-Rex (cute cartoon) ---------- */
export function makeRex(o = {}) {
  const c = o.col ?? 0xd9483a, c2 = sh(c, 0.82), bel = o.belly ?? 0xffe2b0, sp = o.spike ?? 0xffa63c, W = 0xffffff, K = 0x222222;
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  const body = part().box(-4.8, 8.5, -7.5, 9.6, 7.5, 14, c).box(-4.2, 14.5, -3.5, 8.4, 5.5, 9, c).box(-3.6, 8.8, 6.5, 7.2, 10, 0.9, bel).box(-3.6, 8.5, -7.9, 7.2, 5, 0.6, c2);
  for (let k = 0; k < 4; k++) body.box(-0.8, 15.5 + (k === 3 ? 0 : 0) + 4.6 - k * 0.4 - (k > 1 ? 0.8 : 0), -5.4 + k * 3, 1.6, 2.2 + (k === 1 ? 0.8 : 0), 1.8, sp);
  b.add(body.mesh());
  const legs = []; for (const [x, ph] of [[-3.6, 0], [3.6, Math.PI]]) { const l = grp(b, x, 9.5, -0.5); const lp = part().box(-2.3, -4.2, -2.6, 4.6, 5.8, 5.2, c).box(-1.7, -9.5, -1.8, 3.4, 5.5, 3.4, c2).box(-2.1, -9.5, -2, 4.2, 1.5, 6.8, c2); for (let k = -1; k <= 1; k++) lp.box(k * 1.4 - 0.5, -9.3, 4.6, 1, 1, 1, W); l.add(lp.mesh()); legs.push({ l, ph }); }
  const tail = grp(b, 0, 11, -7.5); tail.add(part().box(-2.6, -2.6, -5.5, 5.2, 5.2, 5.5, c).box(-2, -2.2, -10.5, 4, 4.2, 5.5, c).box(-1.4, -1.8, -15, 2.8, 3.4, 4.6, c).box(-0.8, 2.6, -4.6, 1.6, 2, 1.6, sp).box(-0.7, 2.0, -9, 1.4, 1.8, 1.6, sp).box(-0.6, 1.6, -13.2, 1.2, 1.5, 1.4, sp).box(-0.9, -1.2, -17.5, 1.8, 2.4, 2.6, sp).mesh());
  const arms = []; for (const s of [-1, 1]) { const a = grp(b, s * 5.4, 17.5, 3.5); a.add(part().box(-0.7, -3.2, -0.7, 1.4, 3.2, 1.4, c).box(-0.9, -3.6, 0, 1.8, 0.8, 1.6, W).mesh()); arms.push(a); }
  const head = grp(b, 0, 20, 4); const hp = part().box(-5, 0, -3, 10, 8.8, 10, c).box(-4.2, 0.8, 7, 8.4, 4.8, 4.6, c).box(-1.8, 4.2, 11.4, 1.2, 1.2, 0.5, K).box(0.6, 4.2, 11.4, 1.2, 1.2, 0.5, K)
    .box(-4.4, 5.6, 7, 3.4, 3.6, 0.7, W).box(1.0, 5.6, 7, 3.4, 3.6, 0.7, W).box(-3.4, 6, 7.6, 1.8, 2.2, 0.4, K).box(1.6, 6, 7.6, 1.8, 2.2, 0.4, K).box(-5, 9.1, 6.8, 4.4, 1, 1, K, 0, 0, -0.3).box(0.6, 9.1, 6.8, 4.4, 1, 1, K, 0, 0, 0.3)
    .box(-5.2, 3.2, 6.6, 1.4, 1.4, 0.6, 0xff8fa8).box(3.8, 3.2, 6.6, 1.4, 1.4, 0.6, 0xff8fa8).box(-0.9, 8.8, 1, 1.8, 1.6, 1.8, sp).box(-0.8, 8.8, -2.4, 1.6, 1.4, 1.6, sp);
  for (let k = 0; k < 5; k++) hp.box(-3.6 + k * 1.8, -0.1, 7.2, 1, 1.3, 0.8, W);
  head.add(hp.mesh());
  const jaw = grp(head, 0, 0.9, 0); jaw.add(part().box(-3.8, -1.8, 0, 7.6, 1.8, 10.4, bel).box(-2.6, -0.3, 1.6, 5.2, 0.5, 7, 0xff8fa8).box(-3.4, 0, 3.6, 0.9, 1.1, 0.8, W).box(-1.6, 0, 6.8, 0.9, 1.1, 0.8, W).box(0.8, 0, 6.8, 0.9, 1.1, 0.8, W).box(2.6, 0, 3.6, 0.9, 1.1, 0.8, W).mesh());
  return { g, b, head, jaw, tail, legs, arms, update(t, v, st) {
    const run = clamp(v / 9, 0, 1), f = t * (2.4 + v * 0.9), stun = st && st.stun;
    legs.forEach(L => { L.l.rotation.x = stun ? 0 : Math.sin(f + L.ph) * 1.0 * run; });
    b.position.y = stun ? 0 : Math.abs(Math.sin(f)) * 0.16 * run + Math.sin(t * 2.2) * 0.012; b.rotation.z = stun ? Math.sin(t * 20) * 0.08 : Math.sin(f) * 0.05 * run; b.rotation.x = 0.05 + run * 0.1;
    tail.rotation.y = Math.sin(f * 0.5) * (0.3 + 0.25 * run); head.rotation.x = Math.sin(f * 2) * 0.06 * run + (stun ? 0.3 : 0); head.rotation.y = stun ? Math.sin(t * 14) * 0.45 : 0;
    arms.forEach((a, i) => { a.rotation.x = Math.sin(f * 2 + i) * 0.5 * (0.3 + run); }); jaw.rotation.x = run > 0.7 ? 0.1 + Math.abs(Math.sin(f * 2)) * 0.1 : 0.04;
  }, roar(k, w, phase) {   // k 0..1 = how far into the pose; phase 'tel' bends forward and winds up, 'on' thrusts the head and opens wide
    const on = phase === 'on'; b.rotation.x = 0.62 * k; head.rotation.x = on ? -0.2 + (w || 0) : 0.25 * k; head.position.z = (4 + (on ? 2.5 : 0) * k) * V; jaw.rotation.x = on ? 1.0 : 0.25 * k; b.scale.set(1 + 0.06 * k, 1 + 0.04 * k, 1 + 0.06 * k); arms.forEach(a => { a.rotation.x = -0.9 * k; }); } };
}

/* ---------- Long-neck (brachiosaurus), nested bone chains sway and munch ---------- */
export function makeBronto(o = {}) {
  const c = o.col ?? 0x58c26b, c2 = sh(c, 0.86), dk = sh(c, 0.7), bel = o.belly ?? 0xf3f0c8, W = 0xffffff, K = 0x222222, spot = o.spot ?? sh(c, 1.25);
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  const body = part().box(-6, 8, -11, 12, 10, 22, c).box(-5, 7.6, -9.5, 10, 0.8, 19, bel).box(-4.6, 17.6, -7, 9.2, 1.8, 14, c2);
  [[6, 12, -3], [-7, 13, 1], [6.1, 14, 5], [-7, 11, -6], [-2, 18.9, -2], [2, 18.9, 4]].forEach((s, i) => body.box(s[0], s[1], s[2], s[1] > 18 ? 3 : 1.1, s[1] > 18 ? 0.6 : 3, s[1] > 18 ? 3 : 3, spot));
  b.add(body.mesh());
  const legs = []; for (const [x, z, ph] of [[-4.2, 7, 0], [4.2, 7, Math.PI], [-4.2, -7, Math.PI], [4.2, -7, 0]]) { const l = grp(b, x, 9, z); const lp = part().box(-2.2, -9, -2.4, 4.4, 9, 4.8, dk).box(-2.6, -9, -2.4, 5.2, 1.8, 5.8, sh(c, 0.55)); for (let k = -1; k <= 1; k++) lp.box(k * 1.7 - 0.5, -8.9, 3, 1, 1.2, 0.8, W); l.add(lp.mesh()); legs.push({ l, ph }); }
  const neck = []; let parent = grp(b, 0, 16, 9); const NL = 4; for (let i = 0; i < 8; i++) { const w = 5 - i * 0.35, s = grp(parent, 0, i ? NL : 0, 0); s.rotation.x = i === 0 ? 0.55 : i < 4 ? 0.02 : -0.16; s.add(part().box(-w / 2, 0, -w / 2, w, NL + 0.3, w, i % 2 ? c : c2).mesh()); neck.push(s); parent = s; }
  const head = grp(parent, 0, NL, 0); head.rotation.x = 1.15; head.add(part().box(-2.4, -0.6, -2.2, 4.8, 3.8, 7, c).box(-2.4, 3.2, 3.4, 0.6, 0, 0, c).box(-2.7, 0.8, 2.4, 0.7, 1.6, 1.8, W).box(2, 0.8, 2.4, 0.7, 1.6, 1.8, W).box(-2.8, 1.1, 3, 0.4, 1, 0.8, K).box(2.4, 1.1, 3, 0.4, 1, 0.8, K).box(-1.4, 0.4, 4.7, 0.8, 0.8, 0.5, K).box(0.6, 0.4, 4.7, 0.8, 0.8, 0.5, K).box(-1.6, -0.2, 4.7, 3.2, 0.5, 0.5, 0x2a5a30).box(-2.9, -0.2, 3.6, 1, 1, 0.6, 0xff8fa8).box(1.9, -0.2, 3.6, 1, 1, 0.6, 0xff8fa8).mesh());
  const tails = []; let tp = grp(b, 0, 12, -11); for (let i = 0; i < 5; i++) { const w = 6 - i * 1.0, s = grp(tp, 0, 0, i ? -4 : 0); s.add(part().box(-w / 2, -w / 2 + 0.4, -4.3, w, w - 0.8, 4.5, i % 2 ? c : c2).mesh()); tails.push(s); tp = s; }
  return { g, b, neck, head, tails, legs, update(t, ph) {
    const eat = Math.max(0, Math.sin(t * 0.35 + ph * 3)) ** 2; neck.forEach((s, i) => { s.rotation.y = Math.sin(t * 0.7 + ph + i * 0.35) * 0.06; s.rotation.x = (i === 0 ? 0.55 : i < 4 ? 0.02 : -0.16) + eat * (i < 4 ? 0.2 : 0.12) + Math.sin(t * 0.9 + i * 0.5 + ph) * 0.012; });
    head.rotation.x = 1.15 + eat * 0.35 + Math.sin(t * (eat > 0.4 ? 6 : 1.4) + ph) * (eat > 0.4 ? 0.06 : 0.03); tails.forEach((s, i) => { s.rotation.y = Math.sin(t * 1.1 + ph - i * 0.5) * 0.18; });
    b.position.y = Math.sin(t * 0.8 + ph) * 0.03; legs.forEach((L, i) => { L.l.rotation.x = Math.sin(t * 0.9 + ph + L.ph) * 0.06; });
  } };
}

/* ---------- Pterodactyl ---------- */
export function makePtero(o = {}) {
  const c = o.col ?? 0xb388ff, c2 = sh(c, 0.82), beak = 0xffc84a, W = 0xffffff, K = 0x222222;
  const g = new THREE.Group(); g.add(part().box(-1.8, -1.4, -3.4, 3.6, 2.8, 6.8, c).box(-1.4, -1.8, -3, 2.8, 0.6, 6, 0xfff0d8).box(-1.2, -0.8, 3.2, 2.4, 2.2, 2.4, c).box(-0.7, -0.4, 5.4, 1.4, 1, 4, beak).box(-0.5, 0.8, -1.6, 1, 1.4, -4, c2).box(-1.3, 0.4, 4.6, 0.5, 0.8, 0.8, W).box(0.8, 0.4, 4.6, 0.5, 0.8, 0.8, W).box(-0.6, -0.6, -4.2, 1.2, 1, 1.6, c2).mesh());
  const wings = []; for (const s of [-1, 1]) { const a = grp(g, s * 1.8, 0.8, 0), x = s > 0 ? 0 : -7; a.add(part().box(x, -0.2, -2.4, 7, 0.5, 5, c2).mesh()); const o2 = grp(a, s * 7, 0, 0), x2 = s > 0 ? 0 : -8; o2.add(part().box(x2, -0.2, -1.8, 8, 0.4, 3.4, c).box(s > 0 ? 7 : -9, -0.2, -0.6, 2, 0.4, 1.4, c2).mesh()); wings.push([a, o2, s]); }
  return { g, update(t, ph) { const f = Math.sin(t * 4 + ph); wings.forEach(w => { w[0].rotation.z = w[2] * f * 0.55; w[1].rotation.z = w[2] * f * 0.35; }); g.position.y += 0; } };
}

/* ---------- Cheering spectators: one merged mesh each (baby dinos and cave kids with arms up, flag or sign) ---------- */
export function makeCheerer(kind = 0, seed = 0) {
  const W = 0xffffff, K = 0x222222, P = part();
  const cols = [0x58c26b, 0x4da6ff, 0xff9a3c, 0xe58bd8], flag = [0xff5d73, 0xffd23f, 0x7fe0ff, 0xffffff][seed % 4];
  if (kind === 2) {   // cave kid
    const sk = 0xf2b98c, fur = [0xe8892b, 0xc2693a, 0x9b6bd1][seed % 3];
    P.box(-1.6, 0, -1, 1.2, 3.4, 2, 0x8a5a33).box(0.4, 0, -1, 1.2, 3.4, 2, 0x8a5a33).box(-2.4, 3.4, -1.6, 4.8, 4.2, 3.2, fur).box(-1.4, 3.4, -1.7, 0.7, 4, 0.2, 0x4a2c14).box(0.8, 3.4, -1.7, 0.7, 4, 0.2, 0x4a2c14)
      .box(-3.8, 6.6, -0.6, 1.4, 4.6, 1.4, sk, 0, 0, 0.35).box(2.4, 6.6, -0.6, 1.4, 4.6, 1.4, sk, 0, 0, -0.35)
      .box(-2.8, 7.6, -2.6, 5.6, 5.2, 5.2, sk).box(-3.1, 11.4, -2.9, 6.2, 2, 6, 0x5a3418).box(-1.9, 8.8, 2.5, 1.4, 1.4, 0.4, K).box(0.5, 8.8, 2.5, 1.4, 1.4, 0.4, K).box(-1, 7.8, 2.5, 2, 0.8, 0.4, 0xd9483a).box(-3.4, 8, 2.4, 1, 0.9, 0.4, 0xff8fa8).box(2.4, 8, 2.4, 1, 0.9, 0.4, 0xff8fa8)
      .box(4.3, 10, -0.2, 0.5, 9, 0.5, 0x7a4f2b).box(4.3, 16, -0.2, 3.6, 2.4, 0.4, flag);
  } else {
    const c = cols[(kind * 2 + seed) % 4], c2 = sh(c, 0.85);
    P.box(-2.8, 0, -1.8, 1.9, 3, 3.2, c2).box(0.9, 0, -1.8, 1.9, 3, 3.2, c2).box(-3.8, 3, -3, 7.6, 5.6, 6, c).box(-3, 3.2, 2.8, 6, 4, 0.4, 0xffeccc)
      .box(-5.8, 6.6, -1, 2, 5.4, 2, c, 0, 0, 0.45).box(3.8, 6.6, -1, 2, 5.4, 2, c, 0, 0, -0.45)
      .box(-3.2, 8, 0, 6.4, 5.6, 5.6, c).box(-2.6, 8.4, 5.4, 5.2, 3.6, 1.4, c).box(-2.7, 11.2, 3, 1.8, 2, 0.6, W).box(0.9, 11.2, 3, 1.8, 2, 0.6, W).box(-2.1, 11.6, 3.5, 1, 1.4, 0.4, K).box(1.1, 11.6, 3.5, 1, 1.4, 0.4, K)
      .box(-1.2, 9.2, 6.8, 2.4, 1.6, 0.5, 0xff8fa8).box(-1, 3.2, -6.4, 2, 2.4, 4, c2).box(-0.5, 11.9, 0.5, 1, 1.6, 1, 0xffa63c).box(-0.5, 13.2, -1.1, 1, 1.6, 1, 0xffa63c);
    if (kind === 1) P.box(6.4, 10, -0.2, 0.5, 8, 0.5, 0x7a4f2b).box(6.4, 15.2, -0.2, 3.6, 2.6, 0.4, flag); else P.box(-3.6, 12, 0.9, 7, 0.9, 0.9, flag);
  }
  const m = P.mesh(), g = new THREE.Group(); g.add(m); g.userData.ph = seed * 1.7;
  return { g, update(t, near) { const sp = near ? 9 : 5, f = t * sp + g.userData.ph; g.position.y = Math.abs(Math.sin(f)) * (near ? 0.55 : 0.28); m.rotation.z = Math.sin(f) * 0.14; m.rotation.y = Math.sin(f * 0.5) * 0.25; } };
}

/* ---------- Toy fans (teddy, robot, tin soldier) for the toy-room grandstands ---------- */
export function makeToyFan(kind = 0, seed = 0) {
  const W = 0xffffff, K = 0x222222, P = part(), flag = [0xff5d73, 0xffd23f, 0x7fe0ff, 0x7fd36b][seed % 4];
  if (kind === 0) {   // teddy bear
    const f = [0xb9783a, 0xd9a066, 0x8a5a33][seed % 3];
    P.box(-3.2, 0, -2, 2.4, 3.6, 3.6, sh(f, 0.85)).box(0.8, 0, -2, 2.4, 3.6, 3.6, sh(f, 0.85)).box(-3.6, 3.6, -3, 7.2, 5.4, 5.6, f).box(-2.2, 4, 2.6, 4.4, 3.8, 0.4, 0xf2d3a0)
      .box(-5.8, 6.8, -1, 2.2, 5.4, 2.2, f, 0, 0, 0.5).box(3.6, 6.8, -1, 2.2, 5.4, 2.2, f, 0, 0, -0.5)
      .box(-3.4, 9, -2.8, 6.8, 5.6, 5.6, f).box(-4.4, 13.6, -1.6, 2.2, 2.2, 2.2, f).box(2.2, 13.6, -1.6, 2.2, 2.2, 2.2, f).box(-1.6, 9.8, 2.8, 3.2, 2.4, 0.6, 0xf2d3a0)
      .box(-2.4, 11.6, 2.8, 1.2, 1.4, 0.4, K).box(1.2, 11.6, 2.8, 1.2, 1.4, 0.4, K).box(-0.6, 10.6, 3.2, 1.2, 0.9, 0.4, K).box(-0.6, 9.6, 3.2, 1.2, 0.5, 0.3, 0xff5d73)
      .box(-5.6, 12, 0.2, 0.5, 8, 0.5, 0x7a4f2b).box(-5.6, 18, 0.2, 3.6, 2.4, 0.4, flag, 0, 0, 0);
  } else if (kind === 1) {   // robot
    const f = [0xc0c6d4, 0x9fb4c8, 0xe8e8f0][seed % 3];
    P.box(-3, 0, -1.6, 2.2, 3.6, 3.2, 0x555a70).box(0.8, 0, -1.6, 2.2, 3.6, 3.2, 0x555a70).box(-3.6, 3.6, -2.6, 7.2, 5.6, 5.2, f).box(-1.6, 4.4, 2.6, 3.2, 3, 0.4, 0x66ff99).box(-2.8, 5.2, 2.7, 1, 1, 0.3, 0xff5d73)
      .box(-5.8, 6.8, -0.8, 2, 5.4, 2, 0x8890a8, 0, 0, 0.5).box(3.8, 6.8, -0.8, 2, 5.4, 2, 0x8890a8, 0, 0, -0.5)
      .box(-3.2, 9.2, -2.6, 6.4, 5, 5.2, f).box(-2.2, 11.2, 2.6, 1.6, 1.8, 0.4, 0x66ff99).box(0.6, 11.2, 2.6, 1.6, 1.8, 0.4, 0x66ff99).box(-1.4, 9.8, 2.6, 2.8, 0.6, 0.4, K).box(-0.4, 14.2, -0.4, 0.8, 2.4, 0.8, 0x888888).box(-1, 16.6, -1, 2, 2, 2, 0xff4d4d)
      .box(-5.6, 12, 0, 0.5, 8, 0.5, 0x888888).box(-5.6, 18, 0, 3.6, 2.4, 0.4, flag);
  } else {   // tin soldier
    P.box(-2.6, 0, -1.6, 2, 4.4, 3.2, 0x2a4a9a).box(0.6, 0, -1.6, 2, 4.4, 3.2, 0x2a4a9a).box(-3.4, 4.4, -2.4, 6.8, 5.6, 4.8, 0xd9302a).box(-0.4, 4.4, 2.4, 0.8, 5.6, 0.3, 0xffd23f).box(-3.4, 8, 2.4, 6.8, 0.8, 0.3, 0xffd23f)
      .box(-5.6, 6.8, -0.8, 2, 5.4, 2, 0xd9302a, 0, 0, 0.5).box(3.6, 6.8, -0.8, 2, 5.4, 2, 0xd9302a, 0, 0, -0.5)
      .box(-2.8, 10, -2.4, 5.6, 4.8, 4.8, 0xf2b98c).box(-1.8, 12, 2.4, 1.2, 1.2, 0.4, K).box(0.6, 12, 2.4, 1.2, 1.2, 0.4, K).box(-1, 10.8, 2.4, 2, 0.7, 0.4, 0xd9483a)
      .box(-3, 14.8, -2.6, 6, 6.8, 5.2, 0x222a55).box(-3.4, 14.4, -3, 6.8, 1, 6, 0xffd23f).box(-0.8, 20, -0.8, 1.6, 1.6, 1.6, 0xff4d4d)
      .box(5.2, 11, 0, 0.5, 9, 0.5, 0x7a4f2b).box(5.2, 17, 0, 3.6, 2.4, 0.4, flag);
  }
  const m = P.mesh(), g = new THREE.Group(); g.add(m);
  return { g, update(t, near) { const sp = near ? 9 : 5, f = t * sp + seed * 1.7; g.position.y = Math.abs(Math.sin(f)) * (near ? 0.6 : 0.3); m.rotation.z = Math.sin(f) * 0.14; m.rotation.y = Math.sin(f * 0.5) * 0.25; } };
}

export { part };
