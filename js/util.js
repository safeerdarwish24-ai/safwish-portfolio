export const $ = (id) => document.getElementById(id);
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOutBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
export const sineInOut = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
export const ui = { modal: 0 };        // active modal overlay (zoom / overview): pages stay put
// Under 700px wide the notebook lays out for a phone: one page at a time.
export const phone = () => innerWidth < 700;

// Read-only public portfolio mode: keep UI theme/ruling/font choices in memory only.
// Set to true only for local personal editing if you want preferences persisted to localStorage.
export const ENABLE_LOCAL_PREFS = false;

const memoryPrefs = new Map();
const PREFIX = "safwish.";

export const prefs = {
  get(k, d) {
    if (memoryPrefs.has(k)) return memoryPrefs.get(k);
    if (!ENABLE_LOCAL_PREFS) return d;
    try {
      const val = localStorage.getItem(PREFIX + k);
      return val !== null ? (JSON.parse(val) ?? d) : d;
    } catch { return d; }
  },
  set(k, v) {
    memoryPrefs.set(k, v);
    if (!ENABLE_LOCAL_PREFS) return;
    try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch { /* private mode */ }
  },
};

// Run fn(k) with k going 0 to 1 over ms by elapsed time, so throttled frames catch up cleanly.
export function tween(ms, fn) {
  return new Promise((done) => {
    const t0 = performance.now();
    const step = () => {
      const k = clamp((performance.now() - t0) / ms);
      fn(k);
      if (k < 1) requestAnimationFrame(step); else done();
    };
    step();
  });
}
