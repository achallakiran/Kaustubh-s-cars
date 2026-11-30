// Fixed 1280x720 logical stage. The layout size never changes: only a CSS transform scales it to the window.
// This also neutralises browser zoom (Ctrl +/-): the window size changes, the stage is re-fitted.
export const W = 1280, H = 720;
let scale = 1, offX = 0, offY = 0;
export function initScale() {
  const stage = document.getElementById('stage');
  const fit = () => {
    const vw = window.innerWidth, vh = window.innerHeight;
    scale = Math.min(vw / W, vh / H); offX = (vw - W * scale) / 2; offY = (vh - H * scale) / 2;
    stage.style.transform = `translate(${offX}px,${offY}px) scale(${scale})`;
    document.body.classList.toggle('portrait', vh > vw * 1.05 && vw < 900);
  };
  window.addEventListener('resize', fit); window.addEventListener('orientationchange', () => setTimeout(fit, 120));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
  fit(); return fit;
}
// client (window) coordinates -> stage coordinates
export function toStage(cx, cy) { return { x: (cx - offX) / scale, y: (cy - offY) / scale }; }
export function getScale() { return scale; }
export function isPortrait() { return document.body.classList.contains('portrait'); }

// Stop every kind of zoom: pinch, double tap, double click, ctrl+wheel, ctrl +/-/0, Safari gestures.
export function lockZoom() {
  const stop = e => e.preventDefault();
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, stop, { passive: false }));
  document.addEventListener('dblclick', stop, { passive: false });
  document.addEventListener('contextmenu', stop);
  document.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '0', '_'].includes(e.key)) e.preventDefault(); });
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 || e.scale && e.scale !== 1) e.preventDefault(); }, { passive: false });
  let last = 0;
  document.addEventListener('touchend', e => { const n = performance.now(); if (n - last < 350) e.preventDefault(); last = n; }, { passive: false });
  document.addEventListener('dragstart', stop); document.addEventListener('selectstart', stop);
}
