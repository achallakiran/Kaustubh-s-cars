// Sofa Hills drivers (voxel units; seatChar() fits them in a kart): remote (Remote Royale, boss), pillow (Pillow Puff),
// yarn (Tassel, a yarn ball with a tassel), popcorn (Popcorn).
import { B, V } from './toolkit.js';
const THREE = window.THREE;
const eyes = (g, y, z, w) => { B(g, -w - 1.2, y, z, 2.4, 2.8, 0.5, 0xffffff); B(g, w - 1.2, y, z, 2.4, 2.8, 0.5, 0xffffff); B(g, -w - 0.6, y + 0.6, z + 0.3, 1.2, 1.6, 0.4, 0x222233); B(g, w - 0.6, y + 0.6, z + 0.3, 1.2, 1.6, 0.4, 0x222233); };
export function makeSofaChar(kind) {
  const g = new THREE.Group(), legs = new THREE.Group(); g.add(legs);
  B(legs, -4, 0, -1.5, 3.4, 4, 3.4, 0xf4e6ff); B(legs, 0.6, 0, -1.5, 3.4, 4, 3.4, 0xf4e6ff);
  const hd = new THREE.Group(); g.add(hd);
  if (kind === 'remote') {   // tall TV remote with colourful buttons, crown of buttons and a red LED
    B(hd, -4.4, 4, -3, 8.8, 20, 6, 0x3a3d52); B(hd, -3.4, 5, 3, 6.8, 18, 0.4, 0x2a2c3c);
    const BC = [0xff5d73, 0x7fd36b, 0xffd23f, 0x4da6ff]; for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) B(hd, -2.8 + q * 2.1, 6 + r * 2.2, 3.3, 1.5, 1.5, 0.5, BC[(r + q) % 4]);
    eyes(hd, 16, 3.3, 1.8); B(hd, -1.6, 13.4, 3.3, 3.2, 0.8, 0.4, 0xff8fb8); B(hd, -0.8, 24, -0.8, 1.6, 1.6, 1.6, 0xff2a4a, { emissive: 0xff2a4a });
    for (const x of [-4.4, -1, 2.4]) B(hd, x, 24, -2.6, 2, 2.4, 2, 0xffd23f, { emissive: 0x6a5200 });
  } else if (kind === 'pillow') {   // square puffy pillow with corner tassels
    B(hd, -6, 4, -2.6, 12, 12, 5.2, 0xffb3cf); B(hd, -5, 5, -3, 10, 10, 6, 0xffc6dc); B(hd, -0.8, 9.4, 2.9, 1.6, 1.6, 0.6, 0xff7aa8);
    for (const [x, y] of [[-6.8, 15], [5.2, 15], [-6.8, 3.4], [5.2, 3.4]]) B(hd, x, y, -0.8, 1.6, 2.2, 1.6, 0xfff1b0);
    eyes(hd, 11, 3, 2.4); B(hd, -1.4, 7.6, 3, 2.8, 0.8, 0.4, 0xd94a7a);
  } else if (kind === 'yarn') {   // lilac yarn ball with a tassel on top
    B(hd, -5, 4, -4, 10, 10, 8, 0xc9a7ff); for (let k = 0; k < 4; k++) B(hd, -5.2, 5 + k * 2.4, -4.2, 10.4, 0.6, 8.4, 0xb08ae8);
    B(hd, -1, 14, -1, 2, 2, 2, 0xffd23f); for (let k = 0; k < 5; k++) B(hd, -1.6 + k * 0.7, 15.4, -0.4, 0.5, 3.6, 0.5, 0xffd23f);
    eyes(hd, 9, 4, 2.2); B(hd, -1.2, 6.4, 4, 2.4, 0.8, 0.4, 0x7a4fd6);
  } else {   // popcorn kernel: puffy white blobs on a butter-yellow base
    B(hd, -4.6, 4, -3.6, 9.2, 6, 7.2, 0xffe680); B(hd, -5.4, 9, -4, 6, 6, 7, 0xfffdf2); B(hd, -0.6, 9.6, -4, 6, 6, 7, 0xfff6dc); B(hd, -3, 13.6, -3.4, 6.4, 5, 6, 0xffffff);
    eyes(hd, 10.4, 3.2, 2.2); B(hd, -1.4, 8, 3, 2.8, 0.8, 0.4, 0xe0902a);
  }
  g.userData.legs = legs; g.userData.head = hd; return g;
}
