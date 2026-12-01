/* Character builders for rivals and bosses (ES module). Ported from the concept sheets. */
import { B, WB, SPH, CYL, M, V } from './toolkit.js';
const THREE = window.THREE;
const SH = true;
function makeMonkey() {
  const g = new THREE.Group(), fur = 0x8a5a2b, fur2 = 0x6e4520, tan = 0xf0cf9e, red = 0xd62839, gold = 0xffd23f; const legs = new THREE.Group(); g.add(legs);
  B(legs, -4, 0, -1.5, 3.4, 4.5, 3.4, fur); B(legs, 0.6, 0, -1.5, 3.4, 4.5, 3.4, fur); B(legs, -4.4, 0, 0, 4.2, 1.6, 4.6, tan); B(legs, 0.2, 0, 0, 4.2, 1.6, 4.6, tan);
  B(g, -4.3, 4.5, -2.8, 8.6, 7, 5.8, fur); B(g, -4.5, 5, -3, 9, 5.2, 1.6, red); B(g, -2.6, 4.7, 2.6, 5.2, 5.2, 0.4, tan); B(g, -0.5, 8, 3.1, 1, 1, 0.3, gold); B(g, -0.5, 6, 3.1, 1, 1, 0.3, gold);
  const al = new THREE.Group(); al.position.set(-5.2 * V, 10.5 * V, 0); g.add(al); B(al, -2, -6, -1.2, 2.6, 7, 2.6, fur); B(al, -2.3, -7.2, -1.5, 3.2, 2, 3.2, tan);
  const ar = new THREE.Group(); ar.position.set(5.2 * V, 10.5 * V, 0); g.add(ar); B(ar, -0.6, -6, -1.2, 2.6, 7, 2.6, fur); B(ar, -0.9, -7.2, -1.5, 3.2, 2, 3.2, tan);
  al.rotation.set(-1.9, 0, 0.5); ar.rotation.set(-1.9, 0, -0.5);
  for (const s of [-1, 1]) { const cy = new THREE.Mesh(new THREE.CylinderGeometry(3 * V, 3 * V, 0.5 * V, 16), M(gold, { emissive: 0x6a5200 })); cy.rotation.z = Math.PI / 2; cy.position.set(s * 6.3 * V, 21 * V, 5 * V); cy.rotation.y = s * 0.2; cy.castShadow = SH; g.add(cy); }
  const hd = new THREE.Group(); hd.position.y = 11.6 * V; g.add(hd);
  B(hd, -5.2, 0, -4.6, 10.4, 8.6, 9.2, fur); B(hd, -3.6, 0.6, 4.4, 7.2, 5.6, 0.9, tan); B(hd, -2.4, 0.4, 5, 4.8, 3, 0.8, tan);
  for (const s of [-1, 1]) { B(hd, s > 0 ? 5 : -7.6, 2.8, -1.6, 2.6, 3.6, 2.6, fur); B(hd, s > 0 ? 5.2 : -7.4, 3.2, -1.1, 2.2, 2.6, 1.2, tan); }
  B(hd, -3.4, 5.3, 4.9, 2.2, 2.2, 0.4, 0xffffff); B(hd, 1.2, 5.3, 4.9, 2.2, 2.2, 0.4, 0xffffff); B(hd, -2.6, 5.6, 5.2, 1.1, 1.4, 0.3, 0x222222); B(hd, 1.6, 5.6, 5.2, 1.1, 1.4, 0.3, 0x222222);
  B(hd, -1.6, 3.4, 5.4, 0.8, 0.8, 0.3, fur2); B(hd, 0.8, 3.4, 5.4, 0.8, 0.8, 0.3, fur2); B(hd, -2, 1.2, 5.4, 4, 0.7, 0.3, 0x7a1f1f); B(hd, -2.6, 1.8, 5.4, 0.7, 0.7, 0.3, 0x7a1f1f); B(hd, 1.9, 1.8, 5.4, 0.7, 0.7, 0.3, 0x7a1f1f);
  B(hd, -3.6, 7.2, 5.1, 2.6, 0.7, 0.3, fur2); B(hd, 1, 7.2, 5.1, 2.6, 0.7, 0.3, fur2);
  B(hd, -2.8, 8.6, -2, 5.6, 2.4, 4.4, red); B(hd, -0.6, 11, -0.6, 1.2, 0.8, 1.2, gold); B(hd, -0.2, 9.8, 2.6, 0.6, 2, 0.6, gold);
  B(g, -0.8, 5.4, -4.8, 1.6, 1.6, 2.4, fur2); B(g, -0.8, 7, -6.2, 1.6, 3, 1.6, fur2); B(g, -0.8, 9.6, -5.2, 1.6, 1.6, 2.4, fur2);
  g.userData.legs = legs; g.userData.head = hd; return g;
}
function makeClown() {
  const g = new THREE.Group(), wh = 0xfffaf0, legs = new THREE.Group(); g.add(legs);
  B(legs, -4.4, 0, -1, 4.4, 2, 6.6, 0xe63946); B(legs, 0.2, 0, -1, 4.4, 2, 6.6, 0xe63946); B(legs, -3.6, 2, -1, 3, 4, 3, wh); B(legs, 0.6, 2, -1, 3, 4, 3, wh);
  B(legs, -3.2, 3, 2.1, 1.2, 1.2, 0.3, 0x4da6ff); B(legs, 1, 4, 2.1, 1.2, 1.2, 0.3, 0xffd23f);
  B(g, -4.4, 6, -3, 8.8, 7.4, 6.2, wh); [[-3, 8, 0xff4d6d], [1, 10.4, 0x4da6ff], [-1, 6.8, 0xffd23f], [2.6, 7.4, 0x7fd36b], [-3.4, 11.2, 0x4da6ff]].forEach(d => B(g, d[0], d[1], 3.2, 1.6, 1.6, 0.3, d[2]));
  ['0xff4d6d', '0xffd23f', '0x7fd36b', '0x4da6ff', '0xb388ff'].forEach((c, i) => B(g, -5.6 + i * 2.4, 13.4, -3.6, 2.4, 2, 7.2, +c));
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 5.4 * V, 12 * V, 0); a.rotation.set(-0.4, 0, s * 0.9); g.add(a); (g.userData.arms = g.userData.arms || []).push(a); B(a, -1.3, -6, -1.3, 2.6, 6.2, 2.6, wh); B(a, -1.7, -7.8, -1.7, 3.4, 2.2, 3.4, 0xffffff); }
  const hd = new THREE.Group(); hd.position.y = 14.4 * V; g.add(hd); g.userData.head = hd;
  B(hd, -5, 0, -4.4, 10, 8.6, 8.8, 0xfff1e6);
  for (let i = 0; i < 9; i++) { B(hd, -6.8 + (i % 3) * 0.2, 2 + (i * 7) % 6, -3 + (i % 3) * 3, 2.4, 2.4, 2.4, [0xff4d6d, 0xffd23f, 0x4da6ff, 0x7fd36b][i % 4]); B(hd, 4.4 - (i % 3) * 0.2, 2 + (i * 5) % 6, -3 + (i % 3) * 3, 2.4, 2.4, 2.4, [0x4da6ff, 0x7fd36b, 0xff4d6d, 0xffd23f][i % 4]); }
  B(hd, -4, 8.2, -3, 8, 2, 6, 0xb388ff); B(hd, -2.4, 10, -1.8, 4.8, 2, 3.6, 0xff4d6d); B(hd, -0.8, 12, -0.6, 1.6, 1.6, 1.6, 0xffd23f);
  B(hd, -4.2, 4.4, 4.2, 3, 3, 0.5, 0xffffff); B(hd, 1.2, 4.4, 4.2, 3, 3, 0.5, 0xffffff); B(hd, -3.2, 3.8, 4.5, 1.4, 3.6, 0.3, 0x4da6ff); B(hd, 1.8, 3.8, 4.5, 1.4, 3.6, 0.3, 0x4da6ff); B(hd, -3, 5, 4.7, 0.8, 0.8, 0.3, 0x222222); B(hd, 2, 5, 4.7, 0.8, 0.8, 0.3, 0x222222);
  SPH(hd, 0, 3, 5, 1.5 * V, 0xe63946, { emissive: 0x551111 }); B(hd, -3, 0.8, 4.4, 6, 1.1, 0.4, 0xe63946); B(hd, -3.8, 1.6, 4.4, 1, 1.1, 0.4, 0xe63946); B(hd, 2.8, 1.6, 4.4, 1, 1.1, 0.4, 0xe63946);
  g.userData.legs = legs; return g;
}
function makeSoldier() {
  const g = new THREE.Group(), blue = 0x2455b8, legs = new THREE.Group(); g.add(legs);
  B(legs, -4, 0, -1.5, 3.6, 2.6, 4.2, 0x222233); B(legs, 0.4, 0, -1.5, 3.6, 2.6, 4.2, 0x222233); B(legs, -3.6, 2.6, -1.2, 3, 3.6, 3, 0xf5f5f5); B(legs, 0.6, 2.6, -1.2, 3, 3.6, 3, 0xf5f5f5);
  B(g, -4.6, 6, -3, 9.2, 7.6, 6, blue); B(g, -4.8, 6, -3.2, 9.6, 1.2, 6.4, 0x222233); B(g, -0.6, 6.4, 3, 1.2, 1.2, 0.3, 0xffd23f);
  const X = new THREE.Group(); g.add(X); for (let i = 0; i < 7; i++) { B(X, -4 + i * 0.9, 12.2 - i * 1.0, 3, 1.5, 1.4, 0.3, 0xffffff); B(X, 2.4 - i * 0.9, 12.2 - i * 1.0, 3, 1.5, 1.4, 0.3, 0xffffff); }
  B(g, -3, 9.4, 3.1, 1, 1, 0.3, 0xffd23f); B(g, 1.6, 8.4, 3.1, 1, 1, 0.3, 0xffd23f);
  B(g, -1.2, 7, -3.8, 2.4, 4, 0.8, 0xffd23f); B(g, -3.2, 10, -4.4, 6.4, 0.8, 0.8, 0xffd23f); B(g, -3.2, 8, -4.4, 0.8, 2.4, 0.8, 0xffd23f); B(g, 2.4, 8, -4.4, 0.8, 2.4, 0.8, 0xffd23f); B(g, -3.2, 7.2, -4.4, 6.4, 0.8, 0.8, 0xffd23f);
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 5.4 * V, 12.2 * V, 0); a.rotation.set(-0.5, 0, s * 0.35); g.add(a); B(a, -1.3, -6.2, -1.3, 2.6, 6.4, 2.6, blue); B(a, -1.5, -8, -1.5, 3, 2.2, 3, 0xffffff); }
  const hd = new THREE.Group(); hd.position.y = 13.6 * V; g.add(hd);
  B(hd, -4.4, 0, -4, 8.8, 7.4, 8, 0xf3c9a3); B(hd, -4.6, 7.4, -4.4, 9.2, 1, 8.8, 0x222233); B(hd, -3.6, 8.4, -3.6, 7.2, 6.4, 7.2, 0x222233); B(hd, -3.8, 8.4, 3.4, 7.6, 3, 0.5, 0x111120); B(hd, -1.2, 9.4, 3.7, 2.4, 2.4, 0.4, 0xffd23f); B(hd, -0.8, 14.8, -0.8, 1.6, 2.8, 1.6, 0xe63946); B(hd, -1.4, 17, -1.4, 2.8, 1.8, 2.8, 0xe63946);
  B(hd, -3.4, 3.8, 4, 2.4, 2.4, 0.5, 0xffffff); B(hd, 1, 3.8, 4, 2.4, 2.4, 0.5, 0xffffff); B(hd, -2.6, 4.2, 4.4, 1, 1.6, 0.3, 0x222222); B(hd, 1.6, 4.2, 4.4, 1, 1.6, 0.3, 0x222222);
  B(hd, -4.2, 1.6, 4, 2, 1.4, 0.4, 0xf29c8c); B(hd, 2.2, 1.6, 4, 2, 1.4, 0.4, 0xf29c8c); B(hd, -3.4, 1.2, 4.2, 6.8, 1, 0.5, 0x4a2b17); B(hd, -1.4, 0.2, 4.2, 2.8, 0.8, 0.4, 0xd9534f);
  const key = new THREE.Group(); key.position.set(0, 9 * V, -4.2 * V); g.add(key); B(key, -0.5, 0, -2, 1, 1, 2, 0xffd23f); B(key, -3, -1.5, -3.2, 6, 1.2, 1, 0xffd23f); B(key, -3, -2.7, -3.2, 1.2, 2.4, 1, 0xffd23f); B(key, 1.8, -2.7, -3.2, 1.2, 2.4, 1, 0xffd23f);
  g.userData.legs = legs; g.userData.key = key; return g;
}
function _seatChar(car, ch, s) {
  if (car.kid) car.b.remove(car.kid.root); ch.userData.legs.visible = false; ch.scale.setScalar(s || 0.62); ch.position.set(0, 6.4 * V, -2.4 * V); car.b.add(ch); car.char = ch;
}
function makeGorilla() {
  const g = new THREE.Group(), fur = 0x3b3b46, fur2 = 0x4d4d5a, face = 0x777789, dark = 0x2a2a33;
  B(g, -9, 0, -2, 6, 5, 8, fur); B(g, 3, 0, -2, 6, 5, 8, fur); B(g, -9.5, 0, 6, 7, 3, 4, dark); B(g, 2.5, 0, 6, 7, 3, 4, dark);
  B(g, -8, 4, -6, 16, 14, 12, fur); B(g, -5, 6, 5.8, 10, 9, 0.8, face); B(g, -1, 10, 6.6, 2, 2, 0.3, fur2); B(g, -2.4, 7, 6.6, 1.2, 1.2, 0.3, fur2); B(g, 1.2, 7, 6.6, 1.2, 1.2, 0.3, fur2);
  B(g, -10, 15, -5, 20, 5, 10, fur2);
  for (const s of [-1, 1]) { const x = s > 0 ? 8 : -14; B(g, x, 3, -3, 6, 14, 6, fur); B(g, x - 0.5, 0, -2, 7, 5, 9, dark); B(g, x + 0.5, 1, 7, 5, 3, 2, face); }
  B(g, 9, 0.6, 7, 2, 2.4, 5, 0xffd23f); B(g, 9.4, 2.6, 7.4, 1.4, 1.2, 3, 0xe9b800);
  const hd = new THREE.Group(); hd.position.y = 18 * V; g.add(hd); hd.rotation.x = 0.12;
  B(hd, -6, 0, -5, 12, 10, 10, fur); B(hd, -6.4, 7.5, -5.4, 12.8, 2.6, 8, fur2); B(hd, -3, 10, -4, 6, 3, 9, fur2); B(hd, -6.4, 7, 3.4, 12.8, 2, 2.6, dark);
  B(hd, -4.4, 0.4, 4.8, 8.8, 6.6, 1, face); B(hd, -2.8, 0.2, 5.6, 5.6, 3.4, 1, 0x8d8da0);
  B(hd, -4.4, 4.6, 5.6, 3, 2.4, 0.5, 0xffffff); B(hd, 1.4, 4.6, 5.6, 3, 2.4, 0.5, 0xffffff); B(hd, -3.2, 4.8, 6, 1.4, 1.8, 0.4, 0x111118); B(hd, 2, 4.8, 6, 1.4, 1.8, 0.4, 0x111118);
  B(hd, -2.2, 3, 6.4, 1, 0.8, 0.3, dark); B(hd, 1.2, 3, 6.4, 1, 0.8, 0.3, dark); B(hd, -2.6, 1.2, 6.4, 5.2, 0.8, 0.3, 0x4a1818); B(hd, -3.2, 1.8, 6.4, 0.8, 0.8, 0.3, 0x4a1818); B(hd, 2.4, 1.8, 6.4, 0.8, 0.8, 0.3, 0x4a1818);
  B(hd, -7.2, 2.4, -1.4, 1.4, 3, 2.6, face); B(hd, 5.8, 2.4, -1.4, 1.4, 3, 2.6, face);
  B(g, -4, 14.6, 5.8, 8, 1.6, 1.2, 0xe63946); B(g, -1, 13, 6.2, 2, 2.4, 1.2, 0xe63946);
  return g;
}

