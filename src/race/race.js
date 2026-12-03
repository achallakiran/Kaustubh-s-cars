// Race core (first slice): arcade lane physics on the track spline, AI rivals, countdown, laps, chase camera, HUD, results.
import * as T from '../voxel/toolkit.js';
import { Input, bindPad } from '../core/input.js';
import { Audio } from '../core/audio.js';
import { Save } from '../core/save.js';
import { makeStego, makeRex } from '../voxel/dinos.js';
import { makeGP, TEAMS } from '../voxel/gpcars.js';
import { sampleAt, LAPLEN, TABLE, TW, GAPS, zoneAt, hasRoad, startDist, BOOST_PADS, setTrack, FRAMED, SPANS } from './track.js';
import { buildLoopStage } from '../stages/loop.js';
import { makeMonkey, makeClown, makeSoldier, makeDuckie, makeDino, seatChar } from '../voxel/characters.js';
import { createObjects, ITEMS } from './items.js';
import { buildToyStage } from '../stages/toy.js';
import { buildDinoStage } from '../stages/dino.js';
import { buildGadgetStage } from '../stages/gadgets.js';
import { makeBot } from '../voxel/gadgetbots.js';
import { buildSofaStage } from '../stages/sofa.js';
import { makeSofaChar } from '../voxel/sofabots.js';
import { buildFridgeStage } from '../stages/fridge.js';
import { makeProduce } from '../voxel/produce.js';
const THREE = window.THREE;
let LAPS = 4; const VLOOP = 8.8, LAT_MAX = TW / 2 - 1.25, GRAV = 32, CAR_SCALE = 1.5;
const DRIVER = { monkey: [makeMonkey, 0.66], clown: [makeClown, 0.6], soldier: [makeSoldier, 0.62], duck: [makeDuckie, 0.66], trex: [() => makeDino('trex'), 0.7], tric: [() => makeDino('tric'), 0.64], stego: [() => makeDino('stego'), 0.64], ptero: [() => makeDino('ptero'), 0.64], bot: [() => makeBot('king'), 0.62], spk: [() => makeBot('spk'), 0.62], tvh: [() => makeBot('tvh'), 0.62], volt: [() => makeBot('volt'), 0.62], rmt: [() => makeSofaChar('remote'), 0.6], pil: [() => makeSofaChar('pillow'), 0.6], tas: [() => makeSofaChar('yarn'), 0.6], pop: [() => makeSofaChar('popcorn'), 0.62], brc: [() => makeProduce('broccoli'), 0.6], crt: [() => makeProduce('carrot'), 0.6], tom: [() => makeProduce('tomato'), 0.62], stb: [() => makeProduce('strawberry'), 0.62], pea: [() => makeProduce('pea'), 0.62] };
const DIFF = { easy: { pace: 0.9, rubber: 0.10, miss: 0.18, drift: 0.75 }, medium: { pace: 0.97, rubber: 0.07, miss: 0.10, drift: 1 }, high: { pace: 1.03, rubber: 0.05, miss: 0.05, drift: 1.1 } };
const STAGEDEF = {
  loop: { build: buildLoopStage, laps: 3, boss: 'gp0', rivals: [['gp0', 'Varenne', 1.0, 'defender'], ['gp1', 'Okoye', 0.97, 'aggressive'], ['gp2', 'Holmström', 0.94, 'smooth'], ['gp3', 'Marsh', 0.91, 'rookie']], runners: { gp0: { k: 'gp', team: 0, sc: 0.85 }, gp1: { k: 'gp', team: 2, sc: 0.85 }, gp2: { k: 'gp', team: 1, sc: 0.85 }, gp3: { k: 'gp', team: 4, sc: 0.85 } } },
  gadgets: { build: buildGadgetStage, laps: 3, camLift: 3.4, boss: 'bot', rivals: [['bot', 'Robot King', 1.0, 'defender'], ['spk', 'Woofer', 0.97, 'aggressive'], ['tvh', 'Telly', 0.94, 'smooth'], ['volt', 'Sparky', 0.91, 'rookie']],
    lines: { defender: ['Bow to the King of Gadgets!', 'My grid, my rules.', 'Feel the static, Kaustubh!'], aggressive: ['Turn it UP!', 'Bass drop, coming through!', 'Move it, little car!'], smooth: ['Signal is clear.', 'Smooth like a remote.', 'Steady picture.'], rookie: ['Ooh, the TV is looking at me!', 'Bzzt! Is that a dog?!', 'Sparks! SPARKS!'] },
    oops: { defender: 'Static got you!', aggressive: 'Ha! ZAPPED!', smooth: 'Watch the red rings.', rookie: 'Ouch, that looked tingly!' } },
  fridge: { build: buildFridgeStage, laps: 3, fall: -3.2, camLift: 1.6, boss: 'brc', rivals: [['brc', 'Broccoli Boss', 1.0, 'defender'], ['crt', 'Carrot', 0.97, 'aggressive'], ['tom', 'Tomato', 0.95, 'smooth'], ['stb', 'Strawberry', 0.93, 'smooth'], ['pea', 'Pea Pod', 0.9, 'rookie']],
    lines: { defender: ['Stay fresh, stay ahead!', 'This fridge is my kingdom.', 'Brake, little car, brake!'], aggressive: ['Crunch time!', 'Carrot rocket, coming through!', 'Out of my lane!'], smooth: ['Cool and steady.', 'Ice is nice if you go slow.', 'Easy on the bends.'], rookie: ['Whee, so slippy!', 'Cold cold cold!', 'Peas be careful!'] },
    oops: { defender: 'Too fast on the ice!', aggressive: 'Ha! Slid right off!', smooth: 'Brake before the icy bends.', rookie: 'Oh no, the edge broke off!' } },
  sofa: { build: buildSofaStage, laps: 3, absAir: true, fall: -3.2, camLift: 2.0, boss: 'rmt', rivals: [['rmt', 'Remote Royale', 1.0, 'defender'], ['pil', 'Pillow Puff', 0.97, 'aggressive'], ['tas', 'Tassel', 0.94, 'smooth'], ['pop', 'Popcorn', 0.91, 'rookie']],
    lines: { defender: ['Channel change: you lose!', 'I control this sofa.', 'Pause. Rewind. Pass!'], aggressive: ['Pillow fight!', 'Fluff coming through!', 'Squish squash, move it!'], smooth: ['Soft and steady.', 'Bounce, land, smile.', 'Comfy line.'], rookie: ['Pop! Pop! Whee!', 'So many cushions!', 'Is the cat awake?!'] },
    oops: { defender: 'Stay on the cushions, Kaustubh!', aggressive: 'Ha! Into the cushion gap!', smooth: 'Hit the glowing cushion next time.', rookie: 'Ooh, I see coins down there!' } },
  toy: { build: buildToyStage, boss: 'monkey', rivals: [['monkey', 'Cymbal', 1.0], ['clown', 'Boing', 0.96], ['soldier', 'Tin', 0.93], ['duck', 'Quacker', 0.9]] },
  dino: { build: buildDinoStage, fall: -4.2, boss: 'trex', runners: { trex: { k: 'rex', sc: 1.35, o: {} }, tric: { k: 'stego', sc: 1.5, o: { col: 0x4da6ff, plateA: 0xffffff, plateB: 0xffd23f, band: 0xff5d73 } }, stego: { k: 'stego', sc: 1.5, o: { hat: true } }, ptero: { k: 'stego', sc: 1.5, o: { col: 0xe58bd8, glasses: true, plateA: 0x7fe0ff, plateB: 0xffffff } } }, rivals: [['trex', 'Rexy', 1.0], ['tric', 'Trixie', 0.96], ['stego', 'Stompy', 0.93], ['ptero', 'Wingo', 0.9]] },
};
let FALL = -1.3;
const RAMP_L = 6, RAMP_H = 1.1, RAMP_VY = 12.5;
let GP = [];   // gaps in metres: { A, B, l0, l1 }; l0 == null means a full-width kicker (Toy)
const ord = n => n + (['th', 'st', 'nd', 'rd'][n > 3 ? 0 : n] || 'th');
const fmt = t => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createRace(ctx, stageId) {
  const { scene, camera, ui, go } = ctx;
  const stageKey = stageId === 'hot' ? 'loop' : stageId; setTrack(stageKey); GP = GAPS.map(g => ({ A: g.a * LAPLEN, B: g.b * LAPLEN, l0: g.l0, l1: g.l1, k: g.k, vy: g.vy, half: g.half, safe: g.safe }));
  const SD = STAGEDEF[stageKey] || STAGEDEF.toy, RIVALS = SD.rivals; FALL = SD.fall || -1.3; LAPS = SD.laps || 4;
  const stage = SD.build(scene);
  const diff = DIFF[Save.data.difficulty || 'medium'];
  const root = new THREE.Group(); scene.add(root);
  const fx = T.Particles(root, 220); let fxT = 0;

  /* ---------- cars ---------- */
  const cars = [];
  function makeRunner(R) { if (R.k === 'gp') return makeGP(R.team); const d = R.k === 'rex' ? makeRex(R.o) : makeStego(R.o); const g = new THREE.Group(), b = new THREE.Group(); g.add(b); b.add(d.g); return { g, b, wheels: [], flames: [], kid: null, anim: d.update, dino: d }; }
  function addCar(type, name, ai, skill, slot) {
    const RUN = ai && SD.runners && SD.runners[type];
    const mesh = RUN ? makeRunner(RUN) : T.makeCar(type, !ai); const sc = RUN ? RUN.sc || 1.25 : type === SD.boss ? 1.8 : CAR_SCALE; mesh.g.scale.setScalar(sc); root.add(mesh.g);
    if (ai && !RUN && DRIVER[type]) seatChar(mesh, DRIVER[type][0](), DRIVER[type][1]);
    if (!ai && mesh.kid) T.buildFace(mesh.kid.face, 'shout');
    const c = { type, name, ai, skill, mesh, sc, s: -4 - Math.floor(slot / 3) * 5.5, lat: (slot % 3 - 1) * 3.6, v: 0, vLat: 0, yOff: 0, vy: 0, air: false, boost: 0.35, boostT: 0, pen: 0, lap: 1, fin: false, ft: 0, lapT0: 0, bestLap: 1e9, target: 0, tChange: 0, hold: 0, lastSafe: 0, hopped: false, yaw: 0, phi: 0 };
    cars.push(c); return c;
  }
  const player = addCar(Save.data.car || 'zoomy', 'Kaustubh', false, 1, 4);
  RIVALS.forEach((r, i) => { const c = addCar(r[0], r[1], true, r[2], [0, 1, 2, 3, 5, 6, 7][i]); c.style = r[3] || ''; });
  const pv = Save.data.car === 'hoppy' ? 1 : 1; const VMAX = 10.5, VBOOST = 19, ACC = 2.6;

  let objsApi = null; /* created after HUD */
  let shakeT = 0, popTO = 0;

  /* ---------- HUD ---------- */
  const hud = document.createElement('div'); hud.className = 'rhud'; ui.appendChild(hud);
  hud.innerHTML = `<div class="rl"><b class="lap">LAP 1/${LAPS}</b><span class="tm">0:00.00</span></div><div class="rp"><b>1st</b><small>/ ${cars.length}</small></div>
    <div class="rb"><i></i><span>BOOST</span></div><canvas class="mm" width="170" height="110"></canvas><div class="cd"></div><button class="rpause">II</button>`;
  const AV = { zoomy: '🧒', monkey: '🐵', clown: '🤡', soldier: '💂', duck: '🦆', trex: '🦖', tric: '🦕', stego: '🐊', ptero: '🦅', gp0: '🏎️', gp1: '🏎️', gp2: '🏎️', gp3: '🏎️', bot: '🤖', spk: '🔊', tvh: '📺', volt: '⚡', rmt: '📱', pil: '🛋️', tas: '🧶', pop: '🍿', brc: '🥦', crt: '🥕', tom: '🍅', stb: '🍓', pea: '🫛' }, COL = { zoomy: '#e63946', monkey: '#b9783a', clown: '#4da6ff', soldier: '#2f6fe0', duck: '#ffc400', trex: '#58c26b', tric: '#4da6ff', stego: '#ff9a3c', ptero: '#b388ff', gp0: '#d81e1e', gp1: '#ffd400', gp2: '#1e9fe6', gp3: '#ff7a12', bot: '#5b3fd6', spk: '#26283a', tvh: '#ff4fd8', volt: '#2f6fe0', rmt: '#3a3d52', pil: '#ff8fb8', tas: '#a98cff', pop: '#ffd23f', brc: '#3f8f3a', crt: '#ff8a2a', tom: '#ff3a3a', stb: '#e8304a', pea: '#7fcf5a' };
  const nm = c => c.ai ? c.name : 'Kaustubh';
  const radioEl = document.createElement('div'); radioEl.style.cssText = 'position:absolute;left:18px;top:92px;max-width:340px;font:800 17px/1.2 system-ui,sans-serif;color:#1d1d3a;background:#fff;padding:8px 14px;border-radius:16px 16px 16px 4px;border:3px solid #1d1d3a;box-shadow:0 3px 0 rgba(0,0,0,.25);opacity:0;transform:translateY(-6px);transition:opacity .2s,transform .2s;pointer-events:none;z-index:6'; hud.appendChild(radioEl);
  let radioCd = 3, radioT = 0;
  const LINES = { defender: ['Not on my watch!', 'This lane is mine.', 'Nice try, Kaustubh!'], aggressive: ['Out of my way, little car!', 'Eat my exhaust!', 'Move over!'], smooth: ['Nice and clean.', 'Smooth is fast.', 'Easy does it.'], rookie: ['Whoa, those loops are huge!', 'Is this thing on?!', 'I think I am lost…'] };
  let OOPS = { defender: 'Unlucky. Tighten up!', aggressive: 'Ha! Too slow for the loop!', smooth: 'Carry more speed next time.', rookie: 'Ooh, ouch! That looked scary!' };
  if (SD.lines) Object.assign(LINES, SD.lines); if (SD.oops) OOPS = Object.assign({}, OOPS, SD.oops);
  function radio(c, txt, force) { if (!c || !c.ai || (radioCd > 0 && !force)) return; radioCd = 7; radioT = 2.6; radioEl.innerHTML = '<span style="color:#e63946">' + (c.name) + ':</span> ' + txt; radioEl.style.opacity = 1; radioEl.style.transform = 'none'; }
  const sayStyle = (c, kind) => radio(c, kind === 'oops' ? OOPS[c.style] || 'Ouch!' : (LINES[c.style] || ['Go go go!'])[(Math.random() * 3) | 0]);
  const board = document.createElement('div'); board.className = 'sb'; hud.appendChild(board);
  const rows = new Map(); cars.forEach(c => { const r = document.createElement('div'); r.className = 'sr' + (c.ai ? '' : ' me'); r.style.setProperty('--c', COL[c.type] || '#999'); r.innerHTML = `<i class="av">${AV[c.type] || '🙂'}</i><span>${nm(c)}</span><b>1</b>`; board.appendChild(r); rows.set(c, { el: r, n: r.querySelector('b'), last: 0 }); });
  const q = s => hud.querySelector(s), lapEl = q('.lap'), tmEl = q('.tm'), posEl = q('.rp b'), bar = q('.rb i'), cdEl = q('.cd'), mm = q('.mm').getContext('2d');
  const pads = document.createElement('div'); pads.className = 'pads'; pads.style.setProperty('--cs', [0.85, 1, 1.2][Save.settings.controls]);
  pads.innerHTML = '<button class="pad use">ITEM</button><button class="pad jump">JUMP</button><button class="pad boost">BOOST</button><button class="pad brake">BRAKE</button>'; ui.appendChild(pads);
  [['use', '.use'], ['jump', '.jump'], ['boost', '.boost'], ['brake', '.brake']].forEach(([n, s]) => bindPad(pads.querySelector(s), n));
  // minimap
  let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9; TABLE.forEach(p => { bx0 = Math.min(bx0, p.x); bx1 = Math.max(bx1, p.x); bz0 = Math.min(bz0, p.z); bz1 = Math.max(bz1, p.z); });
  const mmS = Math.min(150 / (bx1 - bx0), 90 / (bz1 - bz0)), mmX = x => 10 + (x - bx0) * mmS, mmY = z => 10 + (z - bz0) * mmS;
  const mmTrack = document.createElement('canvas'); mmTrack.width = 170; mmTrack.height = 110; { const x = mmTrack.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 5; x.lineJoin = 'round'; x.beginPath(); TABLE.forEach((p, i) => i ? x.lineTo(mmX(p.x), mmY(p.z)) : x.moveTo(mmX(p.x), mmY(p.z))); x.closePath(); x.stroke(); }
  const vig = document.createElement('div'); vig.className = 'vig'; hud.prepend(vig);
  const itm = document.createElement('div'); itm.className = 'itm'; hud.appendChild(itm);
  const itmName = document.createElement('div'); itmName.className = 'itmn'; hud.appendChild(itmName);
  const popTxt = document.createElement('div'); popTxt.className = 'pop'; hud.appendChild(popTxt);
  const sl = document.createElement('div'); sl.className = 'sl'; hud.prepend(sl);
  const pause = q('.rpause'); let paused = false, panel = null;
  const showPanel = html => { panel = document.createElement('div'); panel.className = 'panel rpanel'; panel.innerHTML = html; ui.appendChild(panel); return panel; };
  pause.onclick = () => { if (state !== 'race' || paused) return; paused = true; Audio.click();
    const p = showPanel('<h2>Paused</h2><button class="opt" data-k="res">Resume</button><button class="opt" data-k="re">Restart race</button><button class="opt close" data-k="home">Back home</button>');
    p.onclick = e => { const k = e.target.closest('.opt')?.dataset.k; if (!k) return; Audio.click(); if (k === 'res') { paused = false; p.remove(); } else if (k === 're') go('stage:' + stageId); else go('house'); }; };

  /* ---------- race state ---------- */
  let state = 'countdown', clock = -3.6, lastCount = 4, finT = 0;
  const wp = new THREE.Vector3(), camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  let camInit = false, camYaw = 0, fov = 54;

  const back = new THREE.Vector3(), mBas = new THREE.Matrix4(), qBas = new THREE.Quaternion(), qYaw = new THREE.Quaternion(), vX = new THREE.Vector3(), vY = new THREE.Vector3(), vZ = new THREE.Vector3(), Y_UP = new THREE.Vector3(0, 1, 0), camF = new THREE.Vector3(), camU = new THREE.Vector3(0, 1, 0), tmpV = new THREE.Vector3(); let camFrameInit = false;
  function burst(c, n) { if (!c.px) return; fx.emit(c.px - c.tx * 2, c.py + 0.9, c.pz - c.tz * 2, [0xff8c2e, 0xffd23f, 0xffffff], n, 5, 2, 0.3, 0.5, 0); }
  function spark(c, sg) { if (!c.px || Math.random() > 0.5) return; const p = sampleAt(startDist + c.s); fx.emit(c.px + p.lx * sg * 1.0, c.py + 0.6, c.pz + p.lz * sg * 1.0, [0xffe066, 0xffffff], 2, 3, 3, 0.18, 0.3, 14); }
  function place(c, dt) {
    const d = startDist + c.s, p = sampleAt(d); const l = c.lat;
    if (c.peel) { const k = c.peel; c.mesh.g.position.set(k.x, k.y, k.z); c.mesh.g.rotation.set(k.t * 5, c.yaw + k.t * 3, k.t * 4, 'YXZ'); c.px = k.x; c.py = k.y; c.pz = k.z; return; }
    if (FRAMED) {
      const yo = c.yOff, px = p.x + p.lx * l + p.ux * yo, py = p.y + p.ly * l + p.uy * yo, pz = p.z + p.lz * l + p.uz * yo; c.mesh.g.position.set(px, py, pz);
      const phi = Math.atan2(c.vLat, Math.max(5, c.v)) * 1.1 - (c.slideA || 0); c.phi += (phi - c.phi) * Math.min(1, dt * 10); c.yaw = Math.atan2(p.tx, p.tz) - c.phi;
      if (c.stun > 0) c.spinA += dt * (c.spinRate || 11); else c.spinA = 0;
      vX.set(-p.lx, -p.ly, -p.lz); vY.set(p.ux, p.uy, p.uz); vZ.set(p.fx, p.fy, p.fz); mBas.makeBasis(vX, vY, vZ); qBas.setFromRotationMatrix(mBas); qYaw.setFromAxisAngle(Y_UP, -c.phi + c.spinA); qBas.multiply(qYaw); c.mesh.g.quaternion.copy(qBas);
      const pit = -(c.air ? c.vy * 0.015 : 0) - (!c.air && c.yOff > 0.05 ? Math.atan(RAMP_H / RAMP_L) : 0); c.mesh.b.rotation.x = clamp(pit, -0.5, 0.5);
      if (c.mesh.anim) c.mesh.anim(performance.now() / 1000, Math.max(0, c.v), { stun: c.stun > 0, steer: clamp(c.vLat / 10.5, -1, 1) * 0.45 }); T.spinWheels(c.mesh, c.v * dt / 0.28); c.mesh.flames.forEach(f => { f.visible = c.boostT > 0 && Math.random() > 0.1; f.scale.z = 1 + Math.random() * 1.4; });
      if (dt > 0 && c.boostT > 0 && (!c.ai || Math.random() < 0.4)) fx.emit(px - p.fx * 2.2, py - p.fy * 2.2 + p.uy * 0.8, pz - p.fz * 2.2, [0xff3b1f, 0xff8c2e, 0xffd23f], c.ai ? 1 : 3, 2.4, 1.2, 0.28, 0.4, 0);
      c.u = p.u; c.px = px; c.py = py; c.pz = pz; c.tx = p.tx; c.tz = p.tz; c.slope = p.slope; c.lp = p.lp; (c.F || (c.F = new THREE.Vector3())).set(p.fx, p.fy, p.fz); (c.U || (c.U = new THREE.Vector3())).set(p.ux, p.uy, p.uz); return;
    }
    const gy = p.y + c.yOff; c.mesh.g.position.set(p.x + p.lx * l, gy, p.z + p.lz * l);
    const trackYaw = Math.atan2(p.tx, p.tz), phi = Math.atan2(c.vLat, Math.max(5, c.v)) * 1.1;
    c.phi += (phi - c.phi) * Math.min(1, dt * 10); c.yaw = trackYaw - c.phi;   // lateral velocity to the track-right turns the nose that way
    if (c.stun > 0) c.spinA += dt * (c.spinRate || 11); else c.spinA = 0; c.mesh.g.rotation.set(0, c.yaw + c.spinA, 0, 'YXZ'); c.fy = c.yaw;
    const pit = -Math.atan(p.slope) * 0.9 - (c.air ? c.vy * 0.015 : 0) - (!c.air && c.yOff > 0.05 ? Math.atan(RAMP_H / RAMP_L) : 0); c.mesh.b.rotation.x = clamp(pit, -0.5, 0.5);
    if (c.mesh.anim) c.mesh.anim(performance.now() / 1000, Math.max(0, c.v), { stun: c.stun > 0, steer: clamp(c.vLat / 10.5, -1, 1) * 0.45 }); T.spinWheels(c.mesh, c.v * dt / 0.28); c.mesh.flames.forEach(f => { f.visible = c.boostT > 0 && Math.random() > 0.1; f.scale.z = 1 + Math.random() * 1.4; });
    if (dt > 0) { fxT += 0; if (c.boostT > 0 && (!c.ai || Math.random() < 0.4)) { const fx0 = Math.sin(c.yaw), fz0 = Math.cos(c.yaw); fx.emit(c.px - fx0 * 2.2 * c.sc / 1.5, c.py + 0.8, c.pz - fz0 * 2.2 * c.sc / 1.5, [0xff3b1f, 0xff8c2e, 0xffd23f], c.ai ? 1 : 3, 2.4, 1.2, 0.28 * c.sc / 1.5, 0.4, 0); }
      else if (c.v > 7 && !c.air && Math.random() < 0.3) fx.emit(c.px - Math.sin(c.yaw) * 1.8, c.py + 0.15, c.pz - Math.cos(c.yaw) * 1.8, [0xf6efe0, 0xe8dcc8], 1, 1.2, 0.6, 0.18, 0.4, -1); }
    c.u = p.u; c.px = p.x + p.lx * l; c.pz = p.z + p.lz * l; c.py = gy; c.tx = p.tx; c.tz = p.tz; c.slope = p.slope;
  }


  /* ---------- roaring T-Rex: telegraphed, audible, stuns and shoves cars in range ---------- */
  function roarCheck() {
    let w = false;
    for (const r of stage.roars) {
      const pd = Math.hypot((player.px || 0) - r.x, (player.pz || 0) - r.z);
      if (r.tel && pd < 90) { if (!r.growl) { r.growl = true; Audio.tone(70, 1.3, 'sawtooth', clamp(0.3 * (1 - pd / 90), 0.04, 0.3), 25); } } else if (!r.tel) r.growl = false;
      if (r.on && r.fired !== r.id) { r.fired = r.id; const v = clamp(1.1 - pd / 130, 0.08, 1);
        Audio.tone(95, 1.0, 'sawtooth', 0.4 * v, -45); Audio.tone(150, 0.9, 'square', 0.22 * v, -90, 0.04); Audio.tone(55, 1.1, 'sawtooth', 0.35 * v, -15, 0.02); Audio.tone(420, 0.5, 'sawtooth', 0.1 * v, -300, 0.05);
        if (pd < 110) shakeT = Math.max(shakeT, 0.6 * v + 0.15);
        for (const c of cars) { if (!c.px) continue; const dx = c.px - r.x, dz = c.pz - r.z, dist = Math.hypot(dx, dz); if (dist < r.R && c.yOff < 6 && !c.fin) {
          if (c.shield > 0) { objsApi.hit(c, 'roar', null); continue; }
          objsApi.hit(c, 'roar', null); const p = sampleAt(startDist + c.s), side = Math.sign(dx * p.lx + dz * p.lz) || 1; c.vLat += side * 11; c.v *= 0.55; } } }
    }
  }

  function step(c, steer, wantJump, wantBoost, wantBrake, dt) {
    const d = startDist + c.s, u = (((d % LAPLEN) + LAPLEN) % LAPLEN) / LAPLEN, dd = ((d % LAPLEN) + LAPLEN) % LAPLEN, z = zoneAt(u);
    if (c.peel) { const k = c.peel; k.t += dt; k.vy -= GRAV * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt;
      if (k.y < 0.5) { const sp = SPANS.find(q => dd >= q.a - 1 && dd <= q.b + 1) || SPANS[0]; if (!c.ai) { Audio.back(); shakeT = 0.3; } fx.emit(k.x, 0.6, k.z, [0xffd23f, 0xffffff, 0xff8c2e], 14, 5, 3, 0.3, 0.5, 8);
        c.s = Math.floor((startDist + c.s) / LAPLEN) * LAPLEN - startDist + (sp ? sp.a - 28 : 0); c.peel = null; c.yOff = 0; c.vy = 0; c.air = false; c.v = 0; c.vLat = 0; c.lat = 0; c.pen = 1.6; c.stun = 0; c.prevSlope = undefined; c.loopMiss = false; }
      return; }
    if (c.pen > 0) { c.pen -= dt; c.v = 0; return; }
    let P0 = null, inLoop = false; if (FRAMED) { P0 = sampleAt(d); c.lmx = P0.hw - 1.25; inLoop = P0.lp >= 0; } else c.lmx = LAT_MAX;
    const LMX = c.lmx;
    if (c.stun > 0) { c.stun -= dt; steer = 0; wantJump = false; wantBoost = false; wantBrake = false; c.boostT = 0; if (c.v > 3) c.v = 3; }
    // boost
    if (wantBoost && c.boost > 0.04 && c.boostT <= 0.05) { c.boost -= dt * 0.3; c.boostT = Math.max(c.boostT, 0.15); if (c.boost < 0) c.boost = 0; }
    if (c.boostT > 0) c.boostT -= dt;
    const boosting = c.boostT > 0;
    let vmax = VMAX * c.skill * (c.ai ? diff.pace : 1) * (z ? (z.k === 'shag' ? 0.74 : z.k === 'goo' ? 0.62 : 1) : 1);
    if (boosting) vmax = VBOOST * (c.ai ? 0.95 : 1) * (c.mega > 0 ? 1.22 : 1);
    if (c.ai) vmax *= c.rubber || 1;
    if (c.ai && c.loopZone) vmax = c.loopMiss ? Math.min(vmax, 6.5) : Math.max(vmax, 10.2);
    let a = (vmax - c.v) * (boosting ? 5.5 : ACC) * 0.6; if (c.v > vmax) a = (vmax - c.v) * 1.4;
    if (wantBrake) a = (c.v > 0.5 ? -16 : -3) * (c.grip != null && c.grip < 1 ? 0.55 + 0.45 * c.grip : 1);
    c.v += a * dt + (-c.slope * 6 * dt); if (c.v < -3) c.v = -3;
    if (inLoop && P0.lp > 0.22 && P0.lp < 0.85 && c.v < VLOOP && c.boostT <= 0.05 && !c.peel) {   // too slow to stay on the inside of the loop: peel off and fall
      (c.ai ? radio(c, ['Whoaaa!', 'Too slow!! Aaah!', 'Not the loop!'][(Math.random() * 3) | 0], true) : sayStyle(cars.find(q => q.ai && q.style === 'aggressive') || cars[1], 'oops')); c.peel = { x: c.px, y: c.py, z: c.pz, vx: P0.fx * c.v * 0.6, vy: P0.fy * c.v * 0.6 - 1, vz: P0.fz * c.v * 0.6, t: 0 }; c.stun = 0; if (!c.ai) { Audio.tone(300, 0.4, 'sawtooth', 0.3, -200); shakeT = 0.2; } return; }
    // steering
    // surface grip (ice, frost, puddles) from the stage: low grip = slow steering response, sideways slide keeps going, and the car drifts to the outside of bends (more with speed^2)
    const SF = stage.surface ? stage.surface(dd, c.lat, c) : null, grip = SF ? SF.grip : 1; c.grip = grip;
    const latSp = 10.5 * (0.35 + 0.65 * Math.min(1, Math.abs(c.v) / 6)) * (z && z.k === 'goo' ? 0.7 : 1) * (0.45 + 0.55 * grip);
    if (Math.abs(c.lat) >= LMX - 0.02 && steer * c.lat < 0) c.vLat = steer * latSp * 0.8;   // pushing away from the rail leaves it at once
    const kResp = 12 * (grip < 1 ? grip * grip * 0.8 + 0.06 : 1);
    c.vLat += (steer * latSp - c.vLat) * Math.min(1, dt * kResp); if (z && z.k === 'goo') c.vLat += 1.2 * dt;
    c.slideA = 0; if (grip < 0.999 && !c.air && SF && SF.kl) { const aD = -SF.kl * c.v * Math.abs(c.v) * (1 - grip) * (diff.drift || 1) * 10; c.vLat += aD * dt; c.slideA = clamp(-aD / 18, -0.6, 0.6); }
    c.lat += c.vLat * dt;
    if (Math.abs(c.lat) > LMX) { const sg = Math.sign(c.lat); if (c.vLat * sg > 0) { if (c.vLat * sg > 3 && !c.ai) Audio.tone(200, 0.05, 'square', 0.1); c.vLat = -c.vLat * 0.15; } c.lat = sg * LMX; c.v *= 1 - 0.12 * dt; if (c.v > 4) spark(c, sg); }
    if (!c.ai) {   // resting on the rail with no steering: after half a second ease back in to 2 m from it
      if (Math.abs(c.lat) >= LMX - 0.02 && Math.abs(steer) < 0.15) c.railT = (c.railT || 0) + dt; else if (!c.resc) c.railT = 0;
      if (c.railT > 0.5) c.resc = true;
      if (c.resc) { if (Math.abs(steer) > 0.15 || Math.abs(c.lat) < LMX - 2) { c.resc = false; c.railT = 0; } else c.lat -= Math.sign(c.lat) * 3.5 * dt; }
    }
    // jumping / air; ramps and gaps
    const road = hasRoad(u, c.lat); let gOff = 0, kick = false;
    if (inLoop) { c.air = false; c.yOff = 0; c.vy = 0; c.s += c.v * dt; c.prevSlope = undefined; return; }
    for (const g of GP) if (!g.half && dd > g.A - RAMP_L - 0.5 && dd < g.A + 0.2) {
      if (g.l0 == null) { if (c.v > 8 && dd > g.A - 1.5 && dd < g.A - 0.2) kick = 8.6; break; }
      else if (c.lat >= g.l0 && c.lat <= g.l1) { const f = clamp((dd - (g.A - RAMP_L)) / RAMP_L, 0, 1);
        if (g.k === 'cushion') { gOff = 0.55 * Math.sin(f * Math.PI); if (c.v > 2 && dd > g.A - 0.9 && dd < g.A - 0.1 && !c.air) { kick = g.vy || 26; c.v = Math.max(c.v, 10); if (stage.onBounce) stage.onBounce(c, g); if (!c.ai) Audio.tone(180, 0.35, 'sine', 0.4, 520); } }   // bouncy cushion: big launch up to the next level
        else { gOff = RAMP_H * f; if (c.v > 3 && dd > g.A - 0.9 && dd < g.A - 0.1) kick = RAMP_VY; }
        break; }
    }
    if (!c.air && wantJump && road) { c.vy = 9.5; c.air = true; Audio.tone(520, 0.12, 'sine', 0.3, 300); }
    if (!c.air && kick) { c.vy = kick; c.air = true; if (kick > 10) { burst(c, 10); if (!c.ai) Audio.tone(440, 0.25, 'triangle', 0.25, 880); } }
    // crests: when the ground drops away faster than the car can follow, it takes off (arcade rule)
    if (!c.air && c.v > 6 && c.prevSlope !== undefined) { const rel = c.v * (c.prevSlope - c.slope); if (rel > 0.3) { c.vy = Math.min(6, rel * 4); c.air = true; } }
    c.prevSlope = c.slope;
    if (!road && !c.drop && c.yOff < 0.8 && !SD.absAir) { c.drop = true; c.air = true; c.vy = Math.min(c.vy, -3); }   // (on stepped tracks the car simply falls and meets the step face instead)   // road ended under a low car: it drops into the crack, however fast it was going
    if (!c.air && !road) { c.air = true; c.vy = 0; }
    if (c.air) { c.vy -= GRAV * dt;
      if (SD.absAir) {   // flight keeps the car's real height, so it can land on a higher road; meeting the face of a higher step is a miss
        const ry = sampleAt(d).y; if (c.ay == null) c.ay = ry + c.yOff; c.ay += c.vy * dt; c.yOff = c.ay - ry;
        if (road && !c.drop && c.yOff < -0.7) { c.drop = true; c.s -= 2.5 + c.v * dt; c.v = 0; c.vy = Math.min(c.vy, -2); if (!c.ai) { Audio.tone(140, 0.2, 'square', 0.25, -60); shakeT = 0.25; } }
      } else c.yOff += c.vy * dt;
      if (c.drop) c.v *= 1 - 0.6 * dt; if (c.yOff <= gOff && road && !c.drop) { c.yOff = gOff; c.vy = 0; c.air = false; c.ay = null; if (SD.absAir && !c.ai) Audio.tone(240, 0.12, 'sine', 0.25, -120); } } else { c.yOff = gOff; c.ay = null; }
    if (c.yOff < FALL && (!road || c.drop) || c.yOff < FALL - 5) {   c.drop = false;   // fell into a gap: respawn before its ramp with a 2 s penalty
      const fg = GP.find(g => dd > g.A - RAMP_L - 12 && dd < g.B + 8) || GP[0];
      c.s = Math.floor((startDist + c.s) / LAPLEN) * LAPLEN - startDist + (fg ? fg.A - RAMP_L - 4 : 0); c.yOff = 0; c.vy = 0; c.air = false; c.v = 0; c.vLat = 0; c.lat = fg && fg.half ? fg.safe : fg && fg.l0 != null ? (fg.l0 + fg.l1) / 2 : 0; c.pen = 2; c.ay = null; c.drop = false; c.prevSlope = undefined; if (!c.ai) { Audio.back(); if (SD.absAir || SD.oops) sayStyle(cars.find(q => q.ai && q.style === 'aggressive') || cars[1], 'oops'); }
    }
    // boost fill + pads
    c.boost = Math.min(1, c.boost + Math.max(0, c.v) * dt * 0.0045 * (boosting ? 0 : 1));
    for (const bu of BOOST_PADS) { const pd = bu * LAPLEN; if (Math.abs(dd - pd) < Math.max(0.7, c.v * dt) && c.boostT < 0.8) { c.boostT = 1.3; burst(c, 14); if (!c.ai) Audio.tone(300, 0.3, 'sawtooth', 0.25, 600); } }
    for (const g of GP) if (g.l0 != null && !g.half && c.lat >= g.l0 && c.lat <= g.l1) { const pd = g.A - 16; if (Math.abs(dd - pd) < Math.max(0.7, c.v * dt) && c.boostT < 0.8) { c.boostT = 1.3; burst(c, 14); if (!c.ai) Audio.tone(300, 0.3, 'sawtooth', 0.25, 600); } }
    if (SD.absAir && c.air) { const pn = sampleAt(d); c.s += c.v * dt / Math.max(0.12, Math.hypot(pn.fx, pn.fz)); } else   // in flight the car covers ground horizontally (a steep step in the table is not extra road)
    c.s += c.v * dt;
  }

  function ai(c, dt) {
    c.tChange -= dt; if (c.tChange <= 0) { c.target = (Math.random() * 2 - 1) * ((c.lmx || LAT_MAX) - 0.5); c.tChange = 1.5 + Math.random() * 2.5; }
    let tgt = c.target; const dA = ((startDist + c.s) % LAPLEN + LAPLEN) % LAPLEN; let near = null;
    for (const g of GP) if (g.l0 != null && !g.half && dA > g.A - 80 && dA < g.A + 1) { near = g; if (c.gapSeen !== g) { c.gapSeen = g; c.gapMiss = Math.random() < diff.miss; } }
    if (near && !c.gapMiss) tgt = (near.l0 + near.l1) / 2 + Math.sin(c.skill * 40) * 2.5;
    for (const o of cars) if (o !== c && o.s > c.s - 3.5 && o.s - c.s < 7 && Math.abs(o.lat - c.lat) < 2.0) { tgt = c.lat + (c.lat > o.lat ? 1 : -1) * 2.4; }
    if (near && !c.gapMiss) tgt = clamp(tgt, near.l0 + 1.3, near.l1 - 1.3);
    if (FRAMED) { c.loopZone = false; for (const q of SPANS) if (dA > q.a - 26 && dA < q.b + 4) { c.loopZone = true; if (c.loopSeen !== q) { c.loopSeen = q; c.loopMiss = Math.random() < diff.miss * (c.style === 'rookie' ? 3.2 : c.style === 'smooth' ? 0.5 : 1.4); } tgt = clamp(tgt, -3, 3); } }
    { const dP = player.s - c.s, near2 = Math.abs(dP) < 14 && !c.loopZone;
      if (c.style === 'aggressive' && near2 && Math.abs(player.lat - c.lat) < 7) tgt = player.lat;                // shoulder-barges the player
      else if (c.style === 'defender' && dP < 0 && dP > -14 && !c.loopZone) tgt = player.lat;                    // covers the lane when you are right behind
      else if (c.style === 'smooth' && !near) tgt = tgt * 0.55; }
    let avSlow = false; if (stage.aiAvoid) { const av = stage.aiAvoid(c, diff.miss); if (av) { if (av.lat != null) tgt = av.lat; avSlow = av.slow || (av.vcap != null && c.v > av.vcap); } }
    const LMa = c.lmx || LAT_MAX; const steer = clamp((clamp(tgt, -LMa, LMa) - c.lat) * 1.6, -1, 1);
    const gap = player.s - c.s; c.rubber = 1 + clamp(gap / 90, -diff.rubber, diff.rubber * 1.2);
    c.hold -= dt; if (c.boost > 0.7 && c.hold <= 0 && c.v > 5) c.hold = 1.6; const wantB = (c.hold > 0 || (near && !c.gapMiss && near.A - dA < 22 && c.boost > 0.15)) && c.boost > 0.05;
    let jmp = false; if (c.air === false) for (const b of objsApi.balls) { const dz = ((b.d - (startDist + c.s)) % LAPLEN + LAPLEN) % LAPLEN; if (dz > 3 && dz < 8 && Math.abs(b.lat - c.lat) < 2.4) { if (c.jc !== b) { c.jc = b; c.jy = Math.random() < 0.55 * c.skill; } jmp = c.jy; } }
    step(c, steer, jmp, wantB && !avSlow, avSlow && c.v > 5, dt);
  }

  function collide() {
    for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) { const a = cars[i], b = cars[j];
      const ds = a.s - b.s, dl = a.lat - b.lat; if (Math.abs(ds) < 2.7 && Math.abs(dl) < 1.75 && Math.abs(a.yOff - b.yOff) < 1.2) {
        const mv = Math.min((1.75 - Math.abs(dl)) * 7 * (1 / 60), 0.14), sg = dl >= 0 ? 1 : -1; let pa = mv * sg, pb = -mv * sg;   // gentle side push; whoever is against the rail doesn't absorb it
        const la = a.lmx || LAT_MAX, lb = b.lmx || LAT_MAX; if (Math.abs(a.lat + pa) > la) { pb *= 2; pa = 0; } if (Math.abs(b.lat + pb) > lb) { pa *= 2; pb = 0; }
        a.lat = clamp(a.lat + pa, -la, la); b.lat = clamp(b.lat + pb, -lb, lb);
        if (Math.abs(dl) < 1.2) { const rear = ds < 0 ? a : b, front = ds < 0 ? b : a; rear.v = Math.min(rear.v, front.v * 0.97); if (rear === player || front === player) Audio.tone(140, 0.06, 'square', 0.15); } } }
  }

  function ranks() {
    const order = cars.slice().sort((a, b) => (a.fin && b.fin) ? a.ft - b.ft : a.fin ? -1 : b.fin ? 1 : b.s - a.s);
    order.forEach((c, i) => c.rank = i + 1); return order;
  }

  /* ---------- results ---------- */
  function showResults() {
    state = 'done'; const order = ranks(), me = player.rank;
    const sd = Save.data.stages[stageId] = Save.data.stages[stageId] || {}; const prev = sd.bestTime;
    const newBest = !prev || player.ft < prev; if (newBest) sd.bestTime = +player.ft.toFixed(2); sd.bestLap = Math.min(sd.bestLap || 1e9, +player.bestLap.toFixed(2));
    const medal = me === 1 ? 3 : me === 2 ? 2 : me === 3 ? 1 : 0; sd.medal = Math.max(sd.medal || 0, medal); Save.save();
    if (me <= 3) Audio.jingle();
    const slot = (c, cls, crown) => c ? `<div class="pc ${cls}${c === player ? ' me' : ''}">${crown ? '<u class="crown">👑</u>' : ''}<i class="av" style="--c:${COL[c.type] || '#999'}">${AV[c.type] || '🙂'}</i><span>${nm(c)}</span><div class="blk"><b>${c.rank}</b><em>${c.fin ? fmt(c.ft) : '--'}</em></div></div>` : '<div class="pc"></div>';
    const rest = order.slice(3).map(c => `<li class="${c === player ? 'me' : ''}"><i class="av" style="--c:${COL[c.type] || '#999'}">${AV[c.type] || '🙂'}</i><b>${c.rank}</b><span>${nm(c)}</span><em>${c.fin ? fmt(c.ft) : '--'}</em></li>`).join('');
    const p = showPanel(`<h2>${me === 1 ? '🏆 You won!' : 'You finished ' + ord(me) + '!'}</h2><div class="pod">${slot(order[1], 'p2')}${slot(order[0], 'p1', true)}${slot(order[2], 'p3')}</div><ol class="res2">${rest}</ol><div class="rs">${newBest ? '⭐ New best time! ' : ''}Best lap ${fmt(player.bestLap)}</div>
      <button class="opt" data-k="again">Race again</button><button class="opt close" data-k="home">Back home</button>`);
    p.classList.add('wide');
    if (me <= 3) for (let i = 0; i < 36; i++) { const f = document.createElement('i'); f.className = 'cf'; f.style.cssText = `left:${Math.random() * 100}%;background:${['#ff4d6d', '#ffd23f', '#4da6ff', '#7fd36b', '#b388ff'][i % 5]};animation-delay:${Math.random() * 1.2}s;animation-duration:${1.8 + Math.random() * 1.6}s`; p.appendChild(f); }
    p.onclick = e => { const k = e.target.closest('.opt')?.dataset.k; if (!k) return; Audio.click(); if (k === 'again') go('stage:' + stageId); else go('house'); };
  }

  /* ---------- camera ---------- */
  function updateCamera(dt) {
    const c = player, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    if (FRAMED && c.F) {   // follow the road frame, so loops turn the picture over; the picture rolls only partly (comfort)
      if (!camFrameInit) { camF.copy(c.F); camU.copy(c.U); camFrameInit = true; camPos.set(0, 0, 0); }
      const inL = c.lp >= 0; camF.lerp(c.F, Math.min(1, dt * (inL ? 7 : 5))).normalize(); tmpV.copy(c.U).lerp(Y_UP, inL ? 0.3 : 0.15).normalize(); camU.lerp(tmpV, Math.min(1, dt * (inL ? 4.5 : 9))).normalize();
      const bk = inL ? 14 : 11.5 + Math.max(0, c.v - 8) * 0.28, upk = inL ? 2.6 : 6.2, dC = startDist + c.s, la = c.lat * 0.8;
      let tx, ty, tz;
      if (inL) { const pb = sampleAt(dC - bk); tx = pb.x + pb.lx * la + pb.ux * upk; ty = pb.y + pb.ly * la + pb.uy * upk; tz = pb.z + pb.lz * la + pb.uz * upk; }   // inside a loop: ride the curve behind the car
      else { tx = c.px - c.F.x * bk + c.U.x * upk; ty = c.py - c.F.y * bk + c.U.y * upk; tz = c.pz - c.F.z * bk + c.U.z * upk; }                                   // elsewhere: behind the car in its own frame (no hanging over a loop just left)
      const pf = sampleAt(dC + 7), lk = inL ? 1.2 : (SD.camLift || 1.2); camLook.set(pf.x + pf.lx * la + pf.ux * lk, pf.y + pf.ly * la + pf.uy * lk, pf.z + pf.lz * la + pf.uz * lk);
      if (camPos.lengthSq() === 0) camPos.set(tx, ty, tz); const kk = Math.min(1, dt * (inL ? 12 : 7)); camPos.x += (tx - camPos.x) * kk; camPos.y += (ty - camPos.y) * Math.min(1, dt * (inL ? 12 : SD.absAir && c.air ? 9 : 5)); camPos.z += (tz - camPos.z) * kk;
      camera.position.copy(camPos); if (shakeT > 0) { shakeT -= 1 / 60; camera.position.add(wp.set((Math.random() - .5) * 0.9, (Math.random() - .5) * 0.9, (Math.random() - .5) * 0.9)); } if (c.boostT > 0) camera.position.add(wp.set((Math.random() - .5) * 0.22, (Math.random() - .5) * 0.22, (Math.random() - .5) * 0.22));
      camera.up.copy(camU); camera.lookAt(camLook);
      const sp2 = clamp((c.v - 10) / 9, 0, 1); sl.style.opacity = sp2 * 0.9; sl.style.transform = 'rotate(' + (Math.random() * 6) + 'deg) scale(' + (1.25 + (c.boostT > 0 ? .25 : 0)) + ')';
      const tf2 = 54 + clamp(c.v - 9, 0, 10) * 1.8 + (c.boostT > 0 ? 6 : 0) + (inL ? 3 : 0); fov += (tf2 - fov) * Math.min(1, dt * 3); if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); } return;
    }
    if (!camInit) { camYaw = c.yaw; camInit = true; }
    let dy = c.yaw - camYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); camYaw += dy * Math.min(1, dt * 4.5);
    const cx = Math.sin(camYaw), cz = Math.cos(camYaw), back = 11.5 + Math.max(0, c.v - 8) * 0.28, up = 6.2;
    const tx = c.px - cx * back, ty = c.py + up, tz = c.pz - cz * back;
    if (camPos.lengthSq() === 0) camPos.set(tx, ty, tz); const k = Math.min(1, dt * 7); camPos.x += (tx - camPos.x) * k; camPos.y += (ty - camPos.y) * Math.min(1, dt * 5); camPos.z += (tz - camPos.z) * k;
    camera.position.copy(camPos); if (shakeT > 0) { shakeT -= 1 / 60; camera.position.add(wp.set((Math.random() - .5) * 0.9, (Math.random() - .5) * 0.9, (Math.random() - .5) * 0.9)); } if (c.boostT > 0) camera.position.add(wp.set((Math.random() - .5) * 0.22, (Math.random() - .5) * 0.22, (Math.random() - .5) * 0.22)); camLook.set(c.px + cx * 7, c.py + 1.2, c.pz + cz * 7); camera.lookAt(camLook);
    const sp = clamp((c.v - 10) / 9, 0, 1); sl.style.opacity = sp * 0.9; sl.style.transform = 'rotate(' + (Math.random() * 6) + 'deg) scale(' + (1.25 + (c.boostT > 0 ? .25 : 0)) + ')';
    const tf = 54 + clamp(c.v - 9, 0, 10) * 1.8 + (c.boostT > 0 ? 6 : 0); fov += (tf - fov) * Math.min(1, dt * 3); if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }

  objsApi = createObjects({ root, cars, fx, latMax: LAT_MAX, onHit: (c, kind, txt) => { if (c === player || kind === 'shoe' && c === player) { shakeT = kind === 'shoe' ? 0.2 : 0.5; popTxt.textContent = txt; popTxt.className = 'pop show k-' + kind; popTO = 0.9; } } });
  if (ctx.renderer) {   // draw every hidden thing once (items, effects, particles) so shaders, geometry and textures are on the GPU before the race
    objsApi.warm(ctx.renderer, scene, camera);
    const saved = []; root.traverse(o => { saved.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    try { ctx.renderer.render(scene, camera); } catch (e) { }
    saved.forEach(([o, v, f]) => { o.visible = v; o.frustumCulled = f; });
    popTxt.textContent = 'POW! BONK! BOING! SLIP! WHOOSH!'; popTxt.style.opacity = '0.01'; setTimeout(() => { popTxt.style.opacity = ''; popTxt.textContent = ''; }, 400);
  }
  let simT = 0, finalSaid = false;
  /* ---------- main update ---------- */
  cars.forEach(c => place(c, 0)); camera.fov = 54; camera.updateProjectionMatrix();
  function hudUpdate() {
    const t = Math.max(0, clock); tmEl.textContent = fmt(t); lapEl.textContent = 'LAP ' + Math.min(LAPS, player.lap) + '/' + LAPS;
    const ord_ = ranks(), r = ord_.indexOf(player) + 1; posEl.textContent = ord(r); ord_.forEach((c, i) => { const w = rows.get(c); if (w.last !== i + 1) { w.last = i + 1; w.n.textContent = i + 1; w.el.style.transform = `translateY(${i * 50}px)` + (c === player ? ' scale(1.07)' : ''); } }); bar.style.width = (player.boost * 100) + '%'; bar.parentElement.classList.toggle('on', player.boostT > 0);
    itm.textContent = player.item ? ITEMS[player.item][0] : ''; itm.classList.toggle('has', !!player.item); itmName.textContent = player.item ? ITEMS[player.item][1] + ' - ' + ITEMS[player.item][2] : '';
    if (popTO > 0) { popTO -= 1 / 60; if (popTO <= 0) popTxt.className = 'pop'; }
    mm.clearRect(0, 0, 170, 110); mm.drawImage(mmTrack, 0, 0);
    for (const c of cars) { mm.fillStyle = c === player ? '#ff3b5c' : '#2b5cff'; mm.beginPath(); mm.arc(mmX(c.px), mmY(c.pz), c === player ? 5 : 3.5, 0, 6.283); mm.fill(); if (c === player) { mm.strokeStyle = '#fff'; mm.lineWidth = 2; mm.stroke(); } }
  }
  return {
    update(dt) {
      if (paused) return;
      clock += dt;
      if (state === 'countdown') {
        const n = Math.ceil(-clock); if (n !== lastCount) { lastCount = n; if (n > 0 && n <= 3) { cdEl.textContent = n; cdEl.className = 'cd show'; Audio.tone(440, 0.18, 'square', 0.35); } }
        if (clock >= 0) { state = 'race'; if (SD.laps === 3) sayStyle(cars.find(q => q.style === 'aggressive'), 'line'); cdEl.textContent = 'GO!'; cdEl.className = 'cd show go'; Audio.tone(880, 0.4, 'square', 0.4); setTimeout(() => cdEl.className = 'cd', 900); }
        for (const c of cars) c.rubber = 1;
      } else if (state === 'race' || state === 'done') {
        const racing = state === 'race';
        if (racing) {
          step(player, Input.ax, Input.pressed.jump || Input.held.jump, Input.held.boost, Input.held.brake, dt);
          for (const c of cars) if (c.ai) ai(c, dt);
          collide(); simT += dt; radioCd -= dt; if (radioT > 0) { radioT -= dt; if (radioT <= 0) { radioEl.style.opacity = 0; radioEl.style.transform = 'translateY(-6px)'; } } if (player.lap === LAPS && !finalSaid) { finalSaid = true; sayStyle(cars.find(q => q.ai && q.rank === 1) || cars[1]); } if (Input.pressed.use && player.item && player.stun <= 0) objsApi.use(player); objsApi.update(dt, simT, c => ranks().indexOf(c) + 1, true); if (stage.update) stage.update(simT, player); if (stage.roars) roarCheck(); if (stage.hazards) stage.hazards(dt, simT, cars, (c, k, ow) => { objsApi.hit(c, k, ow); if (c === player && k !== 'static' && Math.random() < 0.5) { const w = cars.find(q => q.ai && q.style === 'aggressive') || cars[1]; if (k === 'pup') radio(w, ['Ha! Good doggy!', 'Woof woof, Kaustubh!', 'That pup likes you!'][(Math.random() * 3) | 0]); else sayStyle(w, 'oops'); } else if (c.ai && k === 'zap' && Math.random() < 0.15) radio(c, ['Bzzzt!', 'My antenna!', 'Zzzapped!'][(Math.random() * 3) | 0]); }, player);
        } else for (const c of cars) if (c.fin && c.ai) { c.v *= 0.98; c.s += c.v * dt; }
        for (const c of cars) {
          const lapNow = Math.floor(c.s / LAPLEN) + 1;
          if (!c.fin && c.s > 0 && lapNow > c.lap) { const lt = clock - c.lapT0; c.bestLap = Math.min(c.bestLap, lt); c.lapT0 = clock; c.lap = lapNow; if (c === player && lapNow <= LAPS) { cdEl.textContent = lapNow === LAPS ? 'FINAL LAP!' : 'LAP ' + lapNow; cdEl.className = 'cd show lap'; Audio.tone(660, 0.25, 'triangle', 0.4); setTimeout(() => cdEl.className = 'cd', 1200); } }
          if (!c.fin && c.s >= LAPS * LAPLEN) { c.fin = true; c.ft = clock - (c.s - LAPS * LAPLEN) / Math.max(5, c.v); if (c === player) { finT = 0; cdEl.textContent = 'FINISH!'; cdEl.className = 'cd show go'; } }
        }
        if (racing && player.fin) { finT += dt; for (const c of cars) if (!c.fin && c.s > LAPS * LAPLEN * 0.0) { } if (finT > 2.2 || cars.every(c => c.fin)) { cdEl.className = 'cd'; // let unfinished rivals be ranked by distance
            cars.forEach(c => { if (!c.fin) { c.fin = true; c.ft = clock + (LAPS * LAPLEN - c.s) / Math.max(6, c.v); } }); showResults(); } }
      }
      for (const c of cars) place(c, dt);
      updateCamera(dt); hudUpdate();
    },
    get dbg() { return { cars, state, clock, player, stage, simT }; },
    destroy() { camera.up.set(0, 1, 0); objsApi.dispose(); scene.remove(root); scene.remove(stage.group); camera.fov = 40; camera.updateProjectionMatrix(); }
  };
}
