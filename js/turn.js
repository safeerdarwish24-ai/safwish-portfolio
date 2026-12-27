// Turning a page: real folding geometry on live DOM.
//
// "Turn coordinates": u from the spine toward the edge being turned, v down the page.
// dir = +1 turns the right page forward, -1 turns the left page back.
import { $, clamp, ui, phone } from "./util.js";
import { book, geometry } from "./book.js";
import { pages, slots, pageEl, stash, tidy, spreadCount, bookmarked } from "./pages.js";

const flatEl = $("flat"), layer = $("turn");
const cur = $("tCur"), curPaper = $("tCurPaper"), cast = $("tCast"), castG = $("tCastG");
const rib = $("tRib"), ribG = $("tRibG"), NONE = "polygon(0 0, 0 0, 0 0)";
const drop = $("tDrop"), flap = $("tFlap"), flapPaper = $("tFlapPaper"), curl = $("tCurl"), curlG = $("tCurlG");

let T = null;                 // the page in the air, if any
let pendingTurn = null;       // single coalesced next turn (avoids stacking animations)
const idle = [];              // callbacks waiting for a resting spread
let peelBlocked = false, wheelQuiet = 0, wheelIgnoreUntil = 0;
let metricsCache = null, metricsKey = "";
let hoverRaf = 0, hoverEv = null, dragRaf = 0, dragEv = null, wheelRaf = 0, wheelDx = 0;

export const turning = () => !!T;
let stepBy = () => {};
export const onStep = (fn) => { stepBy = fn; };

function metrics() {
  const key = `${innerWidth}x${innerHeight}:${book.pan.toFixed(4)}:${book.color}`;
  if (metricsCache && metricsKey === key) return metricsCache;
  const g = geometry(), O = book.meta.open, W = g.W, H = g.H;
  const px = (b) => ({ x: b.x * W, y: b.y * H, w: b.w * W, h: b.h * H });
  const R = px(O.rightPage), L = px(O.leftPage);
  metricsKey = key;
  return (metricsCache = { W, H, L, R, sx: R.x, y0: R.y, w: R.w, h: R.h, oL: g.oL, oT: g.oT, u: W / 100 });
}
const local = (e, m) => ({ x: e.clientX - m.oL, y: e.clientY - m.oT });

// ---------------------------------------------------------------- geometry
function pagePoly(m, dir) {
  const r = m.u * 2.2, X = (u) => m.sx + dir * u, pts = [[X(0), m.y0]];
  for (let i = 0; i <= 6; i++) { const a = (Math.PI / 2) * (i / 6); pts.push([X(m.w - r + r * Math.sin(a)), m.y0 + r - r * Math.cos(a)]); }
  for (let i = 0; i <= 6; i++) { const a = (Math.PI / 2) * (i / 6); pts.push([X(m.w - r + r * Math.cos(a)), m.y0 + m.h - r + r * Math.sin(a)]); }
  pts.push([X(0), m.y0 + m.h]);
  return pts;
}

function clipPoly(poly, n, M, s) {
  const out = [], f = (q) => s * ((q[0] - M.x) * n.x + (q[1] - M.y) * n.y);
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}

const css = (poly) => (poly.length < 3 ? "polygon(0 0, 0 0, 0 0)"
  : "polygon(" + poly.map((q) => `${q[0].toFixed(1)}px ${q[1].toFixed(1)}px`).join(",") + ")");

function box(el, b, side, m) {
  const s = el.style;
  s.left = b.x + "px"; s.top = b.y + "px"; s.width = b.w + "px"; s.height = b.h + "px";
  s.backgroundSize = `${m.W}px ${m.H}px`;
  s.backgroundPosition = `${-b.x}px ${-b.y}px`;
  el.classList.toggle("right", side === 1); el.classList.toggle("left", side === 0);
}

