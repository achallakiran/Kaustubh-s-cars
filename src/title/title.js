// Title screen: bouncing logo, rotating dollhouse diorama, Kaustubh waving with Zoomy, toy buttons.
import { Audio } from '../core/audio.js';
import { Save } from '../core/save.js';
import { W, H } from '../core/scale.js';
import * as T from '../voxel/toolkit.js';
const THREE = window.THREE;
import { VERSION, BUILD_DATE, BUILD_NOTE } from '../version.js';
export const BUILD = VERSION + ' · ' + BUILD_DATE + ' · ' + BUILD_NOTE;

function logoHTML() {
  const cols = ['#ff5d73', '#ff9a3c', '#f6c21c', '#4fc36b', '#2aa8d0', '#7b4fd0'];
  const row = (txt, cls, off) => `<div class="row ${cls}">` + [...txt].map((c, i) => c === ' ' ? '<div class="tile gap"></div>' : `<div class="tile" style="background:${cols[(i + off) % 6]};animation-delay:${(i * 0.12).toFixed(2)}s">${c}</div>`).join('') + '</div>';
  return `<div class="logo"><div class="eyebrow">ADA STUDIOS PRESENTS</div>${row("KAUSTUBH'S", 'one', 0)}${row('CAR DREAMS', 'two', 3)}<div class="tag">Wheels with legs. Dreams with power!</div></div>`;
}

