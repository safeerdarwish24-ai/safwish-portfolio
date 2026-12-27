// Notebook theme & chapter menu: click "Aa" in the top-right corner (or right-click an open page).
import { $, prefs, ui } from "./util.js";
import { book, loadArt } from "./book.js";
import { placePages, CHAPTERS } from "./pages.js";
import { whenIdle } from "./turn.js";

const flat = $("flat"), panel = $("look");
export const COVERS = { black: "#17181b", navy: "#16264f", red: "#8c1f1a", green: "#1b4a34", tan: "#a9713c" };
const RULES = ["plain", "lines", "grid"];
const TYPE_STYLES = [
  ["editorial", "editorial", "var(--serif)"],
  ["serif", "serif", "var(--serif)"],
  ["mono", "mono", "var(--mono)"],
];

let api = null, status = null;

export function applyLook() {
  const rule = prefs.get("rule", "plain");
  flat.dataset.rule = RULES.includes(rule) ? rule : "plain";
  const type = prefs.get("type", "editorial");
  flat.dataset.type = TYPE_STYLES.some(([id]) => id === type) ? type : "editorial";
}

function setCover(c) {
  if (c === book.color || !COVERS[c]) return;
  whenIdle(async () => {
    try { await loadArt(c); } catch { return note("that cover could not be loaded"); }
    prefs.set("cover", c);
    placePages();
    markLook();
  });
}

const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const note = (t) => { if (status) status.textContent = t; };

function row(label, kids, cls = "") {
  const r = make("div", "lrow " + cls), v = make("div", "lvals");
  v.append(...kids); r.append(make("span", "llabel", label), v);
  return r;
}

export function markLook() {
  const rule = prefs.get("rule", "plain");
  const type = prefs.get("type", "editorial");
  for (const b of document.querySelectorAll("[data-cover]")) b.classList.toggle("on", b.dataset.cover === book.color);
  for (const b of document.querySelectorAll("[data-rule]")) b.classList.toggle("on", b.dataset.rule === rule);
  for (const b of document.querySelectorAll("[data-type]")) b.classList.toggle("on", b.dataset.type === type);
}

export function coverButtons() {
  return Object.entries(COVERS).map(([c, hex]) => {
    const b = make("button", "swatch");
    b.type = "button";
    b.dataset.cover = c;
    b.title = c;
    b.setAttribute("aria-label", `${c} cover`);
    b.style.background = hex;
    b.addEventListener("click", () => setCover(c));
    return b;
  });
}

function typeButtons() {
  return TYPE_STYLES.map(([id, label, font]) => {
    const b = make("button", "lopt", label);
    b.type = "button";
    b.dataset.type = id;
    b.style.fontFamily = font;
    b.addEventListener("click", () => { prefs.set("type", id); applyLook(); markLook(); });
    return b;
  });
}

function build() {
  const cs = coverButtons();
  const rs = RULES.map((r) => {
    const b = make("button", "lopt", r);
    b.type = "button";
    b.dataset.rule = r;
    b.addEventListener("click", () => { prefs.set("rule", r); applyLook(); markLook(); });
    return b;
  });
  const ts = typeButtons();
  const js = CHAPTERS.map((ch) => {
    const b = make("button", "lopt", ch.label);
    b.type = "button";
    b.addEventListener("click", () => { closeLook(); api.goTo(ch.spread); });
    return b;
  });
  status = make("div", "lstatus", "darwishlab · read-only portfolio notebook");
  panel.replaceChildren(
    row("cover", cs, "mid"),
    row("pages", rs),
    row("type", ts),
    row("jump", js, "sect"),
    status,
  );
  markLook();
}

export function openLook() {
  if (ui.modal || book.state !== "open") return;
  if (!panel.hidden) { closeLook(); return; }
  build();
  const R = book.meta.open.rightPage;
  panel.style.right = ((1 - R.x - R.w) * 100 + 1.6).toFixed(2) + "%";
  panel.style.top = (R.y * 100 + 7.2).toFixed(2) + "%";
  panel.hidden = false;
}

export function closeLook() { panel.hidden = true; }
export const lookOpen = () => !panel.hidden;

export function initLook(a) {
  api = a;
  applyLook();
  flat.addEventListener("click", (e) => {
    if (e.target.closest?.(".aa")) { e.preventDefault(); openLook(); }
  });
  flat.addEventListener("safwish-press", (e) => {
    const t = e.detail.target;
    if (!(t instanceof Element) || !t.closest(".aa")) closeLook();
  });
  flat.addEventListener("contextmenu", (e) => {
    if (e.target.closest?.("a")) return;
    e.preventDefault();
    if (panel.hidden) openLook(); else closeLook();
  });
  addEventListener("pointerdown", (e) => {
    if (!panel.hidden && !e.target.closest?.("#look, .aa")) closeLook();
  }, true);
}
