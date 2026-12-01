// Grandstands full of cheering toy spectators, plus scattered playroom decorations around the track.
import * as T from '../voxel/toolkit.js';
import { TABLE, TW } from '../race/track.js';
const THREE = window.THREE;
const { WB, CYL, SPH } = T;
let seed = 1234567; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const PAL = [0xc98a4b, 0xf5f0e6, 0xffd23f, 0xb8c4cc, 0x7fd36b, 0xff9aa8, 0x7fc4ff, 0xb388ff];

export function buildCrowd(g, keepOut, opt = {}) {
  const BX = opt.bx || 126, BZ = opt.bz || 82;
  const spots = []; for (let i = 0; i < TABLE.length; i += 4) spots.push(TABLE[i]);
  const clear = (x, z, m) => { for (const p of spots) if (Math.hypot(p.x - x, p.z - z) < TW / 2 + m) return false; return true; };
  const free = (x, z, m) => clear(x, z, m) && Math.abs(x) < BX && Math.abs(z) < BZ && keepOut.every(k => Math.hypot(x - k[0], z - k[1]) > k[2]);
  /* ---- stands ---- */
  const stands = [];
  for (let i = 0; i < TABLE.length && stands.length < 12; i += 26) for (const side of [1, -1]) {
    const p = TABLE[i], cx = p.x + p.lx * side * (TW / 2 + 12), cz = p.z + p.lz * side * (TW / 2 + 12), dx = -side * p.lx, dz = -side * p.lz, th = Math.atan2(dx, dz);
    const ax = Math.cos(th), az = -Math.sin(th); let ok = stands.every(s => Math.hypot(s.x - cx, s.z - cz) > 33);
    for (const [u, w] of [[-14, -6], [14, -6], [-14, 6], [14, 6], [0, -6], [0, 6]]) { if (!ok) break; if (!free(cx + ax * u + dx * w, cz + az * u + dz * w, 5.5)) ok = false; }
    if (ok) stands.push({ x: cx, z: cz, th, dx, dz, ax, az });
  }
  const BASE = [0xff8fb8, 0xffd23f, 0x4da6ff, 0x7fd36b];
  const folks = [];
  for (const s of stands) {
    const st = new THREE.Group(); st.position.set(s.x, 0, s.z); st.rotation.y = s.th; g.add(st);
    for (let k = 0; k < 3; k++) WB(st, 0, 0, 3 - k * 3, 28, 1.7 + k * 1.7, 3, BASE[k % 4]);
    WB(st, -14.4, 0, -4.6, 0.8, 11, 0.8, 0xe8d3a8); WB(st, 13.6, 0, -4.6, 0.8, 11, 0.8, 0xe8d3a8); WB(st, -14.4, 0, 5.2, 0.8, 8.5, 0.8, 0xe8d3a8); WB(st, 13.6, 0, 5.2, 0.8, 8.5, 0.8, 0xe8d3a8);
    for (let j = 0; j < 14; j++) { const w = WB(st, -13.4 + j * 2.06, 8.4, 0.4, 2.06, 0.3, 10.8, j % 2 ? 0xffffff : 0xe63946); w.rotation.x = 0.18; }
    for (let j = 0; j < 14; j++) { const f = WB(st, -14 + j * 2.0, 8.0, 5.4, 0.9, 0.9, 0.15, [0xff4d6d, 0xffd23f, 0x4da6ff, 0x7fd36b][j % 4]); f.rotation.z = Math.PI / 4; }
    WB(st, 0, 4.9, 5.5, 20, 3, 0.3, 0x3a1d80); [[-7.5, 0xff4d6d, 'G'], [-4.5, 0xffd23f, 'O'], [3, 0x4da6ff, 'G'], [6, 0x7fd36b, 'O']].forEach(q => T.abc(st, q[0], 5.1, 5.7, 2.4, q[1], q[2], 0));
    for (let k = 0; k < 3; k++) for (let j = -12.5; j <= 12.5; j += 1.55) { const top = 1.7 + k * 1.7; folks.push({ x: s.x + s.ax * (j + (rnd() - .5) * 0.3) + s.dx * (3 - k * 3 - 0.2 + (rnd() - .5) * 0.4), z: s.z + s.az * (j + (rnd() - .5) * 0.3) + s.dz * (3 - k * 3 - 0.2 + (rnd() - .5) * 0.4), y: top, th: s.th, ph: rnd() * 6.28, sp: 3 + rnd() * 3, c: PAL[(rnd() * PAL.length) | 0], c2: PAL[(rnd() * PAL.length) | 0], acc: (rnd() * 3) | 0 }); }
  }
  /* ---- crowd: five instanced parts, animated by hand ---- */
  const N = folks.length, white = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const mkI = (w, h, d, cy) => { const geo = new THREE.BoxGeometry(w, h, d); if (cy) geo.translate(0, cy, 0); const m = new THREE.InstancedMesh(geo, white, N); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; g.add(m); return m; };
  const body = mkI(0.95, 1.05, 0.7, 0.52), head = mkI(0.85, 0.75, 0.75, 0.37), eyes = mkI(0.62, 0.14, 0.06, 0), acc = mkI(0.95, 0.34, 0.6, 0.17), armL = mkI(0.26, 0.85, 0.26, 0.42), armR = mkI(0.26, 0.85, 0.26, 0.42);
  const col = new THREE.Color(); folks.forEach((f, i) => { body.setColorAt(i, col.setHex(f.c)); head.setColorAt(i, col.setHex(f.c)); eyes.setColorAt(i, col.setHex(0x1a1a2e)); acc.setColorAt(i, col.setHex(f.c2)); armL.setColorAt(i, col.setHex(f.c)); armR.setColorAt(i, col.setHex(f.c)); });
  const d = new THREE.Object3D(), tmp = new THREE.Matrix4(), root = new THREE.Matrix4(), loc = new THREE.Matrix4();
  let frame = 0;
  function update(t, player) {
    frame++; const hype = 0.45 + Math.min(1, Math.max(0, (player.v - 6) / 10)) * 0.55 + (player.boostT > 0 ? 0.3 : 0);
    for (let i = (frame & 1); i < N; i += 2) {
      const f = folks[i], w = Math.sin(t * f.sp + f.ph), jump = Math.max(0, w) * 0.55 * hype;
      d.position.set(f.x, f.y + jump, f.z); d.rotation.set(0, f.th, 0); d.scale.set(1, 1 + 0.06 * (1 - Math.abs(w)), 1); d.updateMatrix(); root.copy(d.matrix);
      body.setMatrixAt(i, root);
      loc.makeTranslation(0, 1.05, 0); head.setMatrixAt(i, tmp.multiplyMatrices(root, loc)); loc.makeTranslation(0, 1.3, 0.38); eyes.setMatrixAt(i, tmp.multiplyMatrices(root, loc));
      loc.makeTranslation(0, f.acc === 0 ? 1.75 : f.acc === 1 ? 1.78 : 1.72); acc.setMatrixAt(i, tmp.multiplyMatrices(root, loc));
      const up = 2.5 + Math.sin(t * f.sp * 1.7 + f.ph) * 0.5 * hype;
      d.position.set(0, 0.9, 0); d.rotation.set(0, 0, -up); d.updateMatrix(); loc.makeTranslation(-0.6, 0, 0); loc.multiply(d.matrix); armL.setMatrixAt(i, tmp.multiplyMatrices(root, loc));
      d.rotation.set(0, 0, up); d.updateMatrix(); loc.makeTranslation(0.6, 0, 0); loc.multiply(d.matrix); armR.setMatrixAt(i, tmp.multiplyMatrices(root, loc));
    }
    for (const m of [body, head, eyes, acc, armL, armR]) m.instanceMatrix.needsUpdate = true;
  }
  update(0, { v: 0, boostT: 0 }); update(0, { v: 0, boostT: 0 });
  /* ---- decorations in the open floor ---- */
  const used = stands.map(s => [s.x, s.z, 16]); let placed = 0;
  for (let tries = 0; tries < 500 && placed < (opt.decor === false ? 0 : 46); tries++) {
    const x = (rnd() - 0.5) * 250, z = (rnd() - 0.5) * 164; if (!free(x, z, 8) || used.some(u => Math.hypot(u[0] - x, u[1] - z) < u[2])) continue;
    const kind = (rnd() * 6) | 0, c = PAL[(rnd() * PAL.length) | 0], s = 1 + rnd() * 1.6; placed++; used.push([x, z, 6 * s]);
    if (kind === 0) { const n = 2 + ((rnd() * 3) | 0); for (let k = 0; k < n; k++) T.abc(g, x - 1.5 * s / 2 + (k % 2) * 0.5, k * 3 * s, z - 1.5 * s / 2, 3 * s, PAL[(k + placed) % PAL.length], 'ABCDEFGH'[(k * 3 + placed) % 8], k * 0.4); }
    else if (kind === 1) { for (let k = 0; k < 3; k++) { const h = (7 + k * 2) * s * 0.7, cc = PAL[(k + placed) % PAL.length]; CYL(g, x + k * 1.9 * s, 0, z + (k % 2) * 1.2, 0.8 * s, 0.8 * s, h, cc, 10); CYL(g, x + k * 1.9 * s, h, z + (k % 2) * 1.2, 0.01, 0.8 * s, 1.3 * s, cc, 10); CYL(g, x + k * 1.9 * s, h - 0.5, z + (k % 2) * 1.2, 0.84 * s, 0.84 * s, 0.4, 0xffffff, 10); } }
    else if (kind === 2) { CYL(g, x, 0, z, 0.22 * s, 0.22 * s, 5 * s, 0xffffff, 6); const lp = SPH(g, x, 5.6 * s, z, 1.9 * s, c, { emissive: 0x222222 }, 14, 10); lp.scale.set(1, 1, 0.35); }
    else if (kind === 3) { for (let k = 0; k < 4; k++) CYL(g, x, k * 1.5 * s, z, (2.6 - k * 0.6) * s, (3 - k * 0.6) * s, 1.5 * s, k % 2 ? 0x7fd36b : 0x4fae5a, 10); }
    else if (kind === 4) T.teddy(g, x, z, 2.4 * s, rnd() * 6.28);
    else T.balloons(g, x, z, 5 + rnd() * 3);
  }
  return { update, stands: stands.length, decor: placed };
}