function render() {
  const { m, dir, C, P, poly, tall } = T;
  const cx = m.sx + dir * C.u, cy = m.y0 + C.v;
  const px = m.sx + dir * P.u, py = m.y0 + P.v;
  const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy);
  const folded = d > 0.75;
  if (folded !== T.folded) {
    T.folded = folded;
    const disp = folded ? "" : "none";
    cast.style.display = drop.style.display = curl.style.display = disp;
    if (!folded) cur.style.clipPath = "none";
  }
  if (!folded) {
    if (T.rib) rib.style.clipPath = T.rib === "leave" ? "none" : NONE;
    return;
  }

  const prog = clamp((m.w - P.u) / (2 * m.w));
  const nx = dx / d, ny = dy / d;
  const Mx = (cx + px) * 0.5, My = (cy + py) * 0.5;
  const n = { x: nx, y: ny }, M = { x: Mx, y: My };
  const still = clipPoly(poly, n, M, 1), over = clipPoly(poly, n, M, -1);
  const mn = Mx * nx + My * ny;
  const landed = new Array(over.length);
  const mirrorOver = new Array(over.length);
  const sx2 = 2 * m.sx;
  let depth = 1;
  for (let i = 0; i < over.length; i++) {
    const q = over[i];
    const k2 = 2 * (q[0] * nx + q[1] * ny - mn);
    const rx = q[0] - k2 * nx, ry = q[1] - k2 * ny;
    landed[i] = [rx, ry];
    mirrorOver[i] = [sx2 - q[0], q[1]];
    const dep = (rx - Mx) * nx + (ry - My) * ny;
    if (dep > depth) depth = dep;
  }

  cur.style.clipPath = css(still);
  cast.style.clipPath = css(over);
  flap.style.clipPath = css(mirrorOver);
  const a = 1 - 2 * nx * nx, b = 2 * nx * ny, e = 1 - 2 * ny * ny;
  flap.style.transform = `matrix(${(-a).toFixed(4)},${b.toFixed(4)},${(-b).toFixed(4)},${e.toFixed(4)},${(a * sx2 + 2 * mn * nx).toFixed(1)},${(-b * sx2 + 2 * mn * ny).toFixed(1)})`;
  curl.style.clipPath = css(landed);
  if (T.rib) rib.style.clipPath = T.rib === "leave" ? css(still) : css(landed);
  if (T.rib === "arrive") {
    const t = clamp((prog - 0.86) / 0.14);
    const op = (t * t * (3 - 2 * t)).toFixed(3);
    if (op !== T.ribOp) { T.ribOp = op; rib.style.opacity = op; }
  }

  const k = clamp(d / (0.16 * m.w)) * clamp((1 - prog) / 0.1);
  const ang = Math.atan2(ny, nx);
  const cg = curlG.style, sg = castG.style;
  cg.left = Mx.toFixed(1) + "px"; cg.top = (My - tall * 0.5).toFixed(1) + "px";
  cg.width = depth.toFixed(1) + "px"; cg.transform = `rotate(${ang.toFixed(4)}rad)`;
  sg.left = Mx.toFixed(1) + "px"; sg.top = (My - tall * 0.5).toFixed(1) + "px";
  sg.width = Math.min(0.42 * m.w, 0.34 * d + 0.04 * m.w).toFixed(1) + "px";
  sg.transform = `rotate(${(ang + Math.PI).toFixed(4)}rad)`;
  const kop = k.toFixed(3);
  if (kop !== T.kop) { T.kop = kop; curl.style.opacity = kop; cast.style.opacity = kop; }
}