export function makeDuckie() {
  const g = new THREE.Group(), legs = new THREE.Group(); g.add(legs); const y = 0xffd23f, o = 0xff8c2e;
  B(legs, -3, 0, -1, 2.6, 2.4, 3, o); B(legs, 0.4, 0, -1, 2.6, 2.4, 3, o);
  B(g, -4.6, 2.4, -4, 9.2, 8, 8.4, y); B(g, -1.2, 5, -6.4, 2.4, 3, 2.6, y);
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 5 * V, 7 * V, 0); a.rotation.set(-0.3, 0, s * 0.7); g.add(a); B(a, -0.8, -5, -1.6, 1.6, 5, 3.2, y); }
  const hd = new THREE.Group(); hd.position.y = 10.4 * V; g.add(hd);
  B(hd, -4.2, 0, -3.8, 8.4, 7.2, 7.6, y); B(hd, -3, 1.4, 3.8, 6, 2, 3.2, o); B(hd, -3.4, 3.8, 3.8, 2.2, 2.2, 0.5, 0xffffff); B(hd, 1.2, 3.8, 3.8, 2.2, 2.2, 0.5, 0xffffff); B(hd, -2.8, 4.2, 4.3, 1, 1.4, 0.3, 0x222222); B(hd, 1.8, 4.2, 4.3, 1, 1.4, 0.3, 0x222222);
  B(hd, -2.6, 7.2, -0.6, 5.2, 1.2, 1.6, 0xe63946); B(hd, -0.6, 8.2, -0.2, 1.2, 1.2, 1.2, 0xe63946);
  g.userData.legs = legs; return g;
}

