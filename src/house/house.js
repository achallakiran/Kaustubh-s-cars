// Two-floor dollhouse hub: Kaustubh walks with the joystick, climbs the kitchen stairs, walks onto stage pads.
import * as T from '../voxel/toolkit.js';
import { Input } from '../core/input.js';
import { Audio } from '../core/audio.js';
import { Save } from '../core/save.js';
import { STAGES, MEDAL } from '../data/stages.js';
const THREE = window.THREE;
const FH = 6;            // floor height
const R = 0.9;           // walker radius
const ST = { x0: -18, x1: -15, z0: -8, z1: 8 };   // stairs corridor (west edge)
const G0 = [[-15, -8, 18, 8], [-8, 8, 4, 14]];    // ground: house + balcony   [x0,z0,x1,z1]
const G1 = [[-15, -8, 18, 8]];                    // upstairs
const inR = (rs, x, z, m = R) => rs.some(r => x >= r[0] + m * (r[0] > -15 || r[1] < 8 ? 0 : 0) && x <= r[2] && z >= r[1] && z <= r[3]);
const inRect = (r, x, z) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3];
const inStairs = (x, z) => x >= ST.x0 + 0.9 && x <= ST.x1 - 0.1 + 0.0 && z >= ST.z0 && z <= ST.z1;
const stairY = z => Math.max(0, Math.min(FH, FH / 14 * Math.ceil(Math.max(0, Math.min(14, 7 - z)))));

// [x0,z0,x1,z1] obstacles per level (partition walls leave 4-wide doorways)
const OB = [
  [[-6.3, -8, -5.7, -2.5], [-6.3, 2.5, -5.7, 8], [3.7, -8, 4.3, -2.5], [3.7, 2.5, 4.3, 8],           // partitions
   [-14.8, -8, -7.2, -6.2], [-13, -7, -9, -4.3] /*fridge*/, [-12, 0.8, -8, 4.2] /*table*/,
   [-4.2, 3.4, 2.2, 5.6] /*sofa*/, [-4, -8, 1.5, -6] /*tv console*/, [6, -8, 10, -5.2] /*gorilla*/, [12, -8, 16, -5.2] /*dino*/, [10, 2.5, 16.5, 6.5] /*track*/],
  [[-2.3, -8, -1.7, -2.5], [-2.3, 2.5, -1.7, 8], [7.7, -8, 8.3, -2.5], [7.7, 2.5, 8.3, 8],
   [-12.4, -8, -7.6, -4.6] /*bed*/, [-13, 4.2, -9.6, 8] /*wardrobe*/, [-6, -8, -3, -6.6] /*shelf*/, [2, -8, 6, -6] /*desk*/, [9, -8, 12, -6.5] /*attic door frame*/]
];
// pads: id, label, x, z, level, kind
const PADS_ALL = [
  { id: 'toy', x: 8, z: -2.2, lv: 0, kind: 'stage' }, { id: 'dino', x: 14, z: -2.2, lv: 0, kind: 'stage' },
  { id: 'hot', x: 13, z: 0.4, lv: 0, kind: 'stage' },
  { id: 'fridge', x: -11, z: -2.6, lv: 0, kind: 'stage' }, { id: 'gadgets', x: -1.2, z: -4, lv: 0, kind: 'stage' },
  { id: 'sofa', x: -1, z: 1.4, lv: 0, kind: 'stage' }, { id: 'garden', x: -2, z: 11, lv: 0, kind: 'stage' },
  { id: 'toybox', x: -6.6, z: -3.8, lv: 1, kind: 'menu', name: 'Toy Box', color: 0xff9a3c, msg: 'Toy Box (your cars) opens in a later update!' },
  { id: 'wardrobe', x: -11.5, z: 3, lv: 1, kind: 'menu', name: 'Wardrobe', color: 0x7b4fd0, msg: 'Wardrobe (costumes) opens in a later update!' },
  { id: 'trophy', x: -4.5, z: -5, lv: 1, kind: 'menu', name: 'Trophy Shelf', color: 0xf6c21c, msg: 'Your medals will shine here!' },
  { id: 'library', x: 4, z: 0, lv: 1, kind: 'stage' },
];

