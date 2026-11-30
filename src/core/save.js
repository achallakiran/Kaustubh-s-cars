// Versioned localStorage save. Safe defaults, migrate(), never throws.
const KEY = 'kcd.save', VERSION = 1;
const defaults = () => ({
  version: VERSION,
  settings: { sound: true, music: true, graphics: 'normal', controls: 1 },
  stages: {},          // stageId -> { bestTime, bestLap, medal, difficulty }
  firstWins: {},       // stageId -> true (boss car granted once)
  cars: ['zoomy', 'hoppy', 'bubbles', 'starry'],
  car: 'zoomy',
  costumes: ['pajama'], costume: 'pajama',
  played: false
});
function migrate(d) { if (!d || typeof d !== 'object') return defaults(); const base = defaults(); const out = { ...base, ...d, settings: { ...base.settings, ...(d.settings || {}) } }; out.version = VERSION; return out; }
export const Save = {
  data: defaults(),
  load() { try { this.data = migrate(JSON.parse(localStorage.getItem(KEY))); } catch (e) { this.data = defaults(); } return this.data; },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* storage full or blocked */ } },
  reset() { this.data = defaults(); this.save(); },
  get settings() { return this.data.settings; }
};
