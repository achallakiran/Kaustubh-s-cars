// GP (F1-style) racing cars from the F1 repo's voxel builder, wrapped so the race engine can drive them like karts.
import { buildCar } from './gp/carModel.js';
import { TEAMS } from './gp/teams.js';
const THREE = window.THREE;
export { TEAMS };
export function makeGP(teamIdx = 0) {
  const team = TEAMS[teamIdx % TEAMS.length], car = buildCar(team);
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b); car.root.rotation.y = Math.PI; b.add(car.root);   // our engine drives +Z
  let dist = 0, last = performance.now() / 1000;
  return { g, b, wheels: [], flames: [], kid: null, gp: car, team,
    anim(t, v, st) { const dt = Math.min(0.1, Math.max(0, t - last)); last = t; dist += v * dt; car.update(dist * 0.5, (st && st.steer) || 0, false, t); } };
}
