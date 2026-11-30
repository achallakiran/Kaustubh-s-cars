// Fixed 60 Hz simulation with interpolated rendering. Pauses when the tab is hidden.
export function createLoop({ update, render, step = 1 / 60 }) {
  let acc = 0, last = 0, raf = 0, running = false, fps = 60, frames = 0, fpsT = 0, paused = false;
  const frame = t => {
    raf = requestAnimationFrame(frame);
    const now = t / 1000; let dt = now - last; last = now; if (dt > 0.25) dt = 0.25;
    if (paused) { render(0); return; }
    acc += dt; let n = 0;
    while (acc >= step && n < 6) { update(step); acc -= step; n++; }
    if (n === 6) acc = 0;
    render(acc / step);
    frames++; fpsT += dt; if (fpsT >= 0.5) { fps = frames / fpsT; frames = 0; fpsT = 0; }
  };
  const vis = () => { if (document.hidden) { cancelAnimationFrame(raf); running = false; } else if (!running && started) { running = true; last = performance.now() / 1000; raf = requestAnimationFrame(frame); } };
  let started = false;
  document.addEventListener('visibilitychange', vis);
  return {
    start() { started = true; running = true; last = performance.now() / 1000; raf = requestAnimationFrame(frame); },
    setPaused(p) { paused = p; }, get fps() { return fps; }
  };
}