// Stage touch-zones are switched on per stage when that stage is built (M2+). No labels or circles in the house.
const ACTIVE = new Set([]);
const PADS = PADS_ALL.filter(p => ACTIVE.has(p.id));

export function createHouse(ctx) {
  const { scene, camera, ui, go, toast } = ctx; const root = new THREE.Group(); scene.add(root);
  scene.background = new THREE.Color(0xc9b6f2);
  T.lights(scene, { sky: 0xfff4ff, ground: 0x9a80c0, hemi: 0.5, amb: 0.12, sunI: 0.62, pos: [-14, 30, 20], ext: 34, map: 2048 });
  const W = (x0, y0, z0, x1, y1, z1, c, o) => T.WB(root, (x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c, o);
  const up = new THREE.Group(); root.add(up);              // everything upstairs (hidden while on the ground floor)
  const WU = (x0, y0, z0, x1, y1, z1, c, o) => T.WB(up, (x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c, o);
  // ground floor slabs
  W(-18, -0.6, -8, 18, 0, 8, 0xf0dcb8); W(-8, -0.6, 8, 4, 0, 14, 0xc9a06a);
  W(-15, -0.6, -8, -6, 0.02, 8, 0xfff3d9); W(-6, -0.6, -8, 4, 0.025, 8, 0xd9a86c); W(4, -0.6, -8, 18, 0.03, 8, 0x8fc3ff);
  W(-18, -0.1, -7, -15, 0.0, 8, 0xe8d6ff);
  // checker kitchen
  for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) W(-15 + i * 1.8 + .01, 0.02, -8 + j * 2 + .01, -15 + i * 1.8 + 1.79, 0.045, -6 + j * 2 - .01, 0xffffff);
  // back + left walls (both levels), low partitions
  W(-18.4, 0, -8.4, 18.4, FH, -8, 0xfbeedb); W(-18.4, 0, -8, -18, FH, 8, 0xf1dfc8);
  W(-18.5, FH - 0.2, -8.5, 18.5, FH, -7.9, 0xd9b98a);
  const part = (x, a, b) => { W(x - .3, 0, a, x + .3, 3, b, 0xf7d9a8); };
  part(-6, -8, -2.5); part(-6, 2.5, 8); part(4, -8, -2.5); part(4, 2.5, 8);
  // balcony rail
  W(-8, 0, 13.7, 4, 1.2, 14, 0x9b6b3c); W(-8, 0, 8, -7.7, 1.2, 14, 0x9b6b3c); W(3.7, 0, 8, 4, 1.2, 14, 0x9b6b3c);
  // stairs (west corridor)
  for (let i = 0; i < 14; i++) W(-17.97 + i * 0.001, 0.02, 7 - (i + 1) + 0.002, -15.03 - i * 0.001, FH * (i + 1) / 14 - 0.01 * (i % 2), 7 - i - 0.002, i % 2 ? 0xd6b88c : 0xe6cba0);
  W(-15.25, 0, -7, -15.08, FH, 7, 0xf3d5ff);
  // upstairs
  WU(-15, FH - 0.6, -8, 18, FH, 8, 0xe8d6ff); WU(-18, FH - 0.6, -8, -15, FH - 0.01, -7, 0xe8d6ff);
  WU(-15, FH + 0.0, -8, -2, FH + 0.04, 8, 0xe6d1ff); WU(-2, FH, -8, 8, FH + 0.04, 8, 0xc9d3dd); WU(8, FH, -8, 18, FH + 0.04, 8, 0x55556a);
  WU(-18.4, FH, -8.4, 18.4, FH * 2, -8, 0xd9c8f5); WU(-18.4, FH, -8, -18, FH * 2, 8, 0xcbb8ee); WU(-18.5, FH * 2 - 0.2, -8.5, 18.5, FH * 2, -7.9, 0xb69be6);
  const partU = (x, a, b) => WU(x - .3, FH, a, x + .3, FH + 3, b, 0xcdb4f0);
  partU(-2, -8, -2.5); partU(-2, 2.5, 8); partU(8, -8, -2.5); partU(8, 2.5, 8);
  W(-15.25, FH, -7, -15.08, FH + 1.2, 7, 0xf3d5ff);
  // ---- furniture (ground)
  W(-14.8, 0, -8, -7.2, 2.6, -6.2, 0xe8f0f8); W(-14.8, 2.6, -8, -7.2, 2.9, -6.2, 0x7a8fa6);                 // counter
  W(-13, 0, -7, -9, 6, -4.3, 0xf4f8ff); W(-13, 3.2, -4.3, -9, 3.4, -4.25, 0x9fb4c8); W(-12.6, 4, -4.3, -12.3, 5.4, -4.2, 0x9fb4c8); // fridge
  W(-12, 0, 0.8, -8, 1.5, 4.2, 0xff8f6b); [[-12, .8], [-8.5, .8], [-12, 3.7], [-8.5, 3.7]].forEach(p => W(p[0], 0, p[1], p[0] + .5, 1.5, p[1] + .5, 0xc9674a));
  W(-4.2, 0, 3.4, 2.2, 1.4, 5.6, 0xff5d73); W(-4.2, 1.4, 5.1, 2.2, 3.1, 5.6, 0xff7b8d); W(-4.5, 0, 3.4, -4.2, 2.2, 5.6, 0xe84a63); W(2.2, 0, 3.4, 2.5, 2.2, 5.6, 0xe84a63); // sofa
  W(-4, 0, -8, 1.5, 1.4, -6, 0x6b4a2f); W(-3.4, 1.4, -7.8, 0.9, 4.6, -7.4, 0x20202c); W(-3.1, 1.7, -7.4, 0.6, 4.3, -7.36, 0x4db6ff, { emissive: 0x2277cc });
  const rob = new THREE.Group(); root.add(rob); rob.position.set(-1.25, 4.6, -7.4); T.WB(rob, 0, 0, 0, 1.4, 1.1, 1.1, 0xc0c6d4); T.WB(rob, -.3, .45, .56, .25, .25, .1, 0x66ff99, { emissive: 0x22aa55 }); T.WB(rob, .3, .45, .56, .25, .25, .1, 0x66ff99, { emissive: 0x22aa55 }); T.WB(rob, 0, 1.1, 0, .12, .5, .12, 0x888888); T.WB(rob, 0, 1.65, 0, .3, .3, .3, 0xff4d4d, { emissive: 0xaa2222 }); T.WB(rob, 0, 1.15, 0, 1.2, .25, 1.0, 0xffd23f);
  // toy room: gorilla, dino, track
  const gor = new THREE.Group(); root.add(gor); gor.position.set(8, 0, -6.6);
  T.WB(gor, 0, 0, 0, 3.6, 3, 2.4, 0x6b4a32); T.WB(gor, 0, 3, 0.2, 2.2, 1.8, 1.8, 0x7a5638); T.WB(gor, 0, 3.4, 1.15, 1.4, 0.8, 0.3, 0xe8c9a0); T.WB(gor, -.5, 4, 1.1, .3, .3, .2, 0x111111); T.WB(gor, .5, 4, 1.1, .3, .3, .2, 0x111111); T.WB(gor, -2.3, .4, 0, 1, 2.6, 1.2, 0x6b4a32); T.WB(gor, 2.3, .4, 0, 1, 2.6, 1.2, 0x6b4a32);
  const din = new THREE.Group(); root.add(din); din.position.set(14, 0, -6.6); T.WB(din, 0, 0, 0, 3.4, 2.6, 2, 0x58c26b); T.WB(din, 1.8, 1.6, 0, 1.8, 2.2, 1.6, 0x6ad87d); T.WB(din, 2.4, 3.2, 0.95, .35, .35, .2, 0x111111); T.WB(din, -2.4, 0.5, 0, 1.6, .9, .9, 0x58c26b); for (let i = 0; i < 4; i++) T.WB(din, -1.2 + i * .8, 2.6, 0, .5, .6, .4, 0xffd23f);
  W(10, 0, 2.5, 16.5, 0.35, 6.5, 0xff8c2e); W(11, 0.35, 3.2, 15.5, 0.5, 5.8, 0x333344); for (let i = 0; i < 6; i++) W(11 + i * .85, 0.5, 4.3, 11.4 + i * .85, 0.52, 4.7, 0xffffff);
  // balcony plants + toy rug
  W(-7.4, 0, 12.2, -6, 1.4, 13.6, 0x7fd36b); W(2, 0, 12.2, 3.4, 1.8, 13.6, 0x58c26b); 
  // ---- furniture (upstairs)
  WU(-12.4, FH, -8, -7.6, FH + 1.3, -4.6, 0x4da6ff); WU(-12.4, FH + 1.3, -8, -7.6, FH + 1.7, -6.5, 0xffffff); WU(-12.4, FH + 1.3, -6.5, -7.6, FH + 1.9, -4.6, 0xffd23f);
  WU(-13, FH, 4.2, -9.6, FH + 4.2, 8, 0xc58a52); WU(-13, FH + 1, 4.1, -11.4, FH + 4, 4.2, 0xa86f38);
  WU(-6, FH, -8, -3, FH + 1.5, -6.6, 0xf6c21c); WU(-5.8, FH + 1.5, -7.8, -3.2, FH + 2.2, -7.2, 0xffd23f); WU(-5.4, FH + 2.6, -7.9, -3.6, FH + 3.2, -7.4, 0xffffff);
  WU(2, FH, -8, 6, FH + 1.6, -6, 0x9a6b3c); WU(-1.6, FH, -8, 1, FH + 5, -7, 0x7a5030); WU(6.5, FH, -8, 7.6, FH + 5, -7, 0x7a5030); for (let i = 0; i < 6; i++) WU(-1.4, FH + 0.8 + i * .75, -7.1, .8, FH + 1.3 + i * .75, -6.9, [0xff5d73, 0x4da6ff, 0xffd23f, 0x7fd36b][i % 4]);
  WU(9, FH, -8, 12, FH + 4.8, -6.5, 0x3a3a4c); WU(9.4, FH + .4, -6.7, 11.6, FH + 4.4, -6.5, 0x20202c); WU(10.3, FH + 2, -6.45, 10.7, FH + 2.6, -6.3, 0xffd23f);
  WU(3, FH, 2, 5, FH + 0.1, 4, 0x8899aa);
  { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#c4161c'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#fff'; x.lineWidth = 8; x.strokeRect(8, 8, 240, 112);
    x.fillStyle = '#fff'; x.font = '900 54px Arial Rounded MT Bold, Trebuchet MS, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('STAY', 128, 42); x.fillText('OUT!', 128, 90);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.85), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })); sg.position.set(10.5, FH + 3.3, -6.47); up.add(sg); }
  WU(9.2, FH, -6.55, 11.8, FH + 4.6, -6.5, 0x000000); WU(11.0, FH + 1.9, -6.5, 11.3, FH + 2.2, -6.4, 0x888888);
  // pads
  const padObjs = PADS.map(p => {
    const S = STAGES[p.id]; p.name = p.name || S.name; p.color = p.color || S.color;
    const g = new THREE.Group(); g.position.set(p.x, (p.lv ? FH : 0) + 0.06, p.z); (p.lv ? up : root).add(g);
    const open = p.kind === 'stage' && S.open, col = open ? p.color : (p.kind === 'menu' ? p.color : 0x777788);
    const d = T.CYL(g, 0, 0.02, 0, 1.9, 1.9, 0.14, col, 24, { emissive: open || p.kind === 'menu' ? new THREE.Color(col).multiplyScalar(0.35).getHex() : 0 });
    T.CYL(g, 0, 0.12, 0, 1.3, 1.3, 0.05, 0xffffff, 24);
    const lab = T.label(p.name + (open || p.kind === 'menu' ? '' : p.kind === 'locked' ? ' 🔒' : ' (soon)'), '#' + new THREE.Color(col).getHexString(), 0.9); lab.position.y = 3.6; g.add(lab);
    return { p, g, lab };
  });
  // kid + zoomy
  const kid = T.makeKid(); root.add(kid.root);
  const car = T.makeCar(Save.data.car || 'zoomy'); root.add(car.g); car.g.scale.setScalar(0.62);
  const S = { x: -8, z: 1, y: FH, state: 'G1', face: 0, t: 0, walk: 0 };
    // card
  const card = document.createElement('div'); card.className = 'padcard'; card.style.display = 'none'; ui.appendChild(card);
  const hud = document.createElement('div'); hud.className = 'where'; ui.appendChild(hud);
  const bt = document.createElement('button'); bt.className = 'backbtn'; bt.textContent = 'TITLE'; bt.onclick = () => { Audio.back(); go('title'); }; ui.appendChild(bt);
  let near = null, cardKey = '';
  card.onclick = e => { if (e.target.closest('button') && near) activate(near); };
  function activate(p) {
    Audio.pop();
    if (p.kind === 'stage' && STAGES[p.id].open) go('stage:' + p.id);
    else if (p.kind === 'stage') toast(STAGES[p.id].name + ' opens in a later update!');
    else toast(p.msg);
  }
  function stateOf(nx, nz) {   // returns new state or null when blocked
    const s = S.state;
    if (s === 'G0') {
      if (G0.some(r => inRect(r, nx, nz))) return 'G0';
      if (nx >= ST.x0 + R && nx <= ST.x1 && nz >= 7 && nz <= ST.z1) return 'G0';
      if (nx >= ST.x0 + R && nx <= ST.x1 && nz < 7 && nz >= ST.z0 && inStairs(S.x, S.z) ) return 'S';
      if (nx >= ST.x0 + R && nx <= ST.x1 && nz < 7 && nz >= ST.z0 && S.x <= ST.x1 && S.z >= 7) return 'S';
      return null;
    }
    if (s === 'G1') {
      if (G1.some(r => inRect(r, nx, nz))) return 'G1';
      if (nx >= ST.x0 + R && nx <= ST.x1 && nz <= -7 && nz >= ST.z0) return 'G1';
      if (nx >= ST.x0 + R && nx <= ST.x1 && nz > -7 && nz <= ST.z1 && S.x <= ST.x1 && S.z <= -7) return 'S';
      return null;
    }
    if (nx < ST.x0 + R || nx > ST.x1 - 0.1 || nz < ST.z0 || nz > ST.z1) return null;
    return nz >= 7 ? 'G0' : nz <= -7 ? 'G1' : 'S';
  }
  function collide(x, z, lv) {
    for (const o of OB[lv]) { const cx = Math.max(o[0], Math.min(x, o[2])), cz = Math.max(o[1], Math.min(z, o[3])); const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
      if (d < R * 0.8) { if (d > 1e-4) { x = cx + dx / d * R * 0.8; z = cz + dz / d * R * 0.8; } else x += R; } }
    return [x, z];
  }
  const camT = new THREE.Vector3(S.x, FH, S.z); camera.position.set(S.x, FH + 13, S.z + 15);
  return {
    update(dt) {
      S.t += dt; const sp = 7.2;
      let mx = Input.ax * sp * dt, mz = Input.ay * sp * dt;
      if (S.state === 'S') { mx = 0; }  // stairs: only north/south
      const lv = S.state === 'G0' ? 0 : S.state === 'G1' ? 1 : (S.y > FH / 2 ? 1 : 0);
      for (const [ax, az] of [[mx, 0], [0, mz]]) {
        if (!ax && !az) continue; let nx = S.x + ax, nz = S.z + az; const ns = stateOf(nx, nz);
        if (ns) { if (ns !== 'S') [nx, nz] = collide(nx, nz, ns === 'G0' ? 0 : 1); if (stateOf(nx, nz)) { S.x = nx; S.z = nz; S.state = stateOf(nx, nz); } }
      }
      const ty = S.state === 'G0' ? 0 : S.state === 'G1' ? FH : stairY(S.z); S.y += (ty - S.y) * Math.min(1, dt * 22); if (Math.abs(ty - S.y) < 0.003) S.y = ty;
      const m = Math.hypot(Input.ax, Input.ay);
      if (m > 0.12) { const tgt = Math.atan2(Input.ax, Input.ay); S.face = T.turnTo(S.face, tgt, dt * 14); S.walk += dt * 11 * m; }
      else S.walk *= 0.85;
      kid.root.position.set(S.x, S.y, S.z); kid.root.rotation.y = S.face;
      const sw = Math.sin(S.walk) * 0.8 * Math.min(1, m * 1.5 + 0.0); kid.legs[0].rotation.x = sw; kid.legs[1].rotation.x = -sw; 
      kid.root.position.y += Math.abs(Math.sin(S.walk)) * 0.07 * Math.min(1, m * 2);
      // Kaustubh holds Zoomy in his hand; wheels spin while he walks
      kid.root.updateMatrixWorld(true);
      T.holdPose(kid, car, -0.15, 2.0, 0.85 + Math.sin(S.walk * 2) * 0.04 * Math.min(1, m * 2), 0.2);
      kid.legs[0].rotation.x = sw; kid.legs[1].rotation.x = -sw; T.spinWheels(car, m * dt * 14);
      car.g.rotation.z = Math.sin(S.walk) * 0.06 * Math.min(1, m * 2);
      // cutaway + camera
      up.visible = !(S.state === 'G0' || (S.state === 'S' && S.y < FH * 0.45));
      for (const o of padObjs) o.lab.visible = o.p.lv ? up.visible : !up.visible || S.state === 'G0';
      camT.x += (S.x - camT.x) * Math.min(1, dt * 5); camT.y += (S.y - camT.y) * Math.min(1, dt * 4); camT.z += (S.z - camT.z) * Math.min(1, dt * 5);
      camera.position.set(camT.x, camT.y + 17, camT.z + 20); camera.lookAt(camT.x, camT.y + 1.5, camT.z - 1.5);
      // pads
      near = null; const lvl = S.state === 'G0' ? 0 : S.state === 'G1' ? 1 : -1;
      for (const o of padObjs) { const p = o.p, d = Math.hypot(S.x - p.x, S.z - p.z); o.g.scale.setScalar(1 + (d < 2.4 ? 0.12 + Math.sin(S.t * 6) * 0.04 : 0)); o.lab.position.y = 3.6 + Math.sin(S.t * 2 + p.x) * 0.15; if (p.lv === lvl && d < 2.2) near = p; }
      const key = near ? near.id : ''; if (key !== cardKey) { cardKey = key; if (near) { const S2 = STAGES[near.id], sd = Save.data.stages[near.id] || {};
          const isStage = near.kind === 'stage', open = isStage && S2.open;
          card.innerHTML = `<div class="ct">${near.name}</div><div class="cs">${isStage ? S2.room + (open ? ' · Medal: ' + MEDAL[sd.medal || 0] + ' · Best: ' + (sd.bestTime ? sd.bestTime.toFixed(1) + 's' : '--') : ' · coming soon') : near.kind === 'locked' ? 'Locked' : 'Tap to open'}</div><button class="cg" style="background:${open ? '#2ecc71' : '#8e8aa8'}">${open ? 'RACE!' : isStage ? 'PEEK' : near.kind === 'locked' ? 'TRY DOOR' : 'OPEN'}</button>`; card.style.display = 'flex'; Audio.click(); } else card.style.display = 'none'; }
      if (near && (Input.pressed.use || Input.pressed.jump)) activate(near);
      hud.textContent = S.state === 'S' ? 'Stairs' : (lvl === 0 ? 'Downstairs' : 'Upstairs');
      this.dbg = S;
    },
    destroy() { scene.remove(root); }
  };
}
