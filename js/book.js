// The notebook as a physical object: rendered lift frames, then a flat CSS spread whose cover swings on the spine.
// One pose function, t = 0 (shut on the desk) to t = 1 (open, filling the stage).
import { $, clamp, lerp, easeInOutCubic, sineInOut, tween, phone } from "./util.js";

const FRAMES = 20;
const STAMP_NAME = "Safwish";
const SW = 500, SH = 90;

export const book = {
  meta: null, color: null, frames: [], alpha: null,
  rest: { x: 0, y: 0 },                  // top-left of the shut book's box
  size: 250,                             // box size of the shut book on the desk
  pan: 0,                                // on a phone, 0 = left page, 1 = right page
  t: 0, state: "shut",                   // shut | moving | open
  hoverStart: 0,                         // 1 when opening began from the hovered pose
};

const el = {
  book: $("book"), lift: $("lift"), flat: $("flat"), leaf: $("leaf"), dim: $("dim"),
  tailShut: $("tailShut"), desk: $("desk"), stamp: $("stamp"), stampFlat: $("stampFlat"),
};

// CSS matrix3d that projects a w x h box onto four corner points (TL, TR, BR, BL) so the debossed title tilts with the cover.
function quad(p) {
  const s = [[0, 0], [SW, 0], [SW, SH], [0, SH]], M = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = s[i], [X, Y] = p[i];
    M.push([x, y, 1, 0, 0, 0, -x * X, -y * X, X], [0, 0, 0, x, y, 1, -x * Y, -y * Y, Y]);
  }
  for (let c = 0; c < 8; c++) {
    let r = c;
    for (let i = c + 1; i < 8; i++) if (Math.abs(M[i][c]) > Math.abs(M[r][c])) r = i;
    [M[c], M[r]] = [M[r], M[c]];
    for (let i = 0; i < 8; i++) {
      if (i === c) continue;
      const k = M[i][c] / M[c][c];
      for (let j = c; j < 9; j++) M[i][j] -= k * M[c][j];
    }
  }
  const h = M.map((row, i) => row[8] / row[i]);
  return `matrix3d(${h[0]},${h[3]},0,${h[6]},${h[1]},${h[4]},0,${h[7]},0,0,1,0,${h[2]},${h[5]},0,1)`;
}

export function stamp() {
  for (const e of [el.stamp, el.stampFlat]) {
    e.textContent = STAMP_NAME;
    e.style.fontSize = "62px";
    const w = e.scrollWidth;
    if (w > SW) e.style.fontSize = Math.floor((62 * SW) / w) + "px";
  }
}

let shown = -1;
let lastGeoKey = "", lastStampKey = "", lastBodyOpen = null, lastBodyShut = null, lastBodyMove = null;
const artCache = new Map();

async function image(src) {
  const im = new Image();
  im.draggable = false;
  await new Promise((ok, bad) => { im.onload = ok; im.onerror = () => bad(new Error("missing " + src)); im.src = src; });
  await Promise.race([im.decode().catch(() => {}), new Promise((r) => setTimeout(r, 400))]);
  return im;
}

