// Boot: ADA intro -> title -> house (stub in M0). Fixed 1280x720 stage, 60 Hz loop.
import { initScale, lockZoom } from './core/scale.js';
import { createLoop } from './core/loop.js';
import { initInput, pollInput, endFrame, Input, bindPad } from './core/input.js';
import { Audio } from './core/audio.js';
import { Save } from './core/save.js';
import { playAdaIntro } from './vendor/ada-intro/ada-intro.js';
import { createTitle } from './title/title.js';
import { createHouse } from './house/house.js';
import { STAGES } from './data/stages.js';
import { createRace } from './race/race.js';
const THREE = window.THREE;

initScale(); lockZoom(); Save.load(); Audio.setEnabled(Save.settings.sound);
const canvas = document.getElementById('view'), ui = document.getElementById('ui'), fade = document.getElementById('fade');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(1280, 720, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const camera = new THREE.PerspectiveCamera(40, 1280 / 720, 1.5, 600);
initInput(ui);

let scene = null, state = null, name = '';
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; ui.appendChild(t); setTimeout(() => t.remove(), 1800); }
function go(next) {
  fade.classList.add('on');
  setTimeout(() => {
    if (state) state.destroy(); ui.querySelectorAll(':scope > :not(.stick)').forEach(n => n.remove());
    scene = new THREE.Scene(); name = next;
    const ctx = { scene, camera, ui, go, toast, renderer };
    if (next === 'title') state = createTitle(ctx);
    else if (next === 'house') state = createHouse(ctx);
    else if (next === 'stage:toy') state = createRace(ctx, 'toy');
    else if (next === 'stage:dino') state = createRace(ctx, 'dino');
    else if (next === 'stage:gadgets') state = createRace(ctx, 'gadgets');
    else if (next === 'stage:sofa') state = createRace(ctx, 'sofa');
    else if (next === 'stage:fridge') state = createRace(ctx, 'fridge');
    else if (next === 'stage:loop' || next === 'stage:hot') state = createRace(ctx, next === 'stage:hot' ? 'hot' : 'loop');
    else state = createStub(ctx, STAGES[next.split(':')[1]]?.name || next);
    fade.classList.remove('on');
  }, 300);
}
function createStub(ctx, label) {
  const { scene, ui, go } = ctx; scene.background = new THREE.Color(0xcfeedd);
  const root = new THREE.Group(); scene.add(root);
  import('./voxel/toolkit.js').then(T => { T.lights(scene, {}); const k = T.makeKid(); k.root.scale.setScalar(1.4); root.add(k.root); const c = T.makeCar('zoomy'); c.g.position.set(1.5, 0, 0); root.add(c.g); root.userData = { k, c }; });
  camera.position.set(0, 4, 9); camera.lookAt(0, 1.5, 0);
  const dbg = document.createElement('div'); dbg.className = 'dbg'; ui.appendChild(dbg);
  const back = document.createElement('button'); back.className = 'backbtn'; back.textContent = 'BACK HOME'; back.onclick = () => go('house'); ui.appendChild(back);
  const s = document.createElement('div'); s.className = 'stub'; s.innerHTML = '<h2>'+label+'</h2><p>Race arrives in the next milestone</p>'; ui.appendChild(s);
  const pads = document.createElement('div'); pads.className = 'pads'; pads.style.setProperty('--cs', [0.85, 1, 1.2][Save.settings.controls]);
  pads.innerHTML = '<button class="pad jump">JUMP</button><button class="pad boost">BOOST</button><button class="pad brake">BRAKE</button>'; ui.appendChild(pads);
  [['jump', '.jump'], ['boost', '.boost'], ['brake', '.brake']].forEach(([n, q]) => bindPad(pads.querySelector(q), n));
  let t = 0;
  return {
    update(dt) { t += dt; const u = root.userData; if (!u.k) return; const m = Math.hypot(Input.ax, Input.ay);
      if (m > 0.1) { u.c.g.position.x += Input.ax * dt * 4; u.c.g.position.z += Input.ay * dt * 4; u.c.g.rotation.y = Math.atan2(Input.ax, Input.ay); import('./voxel/toolkit.js').then(T => T.spinWheels(u.c, dt * 8)); }
      u.c.g.position.y = Input.held.jump ? 1 : 0;
      dbg.textContent = `FPS ${loop.fps.toFixed(0)}\nstick ${Input.ax.toFixed(2)}, ${Input.ay.toFixed(2)}\nbtn ${Object.keys(Input.held).filter(k => Input.held[k]).join(',') || '-'}\nstage 1280x720`; },
    destroy() { }
  };
}
const loop = createLoop({
  update(dt) { pollInput(); if (state) state.update(dt); endFrame(); },
  render() { if (scene) renderer.render(scene, camera); }
});
loop.start();
const qs = new URLSearchParams(location.search);
(async () => {
  if (qs.has('start')) { Audio.unlock(); go(qs.get('start')); return; }
  if (qs.has('skipintro')) { Audio.unlock(); go('title'); return; }
  await playAdaIntro({ onTap: () => Audio.unlock() });
  go('title');
})();
window.__kcd = { go, Input, Save, scene, camera, get state() { return state; } };
