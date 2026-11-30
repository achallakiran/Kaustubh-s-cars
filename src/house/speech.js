// Comic speech: starburst for sound words (VROOM!), rounded bubble with tail for sentences.
const THREE = window.THREE;
function burstPoly(n = 16, inner = 0.72) { const p = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, r = i % 2 ? inner : 1; p.push((50 + Math.cos(a) * 50 * r).toFixed(1) + '% ' + (50 + Math.sin(a) * 50 * r).toFixed(1) + '%'); } return 'polygon(' + p.join(',') + ')'; }
const POLY = burstPoly();
const v = new THREE.Vector3();
export function createSpeech(ui, camera) {
  const el = document.createElement('div'); el.className = 'sbub'; el.style.display = 'none'; ui.appendChild(el);
  let ttl = 0, kind = '', prio = 0;
  return {
    get busy() { return ttl > 0; },
    say(text, o = {}) {
      const pr = o.prio || 0; if (ttl > 0 && pr < prio) return false;
      kind = o.burst ? 'burst' : 'say'; prio = pr; ttl = o.ttl || (o.burst ? 1.1 : 2.8);
      el.className = 'sbub ' + kind; el.innerHTML = o.burst ? `<span style="clip-path:${POLY}"></span><b>${text}</b>` : `<b>${text}</b>`;
      el.style.display = 'block'; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; return true;
    },
    update(dt, worldPos) {
      if (ttl > 0) { ttl -= dt; if (ttl <= 0) { el.style.display = 'none'; prio = 0; } }
      if (ttl <= 0) return;
      v.copy(worldPos).project(camera); el.style.left = ((v.x * 0.5 + 0.5) * 1280) + 'px'; el.style.top = ((-v.y * 0.5 + 0.5) * 720 - 6) + 'px';
      el.style.opacity = ttl < 0.25 ? ttl / 0.25 : 1;
    }
  };
}