export function createTitle(ctx) {
  const { scene, camera, ui, go, toast } = ctx;
  const root = new THREE.Group(); scene.add(root);
  scene.background = new THREE.Color(0xb9a4ee); scene.fog = new THREE.Fog(0xb9a4ee, 30, 70);
  const lg = new THREE.Group(); scene.add(lg); T.lights(lg.parent === scene ? scene : scene, { sky: 0xfff0ff, ground: 0x8a6fb0, hemi: 0.9, pos: [-10, 22, 14], ext: 16 });
  // dreamy floaters
  const stars = []; for (let i = 0; i < 26; i++) { const s = T.makeStar(); s.scale.setScalar(0.3 + Math.random() * 0.4); s.position.set((Math.random() - 0.5) * 34, Math.random() * 14 - 2, -6 - Math.random() * 14); root.add(s); stars.push(s); }
  // diorama: cutaway dollhouse (floor slabs, back wall, side wall, rooms in colours)
  const house = new THREE.Group(); root.add(house); house.position.set(1.6, 0.2, -1); house.scale.setScalar(0.82);
  const floors = [[0x9ad7a1, 0], [0xf0c27a, 3.4]];
  T.WB(house, 0, -0.5, 0, 10.4, 0.5, 8.4, 0x7a5a3a);
  T.WB(house, 0, 0, 0, 10, 0.3, 8, 0xe8c58b); T.WB(house, 0, 0.3, -4, 10, 3.1, 0.3, 0xf6e7d0); T.WB(house, -5, 0.3, 0, 0.3, 3.1, 8, 0xe9d6bd);
  T.WB(house, 0, 3.4, 0, 10, 0.3, 8, 0xd9a85b); T.WB(house, 0, 3.7, -4, 10, 3.1, 0.3, 0xcbb4f0); T.WB(house, -5, 3.7, 0, 0.3, 3.1, 8, 0xd9c4f7);
  T.WB(house, 0, 6.8, -4, 10.6, 0.5, 0.5, 0xd34f4f); // roof beam
  const toy = (x, y, z, w, h, d, c) => T.WB(house, x, y, z, w, h, d, c);
  toy(-3, 0.3, -2.8, 2.4, 1.6, 1.2, 0xff6b6b); toy(0.8, 0.3, -2.6, 3.2, 1.4, 1.6, 0x4da6ff); toy(3.6, 0.3, -2.4, 1.8, 2.4, 1.6, 0xf6f6f6);
  toy(3.4, 0.3, 1, 2.6, 0.5, 2.6, 0x6dd36d); toy(-3.2, 0.3, 1.8, 2.2, 0.8, 2.2, 0xb388ff);
  toy(-3, 3.7, -2.8, 3, 1.1, 1.8, 0x4da6ff); toy(2.8, 3.7, -2.8, 1.6, 2.2, 1.2, 0x9b5de5); toy(0, 3.7, 1.8, 2.6, 0.3, 1.6, 0xff8fb8);
  
  // hero + car
  const hero = new THREE.Group(); root.add(hero); hero.position.set(-5.2, 0, 4); hero.rotation.y = 0.5; hero.scale.setScalar(1.35);
  const kid = T.makeKid(); hero.add(kid.root);
  const car = T.makeCar('zoomy'); car.g.scale.setScalar(1.0); hero.add(car.g); car.g.position.set(0.95, 1.1, 0.2); car.g.rotation.y = -0.3;
  kid.armR.rotation.x = Math.PI / 2 - 0.25 + 0; // reaches toward the car
  const base = T.WB(root, -5.2, -0.3, 4, 6.6, 0.3, 4.4, 0x7bd88f);
  camera.position.set(0, 7, 20); camera.lookAt(0, 4.2, 0);

  // DOM
  const el = document.createElement('div'); el.className = 'title';
  el.innerHTML = logoHTML() + `<div class="menu">
    <button class="btn play"><i>▶</i><span>PLAY<small>Start the dream</small></span></button>
    <button class="btn box"><i>🧸</i><span>TOY BOX<small>Your cars</small></span></button>
    <button class="btn ward"><i>👕</i><span>WARDROBE<small>Costumes</small></span></button>
    <button class="btn set"><i>⚙</i><span>SETTINGS<small>Sound and more</small></span></button></div>
    <div class="studio">ADA STUDIOS</div><div class="build">${BUILD}</div>`;
  ui.appendChild(el);
  const [bp, bb, bw, bs] = el.querySelectorAll('.btn');
  bp.onclick = () => { Audio.jingle(); go('house'); };
  bb.onclick = () => { Audio.click(); toast('Toy Box opens in a later update!'); };
  bw.onclick = () => { Audio.click(); toast('Wardrobe opens in a later update!'); };
  bs.onclick = () => { Audio.click(); settings(); };
  function settings() {
    const p = document.createElement('div'); p.className = 'panel';
    const draw = () => { p.innerHTML = `<h2>Settings</h2>
      <button class="opt" data-k="sound">Sound <b>${Save.settings.sound ? 'ON' : 'OFF'}</b></button>
      <button class="opt" data-k="controls">Button size <b>${['Small', 'Normal', 'Big'][Save.settings.controls]}</b></button>
      <button class="opt" data-k="reset">Erase progress <b>RESET</b></button>
      <button class="opt close" data-k="close">Done</button>`; };
    draw(); el.appendChild(p);
    p.onclick = e => {
      const k = e.target.closest('.opt')?.dataset.k; if (!k) return; Audio.click();
      if (k === 'sound') { Save.settings.sound = !Save.settings.sound; Audio.setEnabled(Save.settings.sound); }
      else if (k === 'controls') Save.settings.controls = (Save.settings.controls + 1) % 3;
      else if (k === 'reset') { if (p.dataset.sure) { Save.reset(); delete p.dataset.sure; toast('Progress erased'); } else { p.dataset.sure = 1; toast('Tap RESET again to confirm'); } }
      else if (k === 'close') { Save.save(); p.remove(); return; }
      Save.save(); draw();
    };
  }
  let t = 0;
  return {
    update(dt) { t += dt; house.rotation.y = -0.45 + Math.sin(t * 0.35) * 0.35; kid.armL.rotation.x = Math.PI - 0.3 + Math.sin(t * 6) * 0.45; kid.armL.rotation.z = -0.5;
      hero.position.y = Math.abs(Math.sin(t * 2.2)) * 0.12; car.g.position.y = 1.1 + Math.sin(t * 3) * 0.06; T.spinWheels(car, dt * 2);
      stars.forEach((s, i) => { s.rotation.y += dt * (0.6 + i % 3 * 0.3); s.position.y += Math.sin(t + i) * 0.004; }); },
    destroy() { scene.remove(root); scene.remove(lg); el.remove(); }
  };
}
