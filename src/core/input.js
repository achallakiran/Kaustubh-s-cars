// Unified input: floating joystick (left half of the stage), keyboard, on-screen buttons.
// Exposes state: ax (-1..1), ay (-1..1, up = -1), and held/pressed buttons: jump, boost, brake, use.
import { toStage, W, H } from './scale.js';
export const Input = { ax: 0, ay: 0, held: {}, pressed: {}, mag: 0 };
const keys = {};
let stickEl, knobEl, stickId = null, sx = 0, sy = 0; const R = 70;
const KEYMAP = { Space: 'jump', KeyJ: 'jump', ShiftLeft: 'boost', ShiftRight: 'boost', KeyK: 'boost', KeyS: 'brake', ArrowDown: 'brake', KeyL: 'use', Enter: 'use' };
function setBtn(n, v) { if (v && !Input.held[n]) Input.pressed[n] = true; Input.held[n] = v; }
export function initInput(ui) {
  stickEl = document.createElement('div'); stickEl.className = 'stick'; stickEl.innerHTML = '<i></i>'; knobEl = stickEl.firstChild; ui.appendChild(stickEl);
  window.addEventListener('keydown', e => { keys[e.code] = true; if (KEYMAP[e.code]) setBtn(KEYMAP[e.code], true); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); });
  window.addEventListener('keyup', e => { keys[e.code] = false; if (KEYMAP[e.code]) setBtn(KEYMAP[e.code], false); });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; for (const k in Input.held) Input.held[k] = false; });
  const stage = document.getElementById('stage');
  stage.addEventListener('pointerdown', e => {
    if (e.target.closest('button,.pad,.panel')) return;
    const p = toStage(e.clientX, e.clientY);
    if (stickId !== null || p.x > W * 0.55) return;
    stickId = e.pointerId; sx = p.x; sy = p.y; stage.setPointerCapture(e.pointerId);
    stickEl.style.display = 'block'; stickEl.style.left = sx + 'px'; stickEl.style.top = sy + 'px'; knobEl.style.transform = '';
  });
  stage.addEventListener('pointermove', e => {
    if (e.pointerId !== stickId) return;
    const p = toStage(e.clientX, e.clientY); let dx = p.x - sx, dy = p.y - sy; const d = Math.hypot(dx, dy) || 1;
    if (d > R) { dx = dx / d * R; dy = dy / d * R; }
    Input.mag = Math.min(1, d / R); Input.tx = dx / R; Input.ty = dy / R; knobEl.style.transform = `translate(${dx}px,${dy}px)`;
  });
  const end = e => { if (e && e.pointerId !== undefined && e.pointerId !== stickId) return; stickId = null; Input.tx = Input.ty = 0; Input.mag = 0; stickEl.style.display = 'none'; };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end); stage.addEventListener('lostpointercapture', end);
  const reset = () => end(null); window.addEventListener('blur', reset); document.addEventListener('visibilitychange', reset);
  const tEnd = e => { if (!e.touches || e.touches.length === 0) reset(); }; window.addEventListener('touchend', tEnd, { passive: true }); window.addEventListener('touchcancel', tEnd, { passive: true });
}
export function bindPad(el, name) {
  const dn = e => { e.preventDefault(); el.classList.add('down'); setBtn(name, true); el.setPointerCapture(e.pointerId); };
  const up = e => { el.classList.remove('down'); setBtn(name, false); };
  el.addEventListener('pointerdown', dn); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
export function pollInput() {
  let ax = Input.tx || 0, ay = Input.ty || 0; if (Math.abs(ax) < 0.14) ax = 0; else ax = Math.sign(ax) * (Math.abs(ax) - 0.14) / 0.86;
  if (keys.ArrowLeft || keys.KeyA) ax -= 1; if (keys.ArrowRight || keys.KeyD) ax += 1;
  if (keys.ArrowUp || keys.KeyW) ay -= 1; if (keys.ArrowDown) ay += 1;
  const m = Math.hypot(ax, ay); if (m > 1) { ax /= m; ay /= m; }
  Input.ax = ax; Input.ay = ay;
}
export function endFrame() { Input.pressed = {}; }