// ---------------------------------------------------------------- one turn
function start(dir, gy, mode, to) {
  if (T || book.state !== "open") return null;
  const next = to ?? pages.spread + dir;
  if (next < 0 || next >= spreadCount()) return null;
  const m = metrics(), side = dir > 0 ? 1 : 0;
  const tall = 2 * (m.w + m.h);
  T = {
    dir, side, next, m, gy, mode, C: { u: m.w, v: gy }, P: { u: m.w, v: gy }, V: { u: 0, v: 0 },
    target: { u: m.w, v: gy }, rise: 0.05 * m.h, boost: 1, over: false, samples: [], wv: 0,
    poly: pagePoly(m, dir), tall, folded: null, kop: "", ribOp: "",
    rTop: Math.hypot(m.w, gy), rBot: Math.hypot(m.w, m.h - gy),
    last: performance.now(),
  };
  curlG.style.height = castG.style.height = tall + "px";
  drop.style.filter = "";
  T.curEl = slots[side].firstElementChild;
  T.underEl = pageEl(next, side);
  T.flapEl = pageEl(next, 1 - side);
  box(curPaper, side ? m.R : m.L, side, m); curPaper.replaceChildren(T.curEl);
  slots[side].replaceChildren(T.underEl);
  box(flapPaper, side ? m.L : m.R, 1 - side, m); flapPaper.replaceChildren(T.flapEl);
  layer.classList.add("on");
  flatEl.classList.add("turning-" + (side ? "r" : "l"));
  document.body.classList.add("is-turning");
  const mark = bookmarked();
  T.rib = pages.spread === mark ? "leave" : next === mark ? "arrive" : null;
  rib.style.display = T.rib ? "block" : ""; rib.style.opacity = "";
  if (T.rib) {
    const leave = T.rib === "leave", mine = leave ? side : 1 - side;
    ribG.className = mine ? "right" : "left";
    rib.style.zIndex = leave ? 1 : 4;
    flatEl.dataset.rib = mine ? "l" : "r";
  }
  render();
  requestAnimationFrame(tick);
  return T;
}

function end(over) {
  const { side, next } = T;
  if (over) {
    const old = slots[1 - side].firstElementChild;
    slots[1 - side].replaceChildren(T.flapEl);
    stash(old); stash(T.curEl);
    pages.spread = next;
  } else {
    slots[side].replaceChildren(T.curEl);
    stash(T.underEl); stash(T.flapEl);
  }
  layer.classList.remove("on");
  flatEl.classList.remove("turning-r", "turning-l");
  document.body.classList.remove("is-turning");
  delete flatEl.dataset.rib; rib.style.display = "";
  T = null;
  tidy();
  if (pendingTurn !== null) {
    const next = pendingTurn;
    pendingTurn = null;
    if (next.kind === "spread") {
      if (next.value !== pages.spread && book.state === "open") {
        const t = start(next.value > pages.spread ? 1 : -1, metrics().h, "free", next.value);
        if (t) { t.over = true; t.V.u = -3.4 * t.m.w; t.rise = 0.13 * t.m.h; t.boost = 2.6; return; }
      }
    } else {
      flip(next.value);
      if (T) { T.boost = 2.6; return; }
    }
  }
  while (idle.length && !T) idle.shift()();
}

function constrain() {
  const { P, V, m, rTop, rBot } = T;
  for (const [av, r] of [[0, rTop], [m.h, rBot]]) {
    const du = P.u, dv = P.v - av, len = Math.hypot(du, dv);
    if (len <= r) continue;
    const nu = du / len, nv = dv / len;
    P.u = nu * r; P.v = av + nv * r;
    const out = V.u * nu + V.v * nv;
    if (out > 0) { V.u -= 1.15 * out * nu; V.v -= 1.15 * out * nv; }
  }
}

function step(dt) {
  const { m, P, V } = T, free = T.mode === "free";
  const k = free ? 340 * T.boost : 760, z = free ? 0.9 : 0.88, c = 2 * z * Math.sqrt(k);
  const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
  const mid = T.gy > m.h / 2 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    let tu = T.target.u, tv = T.target.v;
    if (free) {
      const prog = clamp((m.w - P.u) / (2 * m.w));
      tu = T.over ? -m.w : m.w;
      tv = T.gy + mid * Math.sin(Math.PI * prog) * T.rise;
    }
    V.u += (k * (tu - P.u) - c * V.u) * h; V.v += (k * (tv - P.v) - c * V.v) * h;
    P.u += V.u * h; P.v += V.v * h;
    constrain();
  }
  if (free) {
    const fu = T.over ? -m.w : m.w;
    if (Math.hypot(P.u - fu, P.v - T.gy) < 3.5 && Math.hypot(V.u, V.v) < 70) return true;
  }
  return false;
}