export async function loadArt(color) {
  let art = artCache.get(color);
  if (!art) {
    const base = `art/out/${color}`;
    const jobs = [fetch(`${base}.json`).then((r) => {
      if (!r.ok) throw new Error("missing " + base + ".json");
      return r.json();
    }), image(`${base}-open.webp`), image(`${base}-cover.webp`), image(`${base}-open-plain.webp`)];
    for (let i = 0; i < FRAMES; i++) jobs.push(image(`${base}-lift-${String(i).padStart(2, "0")}.webp`));
    const [meta, openImg, coverImg, plainImg, ...frames] = await Promise.all(jobs);
    const c = document.createElement("canvas");
    c.width = c.height = 125;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(frames[0], 0, 0, 125, 125);
    art = { meta, openImg, coverImg, plainImg, frames, alpha: g.getImageData(0, 0, 125, 125).data };
    artCache.set(color, art);
  }
  const { meta, frames, alpha } = art;
  const base = `art/out/${color}`;
  book.meta = meta; book.color = color; book.frames = frames; book.alpha = alpha;
  el.lift.replaceChildren(...frames, el.stamp);
  el.stamp.className = el.stampFlat.className = "stamp " + color;
  stamp();
  shown = -1;
  lastGeoKey = "";
  lastStampKey = "";
  const abs = (f) => `url("${new URL(f, document.baseURI).href}")`;
  el.desk.style.setProperty("--open", abs(`${base}-open.webp`));
  el.desk.style.setProperty("--cover", abs(`${base}-cover.webp`));
  el.desk.style.setProperty("--plain", abs(`${base}-open-plain.webp`));
  const O = meta.open, C = meta.cover, pc = (v) => (v * 100).toFixed(3) + "%";
  el.desk.style.setProperty("--gx", pc(O.leftPage.x + O.leftPage.w));
  el.desk.style.setProperty("--gx-r", pc(1 - (O.leftPage.x + O.leftPage.w)));
  el.desk.style.setProperty("--bb", pc(O.book.y + O.book.h));
  el.desk.style.setProperty("--bb-r", pc(1 - (O.book.y + O.book.h)));
  el.desk.style.setProperty("--pb", pc(O.leftPage.y + O.leftPage.h));
  el.desk.style.setProperty("--pb-r", pc(1 - (O.leftPage.y + O.leftPage.h)));
  el.desk.style.setProperty("--cb", pc(C.closed.y + C.closed.h));
  el.desk.style.setProperty("--cb-r", pc(1 - (C.closed.y + C.closed.h)));
  draw();
}

export function geometry() {
  const w = innerWidth, h = innerHeight, O = book.meta.open, C = book.meta.cover;
  const mid = (b) => b.x + b.w / 2;
  let H = Math.min(h * 1.05, (w * 0.94) / 0.74 / 1.5), W = 1.5 * H, oL = (w - W) / 2;
  if (phone()) {
    W = Math.min((w * 0.93) / O.rightPage.w, (1.5 * h) / 0.84); H = W / 1.5;
    oL = w / 2 - lerp(mid(O.leftPage), mid(O.rightPage), book.pan) * W;
  }
  const oT = (h - H) / 2;
  const gx = O.leftPage.x + O.leftPage.w;
  const dx = (gx - 0.007 - C.closed.x) * W;
  const slide0 = w / 2 - (oL + dx + mid(C.closed) * W);
  const px = (b) => ({ x: oL + b.x * W, y: oT + b.y * H, w: b.w * W, h: b.h * H });
  return { W, H, oL, oT, dx, slide0, book: px(O.book), left: px(O.leftPage), right: px(O.rightPage) };
}

export function pose(t) {
  const g = geometry(), L = book.meta.lift, C = book.meta.cover;
  const p = t >= 1 ? 1 : easeInOutCubic(clamp(t / 0.48));
  const f = t >= 1 ? 1 : sineInOut(clamp((t - 0.38) / 0.62));
  const i = Math.round(Math.min(1, p / 0.9) * (FRAMES - 1));
  const k = book.hoverStart * (1 - clamp(p / 0.3));
  const s0 = L[0].unit * book.size * (1 + 0.035 * k);
  const s1 = L[FRAMES - 1].unit * g.W;
  const c0 = { x: book.rest.x + L[0].cx * book.size, y: book.rest.y + L[0].cy * book.size - 4 * k };
  const c1 = { x: g.oL + g.dx + C.cx * g.W + g.slide0, y: g.oT + C.cy * g.H };
  const arc = Math.sin(Math.PI * p) * 0.04 * g.H;
  const S = s0 * Math.pow(s1 / s0, p);
  const size = S / L[i].unit;
  const cx = lerp(c0.x, c1.x, p) - g.slide0 * f, cy = lerp(c0.y, c1.y, p) - arc;
  return {
    g, p, f, i, k, arc, size,
    left: cx - L[i].cx * size,
    top: cy - L[i].cy * size,
    flat: p >= 1 ? 1 : clamp((p - 0.9) / 0.1),
  };
}