/* Dino drivers: shared cute body, themed parts per kind (trex, tric, stego, ptero) */
const DK = { trex: [0x58c26b, 0xe9f7c8, 0x3c9a4e], tric: [0x4da6ff, 0xe8f3ff, 0x2f78c8], stego: [0xff9a3c, 0xffeccc, 0xd9741a], ptero: [0xb388ff, 0xf1e7ff, 0x8a5fd6] };
export function makeDino(kind) {
  const [c, bel, dk] = DK[kind] || DK.trex, g = new THREE.Group(), legs = new THREE.Group(); g.add(legs);
  B(legs, -4, 0, -1, 3, 3, 3.4, dk); B(legs, 1, 0, -1, 3, 3, 3.4, dk);
  B(g, -4.6, 3, -4.4, 9.2, 7.6, 8.4, c); B(g, -3.4, 3.4, 3.8, 6.8, 6.4, 0.6, bel);
  B(g, -1.2, 4, -8.6, 2.4, 2.6, 4.4, c); B(g, -0.8, 4.6, -11.6, 1.6, 1.6, 3.4, c);            // tail
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 4.6 * V, 8 * V, 1 * V); a.rotation.set(-0.4, 0, s * 0.5); g.add(a); B(a, -0.8, -3, -0.8, 1.6, 3.2, 1.6, c); }
  if (kind === 'stego') for (let k = 0; k < 4; k++) B(g, -0.7, 10.6 - k * 0.2, -4 + k * 2.2, 1.4, 2.4 + (k % 2), 1.6, 0xffd23f);
  else if (kind !== 'ptero') for (let k = 0; k < 3; k++) B(g, -0.5, 10.6, -3.4 + k * 2.6, 1, 1.4, 1.4, dk);
  const hd = new THREE.Group(); hd.position.y = 9.6 * V; g.add(hd);
  B(hd, -4.4, 0, -3.8, 8.8, 7.6, 8, c); B(hd, -3.4, 0.6, 4.2, 6.8, 4.4, 3.4, kind === 'ptero' ? 0xffd23f : c);   // head + snout
  for (const s of [-1, 1]) { const x = s > 0 ? 1.2 : -3.4; B(hd, x, 4.2, 4, 2.2, 2.4, 0.6, 0xffffff); B(hd, x + (s > 0 ? 0.6 : 0.4), 4.6, 4.5, 1.2, 1.4, 0.3, 0x222222); B(hd, s > 0 ? 2.2 : -4.8, 2.2, 3.7, 1.6, 1.2, 0.3, 0xff8fa8); }
  if (kind === 'trex') { for (const x of [-2.6, -0.6, 1.4]) B(hd, x, 0.4, 7.6, 1.2, 1.2, 0.4, 0xffffff); }
  if (kind === 'tric') { B(hd, -0.6, 4.4, 7, 1.2, 3, 1.2, 0xfff1b0); for (const s of [-1, 1]) B(hd, s > 0 ? 3 : -4, 6.4, 3, 1.2, 3.4, 1.2, 0xfff1b0); B(hd, -5.4, 4, -2.6, 10.8, 5, 1.4, dk); }
  if (kind === 'stego') for (let k = 0; k < 3; k++) B(hd, -0.6, 7.6, -2 + k * 2.2, 1.2, 1.4 + (k === 1 ? 1 : 0), 1.2, 0xffd23f);
  if (kind === 'ptero') { B(hd, -0.8, 7.6, -5, 1.6, 2.2, 4.6, dk); B(hd, -0.8, 9.2, -8.4, 1.6, 1.4, 3.4, dk); }
  g.userData.legs = legs; g.userData.head = hd; return g;
}
export function makeBabyDino(k) {
  const g = new THREE.Group(), cols = [0x7fd36b, 0xffc84a, 0x6ec3ff, 0xff9ab8], c = cols[k % 4], legs = new THREE.Group(); g.add(legs);
  B(legs, -2.6, 0, -1, 2, 2, 2.4, 0x555566); B(legs, 0.6, 0, -1, 2, 2, 2.4, 0x555566);
  B(g, -3, 2, -3.2, 6, 5, 6.4, c); B(g, -2, 2.4, 3, 4, 3.6, 0.5, 0xfff6d6); B(g, -0.6, 3, -6.4, 1.2, 1.6, 3.4, c);
  const hd = new THREE.Group(); hd.position.y = 7 * V; g.add(hd); B(hd, -3.2, 0, -3, 6.4, 5.4, 6, c); B(hd, -2.2, 0.2, 3, 4.4, 3, 1.6, c);
  B(hd, -2.4, 3, 3, 1.6, 1.8, 0.5, 0xffffff); B(hd, 0.8, 3, 3, 1.6, 1.8, 0.5, 0xffffff); B(hd, -2, 3.3, 3.5, 0.8, 1, 0.3, 0x222222); B(hd, 1.2, 3.3, 3.5, 0.8, 1, 0.3, 0x222222);
  B(hd, -0.5, 5.2, -1, 1, 1.4, 1.6, 0xffd23f);
  g.userData.legs = legs; return g;
}
export function seatChar(car, ch, s) {
  if (car.kid) car.b.remove(car.kid.root); ch.userData.legs.visible = false; ch.scale.setScalar(s || 0.62); ch.position.set(0, 6.4 * V, -2.4 * V); car.b.add(ch); car.char = ch;
}
export { makeMonkey, makeClown, makeSoldier, makeGorilla };
