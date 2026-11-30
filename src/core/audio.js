// Tiny WebAudio synth: unlock on first tap, blips and a soft jingle. No asset files.
let ctx = null, master = null, enabled = true;
export const Audio = {
  unlock() { try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination); } if (ctx.state !== 'running') ctx.resume(); } catch (e) { } },
  setEnabled(v) { enabled = v; },
  tone(f, d = 0.12, type = 'square', vol = 0.5, slide = 0, delay = 0) {
    if (!ctx || !enabled) return; const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.02);
  },
  click() { this.tone(660, 0.07, 'square', 0.35, 220); },
  pop() { this.tone(330, 0.12, 'sine', 0.6, 500); },
  back() { this.tone(440, 0.1, 'square', 0.3, -200); },
  jingle() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.5, 0, i * 0.11)); }
};
