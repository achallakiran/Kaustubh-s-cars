// Race hazards (rolling balls), item boxes and the four items: Pillow Bomb, Jelly Drop, Sparkle Shield, Turbo Cola.
import * as T from '../voxel/toolkit.js';
import { Audio } from '../core/audio.js';
import { makeClown } from '../voxel/characters.js';
import { sampleAt, LAPLEN, startDist } from './track.js';
const THREE = window.THREE;
export const ITEMS = { bomb: ['💣', 'Pillow Bomb'], jelly: ['🍮', 'Jelly Drop'], shield: ['🛡️', 'Sparkle Shield'], cola: ['🥤', 'Turbo Cola'] };
const BALL_U = [0.06, 0.15, 0.34, 0.585, 0.73], POP_U = [0.105, 0.39, 0.555, 0.74], BOX_U = [0.07, 0.36, 0.58, 0.86];
const wrap = d => ((d % LAPLEN) + LAPLEN + LAPLEN / 2) % LAPLEN - LAPLEN / 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = w => { let t = 0; for (const k in w) t += w[k]; let r = Math.random() * t; for (const k in w) { r -= w[k]; if (r <= 0) return k; } return 'cola'; };
const WEIGHTS = [{ shield: 3, jelly: 3, cola: 1, bomb: 1 }, { bomb: 3, cola: 2, jelly: 2, shield: 1 }, { bomb: 3, cola: 2, jelly: 2, shield: 1 }, { cola: 4, bomb: 3, jelly: 1, shield: 1 }, { cola: 4, bomb: 3, jelly: 1, shield: 1 }];