export function draw() {
  if (!book.meta) return;
  const q = pose(book.t), g = q.g;
  if (q.i !== shown) {
    if (shown >= 0) book.frames[shown].style.visibility = "hidden";
    book.frames[q.i].style.visibility = "visible";
    shown = q.i;
  }
  const s = el.book.style;
  if (q.flat >= 1) {
    if (s.display !== "none") s.display = "none";
  } else {
    if (s.display === "none") s.display = "";
    s.left = q.left + "px"; s.top = q.top + "px"; s.width = s.height = q.size + "px";
    el.lift.style.rotate = q.k ? `${-q.k}deg` : "";
    const L = book.meta.lift[q.i].stamp;
    if (L) {
      const sKey = `${book.color}:${q.i}:${q.size.toFixed(1)}`;
      if (sKey !== lastStampKey) {
        lastStampKey = sKey;
        el.stamp.style.transform = quad(L.map(([x, y]) => [x * q.size, y * q.size]));
      }
    }
  }
  const fs = el.flat.style;
  const geoKey = `${book.color}:${innerWidth}x${innerHeight}:${book.pan.toFixed(4)}`;
  if (geoKey !== lastGeoKey) {
    lastGeoKey = geoKey;
    fs.left = g.oL + "px"; fs.top = g.oT + "px"; fs.width = g.W + "px"; fs.height = g.H + "px";
    fs.setProperty("--dx", g.dx + "px");
    fs.setProperty("--u", g.W / 100 + "px");
    const C = book.meta.cover.stamp;
    if (C) el.stampFlat.style.transform = quad(C.map(([x, y]) => [x * g.W, y * g.H]));
  }
  fs.transform = `translate3d(${(g.slide0 * (1 - q.f)).toFixed(1)}px, ${(-q.arc).toFixed(1)}px, 0)`;
  fs.opacity = q.flat; fs.visibility = q.flat > 0 ? "visible" : "hidden";
  el.leaf.style.transform = `rotateY(${(-180 * q.f).toFixed(2)}deg)`;
  el.leaf.style.setProperty("--shade", (1 - Math.sin(Math.PI * q.f) * 0.3).toFixed(3));
  el.tailShut.style.opacity = 1 - clamp(q.f / 0.22);
  el.flat.style.setProperty("--tail", clamp((q.f - 0.5) / 0.4));
  el.dim.style.opacity = (0.5 * q.p).toFixed(3);
  const isOpen = book.state === "open", isShut = book.state === "shut", isMoving = book.state === "moving";
  if (isOpen !== lastBodyOpen) { lastBodyOpen = isOpen; document.body.classList.toggle("is-open", isOpen); }
  if (isShut !== lastBodyShut) { lastBodyShut = isShut; document.body.classList.toggle("is-shut", isShut); }
  if (isMoving !== lastBodyMove) { lastBodyMove = isMoving; document.body.classList.toggle("is-moving", isMoving); }
}

async function run(to, ms) {
  const from = book.t;
  book.state = "moving";
  el.book.classList.add("busy");
  await tween(ms, (k) => { book.t = lerp(from, to, k); draw(); });
  book.t = to;
}

export async function open({ hovered = false, ms = 560 } = {}) {
  if (book.state !== "shut") return false;
  book.hoverStart = hovered ? 1 : 0;
  await run(1, ms);
  book.state = "open"; book.hoverStart = 0;
  draw();
  return true;
}

export async function close({ ms = 460 } = {}) {
  if (book.state !== "open") return false;
  book.hoverStart = 0;
  await run(0, ms);
  book.state = "shut";
  el.book.classList.remove("busy");
  draw();
  return true;
}

// Is this viewport point on the shut book itself (excluding transparent shadow area)?
export function onBook(x, y) {
  if (!book.alpha) return false;
  const r = { left: parseFloat(el.book.style.left), top: parseFloat(el.book.style.top), size: parseFloat(el.book.style.width) };
  const u = Math.floor(((x - r.left) / r.size) * 125), v = Math.floor(((y - r.top) / r.size) * 125);
  return u >= 0 && v >= 0 && u < 125 && v < 125 && book.alpha[(v * 125 + u) * 4 + 3] > 150;
}