function tick(now) {
  if (!T) return;
  const dt = Math.min(0.033, Math.max(0, (now - T.last) / 1000));
  T.last = now;
  if (step(dt)) { end(T.over); return; }
  render();
  requestAnimationFrame(tick);
}

function release(vu = 0, vv = 0) {
  if (!T) return;
  const cap = 9 * T.m.w, sp = Math.hypot(vu, vv);
  if (sp > cap) { vu *= cap / sp; vv *= cap / sp; }
  T.mode = "free";
  T.rise = 0.04 * T.m.h;
  T.over = T.P.u + vu * 0.12 < 0;
  if (sp > 0) { T.V.u = vu; T.V.v = vv; }
  if (pendingTurn !== null) T.boost = 3.2;
}

export function flip(dir) {
  if (book.state !== "open") return;
  if (T && T.mode === "peel") {
    if (T.dir !== dir) { pendingTurn = { kind: "dir", value: dir }; putDown(); return; }
    T.mode = "free"; T.over = true; T.V.u = -3.4 * T.m.w; T.rise = 0.13 * T.m.h;
    return;
  }
  if (T) {
    if (T.mode === "free") {
      // Coalesce rapid clicks into at most one upcoming turn and speed up the current landing.
      pendingTurn = { kind: "dir", value: dir };
      T.boost = 3.2;
    }
    return;
  }
  const t = start(dir, metrics().h, "free");
  if (!t) return;
  t.over = true; t.V.u = -3.4 * t.m.w; t.rise = 0.13 * t.m.h;
}

function putDown() {
  if (!T) return;
  if (T.mode === "peel") { T.mode = "free"; T.over = false; T.boost = 3.2; peelBlocked = true; }
  else if (T.mode !== "free") { release(); T.boost = 3.2; }
  else T.boost = 3.2;
}

export function flipTo(spread) {
  return new Promise((done) => {
    if (book.state !== "open") return done();
    if (T) {
      // Replace any stacked target with the latest jump destination and expedite landing.
      pendingTurn = { kind: "spread", value: spread };
      idle.push(done);
      putDown();
      return;
    }
    if (spread === pages.spread) return done();
    const t = start(spread > pages.spread ? 1 : -1, metrics().h, "free", spread);
    if (!t) return done();
    t.over = true; t.V.u = -3.4 * t.m.w; t.rise = 0.13 * t.m.h;
    idle.push(done);
  });
}

export function whenIdle(fn) {
  if (!T) return fn();
  idle.push(fn);
  if (T.mode === "peel") putDown();
}

export function settled() {
  return new Promise((done) => { if (!T) return done(); pendingTurn = null; idle.push(done); putDown(); });
}

// ---------------------------------------------------------------- pointer
let press = null;
const cornerOf = (m, side) => ({ x: m.sx + (side ? m.w : -m.w), y: m.y0 + m.h });
const inPage = (q, m) => Math.abs(q.x - m.sx) <= m.w && q.y >= m.y0 && q.y <= m.y0 + m.h;
const INTERACTIVE = "#look, #tailHit, #siteHeader, #menuToggle, #siteMenu, a, button";

function grab(e, m) {
  const q = local(e, m);
  T.mode = "hand";
  T.boost = 1;
  T.grab = { x: e.clientX, y: e.clientY, P0: { ...T.P }, gain: m.w / Math.max(Math.abs(q.x - m.sx), 0.4 * m.w) };
  T.target = { ...T.P };
  T.samples = [];
}