export function createObjects({ root, cars, fx, latMax, itemEl }) {
  const objs = new THREE.Group(); root.add(objs);
  const at = (s, lat) => { const p = sampleAt(startDist + s); return { p, x: p.x + p.lx * lat, y: p.y, z: p.z + p.lz * lat }; };
  /* rolling balls */
  const balls = BALL_U.map((u, i) => { const g = new THREE.Group(); const cols = [0xff4d6d, 0x4da6ff, 0xffd23f, 0x7fd36b, 0xb388ff];
    T.SPH(g, 0, 0, 0, 1.3, cols[i % 5], { emissive: 0x220000 }); T.WB(g, -1.34, -0.2, -0.2, 2.68, 0.4, 0.4, 0xffffff); T.WB(g, -0.2, -1.34, -0.2, 0.4, 2.68, 0.4, 0xffffff); objs.add(g); g.traverse(m => m.castShadow = true);
    return { g, d: u * LAPLEN, ph: i * 1.7, sp: 0.55 + (i % 3) * 0.15, lat: 0 }; });
  /* item boxes: 5 across, respawn after 4 s */
  const boxes = []; BOX_U.forEach((u, k) => { for (let i = 0; i < 9; i++) { const g = new THREE.Group(); T.WB(g, -0.8, -0.8, -0.8, 1.6, 1.6, 1.6, 0xb388ff, { emissive: 0x3a1d80 }); T.WB(g, -0.3, 0.9, -0.3, 0.6, 0.6, 0.6, 0xffd23f, { emissive: 0x665200 }); objs.add(g); boxes.push({ g, d: u * LAPLEN, lat: (i - 4) * 2.9, t: 0 }); } });
  /* spring clowns: crouch on a spring, then boing across the road in a high arc */
  const pops = POP_U.map((u, i) => { const g = new THREE.Group(), spring = new THREE.Group(); g.add(spring);
    T.WB(spring, -1.4, 0, -1.4, 2.8, 0.5, 2.8, 0xe63946); for (let k = 0; k < 5; k++) T.WB(spring, -1.0, 0.5 + k * 0.42, -1.0, 2.0, 0.22, 2.0, k % 2 ? 0xcfd8dc : 0x90a4ae);
    const cl = makeClown(); cl.scale.setScalar(1.7); cl.userData.legs.visible = false; g.add(cl); objs.add(g);
    return { g, spring, cl, d: u * LAPLEN, per: 3.4, off: i * 0.9, side: i % 2 ? 1 : -1, lat: 0, h: 0, yy: 0 }; });
  const shots = [], puddles = [];
  const shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(2.2, 14, 10), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.35 }));
  cars.forEach(c => { const m = shieldMesh.clone(); m.visible = false; m.position.y = 1.1; c.mesh.g.add(m); c.shieldM = m; c.item = null; c.shield = 0; c.stun = 0; c.spinA = 0; });

  function hit(c, kind) {
    if (c.shield > 0 || c.stun > 0.6) return;
    c.stun = kind === 'jelly' ? 1.0 : 1.4; c.v = Math.min(c.v, 3); c.boostT = 0; c.vLat = 0;
    if (c.px) fx.emit(c.px, c.py + 1.4, c.pz, [0xffffff, 0xffd23f, 0xff4d6d], 12, 5, 4, 0.3, 0.6, 12);
    if (!c.ai) Audio.tone(160, 0.35, 'sawtooth', 0.3, 60);
  }
  function give(c, rank) { if (c.item) return; c.item = pick(WEIGHTS[Math.min(4, rank - 1)]); c.useT = 1 + Math.random() * 2.5; if (!c.ai) Audio.tone(700, 0.18, 'triangle', 0.35, 1100); }
  function use(c) {
    const k = c.item; if (!k) return; c.item = null;
    if (k === 'bomb') { const g = new THREE.Group(); T.SPH(g, 0, 0, 0, 0.9, 0xff8fb8, { emissive: 0x551133 }); T.SPH(g, 0, 0.9, 0, 0.25, 0xffd23f); objs.add(g); shots.push({ g, s: c.s + 3, lat: c.lat, v: Math.max(c.v, 8) + 14, life: 3.2, owner: c }); }
    else if (k === 'jelly') { const g = new THREE.Group(); T.WB(g, -1.3, 0, -1.3, 2.6, 0.7, 2.6, 0xa66cff, { emissive: 0x3a1d80 }); T.WB(g, -0.6, 0.7, -0.6, 1.2, 0.5, 1.2, 0xc9a5ff, { emissive: 0x3a1d80 }); objs.add(g); puddles.push({ g, s: c.s - 3.5, lat: c.lat, life: 16, owner: c }); }
    else if (k === 'shield') c.shield = 5;
    else if (k === 'cola') { c.boostT = Math.max(c.boostT, 2.4); }
    if (!c.ai) Audio.tone(k === 'cola' ? 330 : 520, 0.25, 'square', 0.3, k === 'cola' ? 700 : 260);
  }
  function update(dt, t, rankOf, racing) {
    for (const b of balls) { b.lat = Math.sin(t * b.sp + b.ph) * (latMax + 0.3); const a = at(b.d - startDist, b.lat); b.g.position.set(a.x, a.y + 1.3, a.z); b.g.rotation.z = -t * 3 * Math.sign(Math.cos(t * b.sp + b.ph) || 1); b.g.rotation.y = Math.atan2(a.p.tx, a.p.tz); }
    for (const q of pops) { const L = latMax * 0.6, ph = ((t + q.off) % q.per) / q.per, side0 = Math.floor((t + q.off) / q.per) % 2 ? 1 : -1; let from = side0 * L, to = -side0 * L, sq = 1;
      if (ph < 0.45) { q.lat = from; q.h = 0; sq = 1 - 0.4 * Math.sin(ph / 0.45 * Math.PI * (ph > 0.3 ? 1 : 0.5)) * (ph > 0.3 ? 1 : 0.4 + ph); if (ph < 0.3) sq = 1 - 0.18 * Math.sin(ph * 40) * (ph / 0.3); }
      else if (ph < 0.8) { const k = (ph - 0.45) / 0.35; q.lat = from + (to - from) * k; q.h = Math.sin(k * Math.PI) * 9; sq = 1.35; }
      else { q.lat = to; q.h = 0; sq = 1 - 0.3 * (1 - (ph - 0.8) / 0.2); }
      const a = at(q.d - startDist, q.lat); q.g.position.set(a.x, a.y + q.h, a.z); q.g.rotation.y = Math.atan2(a.p.tx, a.p.tz) + Math.PI; q.spring.scale.y = sq; q.cl.position.y = 0.5 + 2.1 * sq; q.warn = ph < 0.45 && ph > 0.2; q.air = q.h > 0.5; }
    for (const b of boxes) { if (b.t > 0) { b.t -= dt; b.g.visible = b.t <= 0; } const a = at(b.d - startDist, b.lat); b.g.position.set(a.x, a.y + 1.5 + Math.sin(t * 3 + b.lat) * 0.2, a.z); b.g.rotation.y = t * 2; }
    for (const c of cars) {
      c.shield = Math.max(0, c.shield - dt); c.shieldM.visible = c.shield > 0 && (c.shield > 1 || Math.floor(t * 8) % 2 === 0);
      if (!racing) continue;
      if (c.ai && c.item) { c.useT -= dt; if (c.useT <= 0) { let ok = true; if (c.item === 'bomb') ok = cars.some(o => o !== c && o.s > c.s && o.s - c.s < 40 && Math.abs(o.lat - c.lat) < 4); if (ok) use(c); else c.useT = 0.5; } }
      for (const b of balls) if (Math.abs(wrap(startDist + c.s - b.d)) < 1.7 && Math.abs(c.lat - b.lat) < 1.9 && c.yOff < 1.3 && c.stun <= 0) hit(c, 'ball');
      for (const q of pops) if (Math.abs(wrap(startDist + c.s - q.d)) < 2.0 && Math.abs(c.lat - q.lat) < 2.4 && c.yOff < 1.3 && q.h < 3.2 && c.stun <= 0) hit(c, 'clown');
      for (const b of boxes) if (b.t <= 0 && Math.abs(wrap(startDist + c.s - b.d)) < 1.8 && Math.abs(c.lat - b.lat) < 1.8) { b.t = 4; b.g.visible = false; give(c, rankOf(c)); if (c.px) fx.emit(c.px, c.py + 1.5, c.pz, [0xb388ff, 0xffd23f, 0xffffff], 10, 4, 3, 0.25, 0.5, 6); }
      for (const p of puddles) if (p.life > 0 && Math.abs(wrap(c.s - p.s)) < 2.0 && Math.abs(c.lat - p.lat) < 2.1 && c.yOff < 0.8 && c.stun <= 0) { hit(c, 'jelly'); p.life = Math.min(p.life, 0.01); }
    }
    for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.life -= dt; s.s += s.v * dt;
      let tg = null; for (const o of cars) if (o !== s.owner && o.s > s.s - 1 && o.s - s.s < 45 && (!tg || o.s < tg.s)) tg = o; if (tg) s.lat += clamp(tg.lat - s.lat, -1, 1) * 5 * dt;
      const a = at(s.s, s.lat); s.g.position.set(a.x, a.y + 1.1, a.z);
      let done = s.life <= 0; for (const o of cars) if (o !== s.owner && Math.abs(o.s - s.s) < 2.2 && Math.abs(o.lat - s.lat) < 1.8 && o.yOff < 1.6) { if (o.shield > 0) o.shield = 0; else hit(o, 'bomb'); done = true; fx.emit(a.x, a.y + 1, a.z, [0xff8fb8, 0xffffff], 14, 6, 4, 0.35, 0.6, 8); break; }
      if (done) { objs.remove(s.g); shots.splice(i, 1); } }
    for (let i = puddles.length - 1; i >= 0; i--) { const p = puddles[i]; p.life -= dt; const a = at(p.s, p.lat); p.g.position.set(a.x, a.y, a.z); p.g.rotation.y = Math.atan2(a.p.tx, a.p.tz); if (p.life <= 0) { objs.remove(p.g); puddles.splice(i, 1); } }
  }
  return { balls, pops, update, use, give, dispose() { root.remove(objs); } };
}
