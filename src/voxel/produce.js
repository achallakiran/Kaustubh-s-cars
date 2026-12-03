// Frosty Fridge drivers: fruit and vegetable characters (voxel units; seatChar() fits them in a kart).
// kinds: broccoli (boss, with a frosty crown), carrot, tomato, strawberry, pea (pea pod with three peas).
import { B } from './toolkit.js';
const THREE = window.THREE;
const eyes = (g, y, z, w) => { B(g, -w - 1.2, y, z, 2.4, 2.8, 0.5, 0xffffff); B(g, w - 1.2, y, z, 2.4, 2.8, 0.5, 0xffffff); B(g, -w - 0.6, y + 0.6, z + 0.3, 1.2, 1.6, 0.4, 0x222233); B(g, w - 0.6, y + 0.6, z + 0.3, 1.2, 1.6, 0.4, 0x222233); };
const smile = (g, y, z, c) => B(g, -1.4, y, z, 2.8, 0.8, 0.4, c);
export function makeProduce(kind) {
  const g = new THREE.Group(), legs = new THREE.Group(); g.add(legs);
  B(legs, -3.6, 0, -1.4, 3, 4, 3, 0x5a8a3a); B(legs, 0.6, 0, -1.4, 3, 4, 3, 0x5a8a3a);
  const hd = new THREE.Group(); g.add(hd);
  if (kind === 'broccoli') {   // thick stalk, big floret head, frosty crown
    B(hd, -3, 4, -2.4, 6, 8, 4.8, 0x8fcf6a); for (const [x, y, z, s] of [[-6, 11, -3, 6], [0, 12, -3.4, 6.4], [-3.4, 15, -3, 6.4], [2, 10.4, -2, 5], [-7.4, 9.6, -2, 5]]) B(hd, x, y, z, s, s, s, [0x3f8f3a, 0x4aa040, 0x357a30][Math.abs(x | 0) % 3]);
    eyes(hd, 7.4, 2.5, 1.6); smile(hd, 5.4, 2.5, 0x2a5a20); for (const x of [-3.4, -0.6, 2.2]) B(hd, x, 21, -1, 1.6, 2.4, 1.6, 0xbfefff, { emissive: 0x204050 });
  } else if (kind === 'carrot') {   // orange cone body with leafy top
    for (let k = 0; k < 6; k++) { const w = 8 - k * 1.1; B(hd, -w / 2, 4 + k * 2.4, -w / 2, w, 2.4, w, k % 2 ? 0xff8a2a : 0xff9a3c); }
    for (const [x, r] of [[-1.6, 0.4], [0, 0], [1.6, -0.4]]) { const lf = B(hd, x - 0.5, 18.4, -0.5, 1, 6, 1, 0x4aa040); lf.rotation.z = r; }
    eyes(hd, 11, 3.4, 1.8); smile(hd, 8.8, 3.6, 0xb04a10);
  } else if (kind === 'tomato') {   // round red with a green star top
    B(hd, -5, 4, -5, 10, 9, 10, 0xff3a3a); B(hd, -5.6, 5.4, -4.4, 11.2, 6, 8.8, 0xf03030); B(hd, -3, 13, -3, 6, 0.8, 6, 0x3f8f3a); B(hd, -0.5, 13.6, -0.5, 1, 2.4, 1, 0x3f8f3a);
    eyes(hd, 9, 5, 2); smile(hd, 6.6, 5.1, 0x8a1010); B(hd, -4.4, 7.4, 5, 1.6, 1, 0.3, 0xff9a9a); B(hd, 2.8, 7.4, 5, 1.6, 1, 0.3, 0xff9a9a);
  } else if (kind === 'strawberry') {   // red heart-ish berry with seeds and leaves
    B(hd, -4.6, 4, -4, 9.2, 4, 8, 0xe8304a); B(hd, -5, 8, -4.4, 10, 5, 8.8, 0xf0384f); B(hd, -3.4, 2, -3, 6.8, 2, 6, 0xd8283f);
    for (const [x, y] of [[-3, 6], [1.6, 6.4], [-1, 9], [3, 10], [-3.6, 11]]) B(hd, x, y, 4.1, 0.6, 0.9, 0.3, 0xffe680);
    for (const r of [-0.6, 0, 0.6]) { const lf = B(hd, -2, 13, -2, 4, 1, 4, 0x4aa040); lf.rotation.y = r; } eyes(hd, 9.4, 4.5, 1.8); smile(hd, 7.6, 4.6, 0x8a1020);
  } else {   // pea pod with three peas peeking out
    B(hd, -3, 4, -2.6, 6, 15, 5.2, 0x7fcf5a); B(hd, -2.2, 5, 2.6, 4.4, 13, 0.4, 0x5aa040);
    for (const y of [6, 10.2, 14.4]) B(hd, -1.8, y, 2.2, 3.6, 3.6, 1.6, 0xa8e868);
    B(hd, -2.8, 10.8, 3.9, 1, 1.2, 0.3, 0x222233); B(hd, 1.8, 10.8, 3.9, 1, 1.2, 0.3, 0x222233); B(hd, -0.6, 18.6, -0.6, 1.2, 3, 1.2, 0x4aa040);
  }
  g.userData.legs = legs; g.userData.head = hd; return g;
}