flatEl.addEventListener("pointerdown", (e) => {
  if (book.state !== "open" || e.button !== 0 || ui.modal) return;
  if (e.target.closest?.(INTERACTIVE)) return;
  const m = metrics(), q = local(e, m);
  if (!inPage(q, m) && !T) return;
  press = {
    x: e.clientX, y: e.clientY, side: q.x >= m.sx ? 1 : 0, q, target: e.target, drag: false,
    corner: !!T && T.mode === "peel",
  };
  try { flatEl.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  if (T && (T.mode === "free" || T.mode === "wheel") && !phone()) { pendingTurn = null; grab(e, m); press.drag = true; }
});

function applyDragMove(e) {
  if (!press || book.state !== "open") return;
  if (!press.drag) {
    if (phone()) return;
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6) return;
    const m = metrics();
    if (T && T.mode === "peel") grab({ clientX: press.x, clientY: press.y }, m);
    else if (!T) {
      const v = press.q.y - m.y0;
      const gy = v > 0.72 * m.h ? m.h : v < 0.2 * m.h ? 0 : v;
      if (!start(press.side ? 1 : -1, gy, "hand")) { press = null; return; }
      grab({ clientX: press.x, clientY: press.y }, m);
    } else return;
    press.drag = true;
  }
  if (!T || T.mode !== "hand") return;
  const g = T.grab;
  T.target.u = g.P0.u + T.dir * (e.clientX - g.x) * g.gain;
  T.target.v = g.P0.v + (e.clientY - g.y);
  const now = performance.now();
  T.samples.push({ t: now, u: T.target.u, v: T.target.v });
  while (T.samples.length > 2 && now - T.samples[0].t > 80) T.samples.shift();
}

flatEl.addEventListener("pointermove", (e) => {
  if (book.state !== "open") return;
  if (!press) {
    if (ui.modal || phone()) return;
    hoverEv = e;
    if (!hoverRaf) hoverRaf = requestAnimationFrame(() => { hoverRaf = 0; if (hoverEv && !press && book.state === "open") hover(hoverEv); });
    return;
  }
  dragEv = e;
  if (!dragRaf) dragRaf = requestAnimationFrame(() => { dragRaf = 0; if (dragEv) applyDragMove(dragEv); });
});

function lift(e) {
  if (dragRaf) { cancelAnimationFrame(dragRaf); dragRaf = 0; if (dragEv) applyDragMove(dragEv); dragEv = null; }
  if (!press) return;
  const p = press; press = null;
  if (p.drag) {
    if (!T || T.mode !== "hand") return;
    const s = T.samples, now = performance.now();
    let vu = 0, vv = 0;
    if (s.length >= 2 && now - s[s.length - 1].t < 60) {
      const a = s[0], b = s[s.length - 1], dt = (b.t - a.t) / 1000;
      if (dt > 0.008) { vu = (b.u - a.u) / dt; vv = (b.v - a.v) / dt; }
    }
    release(vu, vv);
    return;
  }
  if (e.type !== "pointerup") return;
  const m = metrics(), c = cornerOf(m, p.side);
  if (phone()) {
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (Math.abs(dx) > 30 && Math.abs(dx) > 1.2 * Math.abs(dy)) return void stepBy(dx < 0 ? 1 : -1);
    if (Math.hypot(dx, dy) > 10) return;
    const plain = !p.target.closest?.(".pcard, .toc-item, .aa, a, button, #look, #tailHit, #siteHeader, #menuToggle, #siteMenu");
    if (Math.hypot(p.q.x - c.x, p.q.y - c.y) < 0.06 * m.W) return void stepBy(p.side ? 1 : -1);
    if (plain && e.clientX > innerWidth * 0.86) return void stepBy(1);
    if (plain && e.clientX < innerWidth * 0.14) return void stepBy(-1);
    flatEl.dispatchEvent(new CustomEvent("safwish-press", { detail: { target: p.target, x: e.clientX, y: e.clientY } }));
    return;
  }
  if (p.corner || Math.hypot(p.q.x - c.x, p.q.y - c.y) < 0.06 * m.W) { flip(p.side ? 1 : -1); return; }
  flatEl.dispatchEvent(new CustomEvent("safwish-press", { detail: { target: p.target, x: e.clientX, y: e.clientY } }));
}
flatEl.addEventListener("pointerup", lift);
flatEl.addEventListener("pointercancel", lift);

