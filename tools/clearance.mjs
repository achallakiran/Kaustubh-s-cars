// Track clearance audit for the Loop-de-Loop Speedway.
// Two pieces of track that are >= MINPATH metres apart along the path must not touch:
// either their edges are >= GAP metres apart sideways, or they are >= VSEP metres apart in height.
// Run: node tools/clearance.mjs [loop|gadget|sofa|fridge]   (exit code 1 when there are violations)
globalThis.window = globalThis.window || { THREE: {} };
const which = process.argv[2] || 'loop';
const build = which === 'gadget' ? (await import('../src/race/gadgetTrack.js')).buildGadgetTable : which === 'fridge' ? (await import('../src/race/fridgeTrack.js')).buildFridgeTable : which === 'sofa' ? (await import('../src/race/sofaTrack.js')).buildSofaTable : (await import('../src/race/loopTrack.js')).buildLoopTable;
const MINPATH = 30, GAP = 1.5, VSEP = 6;
const r = build(), T = r.TABLE, N = T.length, step = r.LAPLEN / N, skip = Math.round(MINPATH / step);
const bad = new Map();
for (let i = 0; i < N; i += 2) for (let j = i + skip; j < N; j += 2) {
  if (N - (j - i) < skip) continue;
  const a = T[i], b = T[j], dh = Math.hypot(a.x - b.x, a.z - b.z), dy = Math.abs(a.y - b.y), gap = dh - a.hw - b.hw;
  if (gap < GAP && dy < VSEP) { const k = Math.round(a.d / 10) * 10 + '~' + Math.round(b.d / 10) * 10; const o = bad.get(k); if (!o || gap < o.gap) bad.set(k, { gap: +gap.toFixed(1), dy: +dy.toFixed(1), lpA: +a.lp.toFixed(2), lpB: +b.lp.toFixed(2) }); }
}
console.log(`lap ${r.LAPLEN.toFixed(0)} m, loops at`, r.spans.map(s => `${s.a.toFixed(0)}-${s.b.toFixed(0)}`).join(', '));
console.log(bad.size ? `${bad.size} violations:` : 'clearance OK');
[...bad.entries()].slice(0, 30).forEach(([k, v]) => console.log(' ', k, JSON.stringify(v)));
process.exit(bad.size ? 1 : 0);
