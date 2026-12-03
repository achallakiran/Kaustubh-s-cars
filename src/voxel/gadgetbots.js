// Gadget Grid robot drivers (voxel units, same build as the other drivers so seatChar() fits them in a kart).
// kinds: king (Robot King, crown and cape), spk (speaker head), tvh (little TV head), volt (lightning-bolt head).
import { B, M, V } from './toolkit.js';
const THREE = window.THREE;
const NEON = c => ({ emissive: c });
export function makeBot(kind) {
  const g = new THREE.Group(), legs = new THREE.Group(); g.add(legs);
  const P = { king: [0x7a5cff, 0xffd23f, 0x3ff0ff], spk: [0x26283a, 0x3ff0ff, 0xff4fd8], tvh: [0xf2f2f8, 0xff4fd8, 0x7fffb0], volt: [0x2f6fe0, 0xffe14a, 0xffe14a] }[kind] || [0x888899, 0x3ff0ff, 0xff4fd8];
  const [body, acc, glow] = P;
  B(legs, -4, 0, -1.5, 3.4, 4.4, 3.4, 0x50566e); B(legs, 0.6, 0, -1.5, 3.4, 4.4, 3.4, 0x50566e);
  B(g, -4.6, 4.4, -3, 9.2, 7.6, 6, body); B(g, -2.4, 6, 3, 4.8, 3.6, 0.4, 0x111122); B(g, -1.8, 6.6, 3.3, 1.2, 1.2, 0.3, glow, NEON(glow)); B(g, 0.6, 6.6, 3.3, 1.2, 1.2, 0.3, acc, NEON(acc));
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 5.4 * V, 11 * V, 0); a.rotation.set(-0.6, 0, s * 0.35); g.add(a); B(a, -1.2, -6, -1.2, 2.4, 6.2, 2.4, 0x9aa2bb); B(a, -1.6, -8, -1.6, 3.2, 2.2, 3.2, acc); }
  const hd = new THREE.Group(); hd.position.y = 12 * V; g.add(hd);
  if (kind === 'spk') {   // speaker cabinet head with two cones
    B(hd, -4.6, 0, -4, 9.2, 10, 8, body); B(hd, -3.2, 5.4, 4, 6.4, 4, 0.5, 0x44465a); B(hd, -2, 6.4, 4.4, 4, 2, 0.4, glow, NEON(glow)); B(hd, -2.6, 0.8, 4, 5.2, 4, 0.5, 0x44465a); B(hd, -1.4, 1.8, 4.4, 2.8, 2, 0.4, acc, NEON(acc));
    B(hd, -3.4, 10, -1, 1, 2, 1, 0x888899);
  } else if (kind === 'tvh') {   // retro TV head with a smiley screen and antenna
    B(hd, -5, 0, -4, 10, 8, 8, body); B(hd, -4, 1, 4, 7, 6, 0.5, 0x14142a); B(hd, -3, 4, 4.4, 1.6, 1.6, 0.3, glow, NEON(glow)); B(hd, 0.4, 4, 4.4, 1.6, 1.6, 0.3, glow, NEON(glow)); B(hd, -2.4, 2, 4.4, 3.6, 0.8, 0.3, glow, NEON(glow));
    B(hd, 3.2, 1.6, 4, 1.4, 1.4, 0.6, acc); B(hd, -2.4, 8, -0.5, 0.6, 4, 0.6, 0xcccccc, {}); B(hd, 1.8, 8, -0.5, 0.6, 4, 0.6, 0xcccccc); B(hd, -2.8, 11.6, -0.9, 1.4, 1.4, 1.4, acc, NEON(acc)); B(hd, 1.4, 11.6, -0.9, 1.4, 1.4, 1.4, acc, NEON(acc));
  } else {   // round-ish robot head with visor eyes (king and volt)
    B(hd, -4.4, 0, -4, 8.8, 7.6, 8, body); B(hd, -3.8, 2.6, 4, 7.6, 3.2, 0.5, 0x111122); B(hd, -3, 3.4, 4.4, 2.2, 1.6, 0.3, glow, NEON(glow)); B(hd, 0.8, 3.4, 4.4, 2.2, 1.6, 0.3, glow, NEON(glow)); B(hd, -1.6, 0.8, 4, 3.2, 0.8, 0.4, acc);
    B(hd, -5.2, 2, -1, 0.8, 3, 2, acc); B(hd, 4.4, 2, -1, 0.8, 3, 2, acc);
    if (kind === 'king') {   // gold crown with neon gems, purple cape
      B(hd, -4.6, 7.6, -4.2, 9.2, 1.6, 8.4, 0xffd23f, NEON(0x6a5200)); for (const x of [-4.6, -1, 2.6]) B(hd, x, 9.2, -0.8, 2, 2.6, 2, 0xffd23f, NEON(0x6a5200)); B(hd, -0.6, 8, 4.2, 1.2, 1.2, 0.4, 0xff4fd8, NEON(0xff4fd8));
      B(g, -4.8, 2, -4.2, 9.6, 10, 1, 0x4a1d8a);
    } else {   // volt: a lightning bolt on top
      B(hd, -0.6, 7.6, -0.6, 1.4, 2.6, 1.2, acc, NEON(acc)); B(hd, -0.2, 10, -0.6, 2.2, 1.2, 1.2, acc, NEON(acc)); B(hd, 1.2, 11, -0.6, 1.2, 2.6, 1.2, acc, NEON(acc));
    }
  }
  g.userData.legs = legs; g.userData.head = hd; return g;
}