function hover(e) {
  const m = metrics(), q = local(e, m), zone = 0.06 * m.W;
  const near = [0, 1].map((side) => { const c = cornerOf(m, side); return Math.hypot(q.x - c.x, q.y - c.y); });
  if (peelBlocked && near[0] > zone * 1.3 && near[1] > zone * 1.3) peelBlocked = false;
  if (T && T.mode === "peel") {
    if (near[T.side] > zone * 1.25 || !inPage(q, m)) { T.mode = "free"; T.over = false; return; }
    T.target.u = Math.min(m.w - 1, T.dir * (q.x - m.sx));
    T.target.v = Math.min(m.h - 1, q.y - m.y0);
    return;
  }
  if (T || peelBlocked || e.buttons) return;
  for (const side of [1, 0]) {
    if (near[side] < zone && inPage(q, m)) {
      const t = start(side ? 1 : -1, m.h, "peel");
      if (t) { t.target.u = Math.min(m.w - 1, t.dir * (q.x - m.sx)); t.target.v = Math.min(m.h - 1, q.y - m.y0); }
      return;
    }
  }
}
flatEl.addEventListener("pointerleave", () => { if (T && T.mode === "peel") { T.mode = "free"; T.over = false; } });

// ---------------------------------------------------------------- keys and two-finger swipe
addEventListener("keydown", (e) => {
  if (book.state !== "open" || ui.modal || e.target.closest?.("input, textarea, [contenteditable]")) return;
  const go = phone() ? stepBy : flip;
  if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
  if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
});

flatEl.addEventListener("wheel", (e) => {
  if (book.state !== "open" || ui.modal) return;
  e.preventDefault();
  const now = performance.now();
  if (now < wheelIgnoreUntil) { wheelIgnoreUntil = now + 140; return; }
  if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || !e.deltaX) return;
  if (phone()) { if (Math.abs(e.deltaX) > 12) { wheelIgnoreUntil = now + 480; stepBy(e.deltaX > 0 ? 1 : -1); } return; }
  wheelDx += clamp(e.deltaX, -90, 90);
  if (!wheelRaf) wheelRaf = requestAnimationFrame(() => {
    wheelRaf = 0;
    const dx = clamp(wheelDx, -120, 120);
    wheelDx = 0;
    const ts = performance.now();
    if (!T) { if (!start(dx > 0 ? 1 : -1, metrics().h, "wheel")) return; T.wt = ts; }
    else if (T.mode === "peel") { T.mode = "wheel"; T.target = { ...T.P }; T.wt = ts; T.wv = 0; }
    if (T.mode !== "wheel") return;
    const move = -T.dir * dx * 2.4;
    T.target.u = clamp(T.target.u + move, -T.m.w, T.m.w);
    const dt = Math.max(0.004, (ts - T.wt) / 1000);
    T.wv = 0.6 * T.wv + 0.4 * (move / dt);
    T.wt = ts;
    clearTimeout(wheelQuiet);
    wheelQuiet = setTimeout(() => {
      if (!T || T.mode !== "wheel") return;
      release(T.wv, 0);
      wheelIgnoreUntil = performance.now() + 140;
    }, 70);
  });
}, { passive: false });

export const debug = {
  hold(dir, gy, u, v) { if (!T) start(dir, gy * metrics().h, "hand"); if (T) { T.mode = "hand"; T.target = { u: u * T.m.w, v: v * T.m.h }; } return !!T; },
  release(vu = 0) { if (T) release(vu * T.m.w, 0); },
  advance(seconds) { for (let t = 0; T && t < seconds; t += 1 / 120) { if (step(1 / 120)) { end(T.over); break; } } if (T) render(); return this.state; },
  get state() { return T ? { mode: T.mode, dir: T.dir, u: T.P.u / T.m.w, v: T.P.v / T.m.h, over: T.over, queued: pendingTurn ? 1 : 0 } : null; },
};
