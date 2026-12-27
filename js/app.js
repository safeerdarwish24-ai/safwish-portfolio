// Safwish — curated portfolio notebook.
// One stage: shut notebook + greeting slip, open spread with real folding pages, and smooth transitions between them.
import { $, clamp, lerp, easeInOutCubic, tween, prefs, ui, phone } from "./util.js";
import { book, loadArt, draw, geometry, open, close, onBook } from "./book.js";
import { pages, slots, placePages, show, warmPages, bookmarked, spreadCount, PROFILE, allEntries } from "./pages.js";
import { whenIdle, settled, flip, flipTo, turning, onStep, debug as turnDebug } from "./turn.js";
import { initZoom, openZoom } from "./zoom.js";
import { initLook, closeLook, lookOpen, COVERS } from "./look.js";
import { hello, greeting } from "./hello.js";

const bookEl = $("book"), hint = $("hint"), headerEl = $("siteHeader"), footerEl = $("siteFooter");
const menuToggle = $("menuToggle"), siteMenu = $("siteMenu");
const menuItems = [...siteMenu.querySelectorAll('[role="menuitem"]')];

const menuOpen = () => menuToggle.getAttribute("aria-expanded") === "true";
function setMenuOpen(next, { focusToggle = false } = {}) {
  menuToggle.setAttribute("aria-expanded", String(next));
  siteMenu.setAttribute("aria-hidden", String(!next));
  siteMenu.classList.toggle("open", next);
  for (const item of menuItems) item.tabIndex = next ? 0 : -1;
  if (!next && focusToggle) menuToggle.focus({ preventScroll: true });
}
menuToggle.addEventListener("click", (e) => {
  e.stopPropagation();
  const next = !menuOpen();
  if (next) closeLook();
  setMenuOpen(next);
});
addEventListener("pointerdown", (e) => {
  if (menuOpen() && !e.target.closest?.(".menu-wrap")) setMenuOpen(false);
}, true);

function updateNav() {
  const ovOpen = !$("overview").hidden;
  let active = null;
  if (ovOpen) active = "overview";
  else if (book.state === "open") {
    if (pages.spread === 2) active = "work";
    else if (pages.spread === 4) active = "contact";
    else active = "open";
  }
  for (const btn of siteMenu.querySelectorAll("[data-nav]")) {
    const isAct = active !== null && btn.dataset.nav === active;
    if (isAct) btn.setAttribute("aria-current", "true");
    else btn.removeAttribute("aria-current");
  }
}

function updateHint() {
  if (book.state === "open" && !phone()) {
    hint.textContent = "drag corners or use ← → to turn · click outside or esc to close · Aa for themes";
  } else {
    hint.textContent = "";
  }
  updateNav();
}

// ---------------------------------------------------------------- shut book resting layout
const cardHeight = () => $("hello").scrollHeight || innerHeight * 0.5;
const topSafe = () => (headerEl?.offsetHeight || 52) + 8;
const bottomSafe = () => (greeting() && phone() ? 16 : (footerEl?.offsetHeight || 42) + 10);

function restSize() {
  const top = topSafe(), bottom = bottomSafe();
  const availH = Math.max(180, innerHeight - top - bottom);
  if (phone() && greeting()) {
    return Math.round(clamp(Math.min(innerWidth * 0.78, (availH - cardHeight() - 16) / 0.88), 120, 310));
  }
  const room = greeting() ? innerWidth / 2 - 48 : innerWidth * 0.84;
  return Math.round(clamp(Math.min(room, availH * 0.92), 170, 520));
}
function restingPlace() {
  const S = book.size, top = topSafe(), bottom = bottomSafe();
  const availH = Math.max(S * 0.8, innerHeight - top - bottom);
  if (greeting() && phone()) {
    const groupH = 0.88 * S + 14 + cardHeight();
    return {
      x: (innerWidth - S) / 2,
      y: Math.max(top - 0.04 * S, top + (availH - groupH) / 2 - 0.05 * S),
    };
  }
  const midY = top + (availH - S) / 2;
  if (greeting()) return { x: Math.max(12, innerWidth / 2 - S - 28), y: midY };
  return { x: (innerWidth - S) / 2, y: midY };
}
function settle() {
  if (book.state === "shut") { book.size = restSize(); book.rest = restingPlace(); }
  const maxHelloTop = Math.max(topSafe() + 120, Math.round(book.rest.y + book.size * 0.92));
  document.documentElement.style.setProperty("--hello-top", maxHelloTop + "px");
  draw();
  updateHint();
}
addEventListener("resize", () => { if (book.state !== "moving") settle(); });
addEventListener("safwish-spread", updateNav);

// ---------------------------------------------------------------- hover on shut book (coalesced per frame)
let hoverRaf = 0, hoverX = 0, hoverY = 0;
addEventListener("mousemove", (e) => {
  if (book.state !== "shut") return;
  hoverX = e.clientX; hoverY = e.clientY;
  if (hoverRaf) return;
  hoverRaf = requestAnimationFrame(() => {
    hoverRaf = 0;
    const on = book.state === "shut" && onBook(hoverX, hoverY);
    bookEl.classList.toggle("hover", on);
    bookEl.style.cursor = on ? "pointer" : "default";
  });
}, { passive: true });
document.addEventListener("mouseleave", () => bookEl.classList.remove("hover"));

// ---------------------------------------------------------------- phone single-page panning
let panRun = 0, panAim = null;
function panTo(v, ms = 240) {
  const from = book.pan, id = ++panRun;
  panAim = v;
  if (!phone() || from === v) { book.pan = v; return Promise.resolve(); }
  return tween(ms, (k) => { if (id === panRun) { book.pan = lerp(from, v, easeInOutCubic(k)); draw(); } });
}

onStep((dir) => {
  if (book.state !== "open" || ui.modal) return;
  closeLook();
  const at = (panAim ?? book.pan) >= 0.5 ? 1 : 0;
  if (dir > 0) {
    if (!at) panTo(1);
    else if (pages.spread + 1 < spreadCount()) { flip(1); panTo(0, 320); }
  } else if (at) {
    panTo(0);
  } else if (pages.spread > 0) {
    flip(-1);
    panTo(1, 320);
  } else {
    closeNotebook();
  }
});

function goToSpread(spread, side = 0) {
  if (book.state !== "open" || ui.modal) return;
  closeLook();
  whenIdle(() => {
    flipTo(spread);
    panTo(side, 320);
  });
}

// ---------------------------------------------------------------- open and close
async function openNotebook() {
  if (book.state !== "shut" || ui.modal) return;
  book.pan = panAim = 0;
  const hovered = bookEl.classList.contains("hover");
  bookEl.classList.remove("hover");
  await open({ hovered });
  updateHint();
}
async function closeNotebook() {
  if (book.state !== "open" || ui.modal) return;
  closeLook();
  await settled();
  if (!(await close())) return;
  settle();
}

addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (menuOpen()) { e.preventDefault(); setMenuOpen(false, { focusToggle: true }); return; }
  if (!$("overview").hidden) { e.preventDefault(); closeOverview(); return; }
  if (ui.modal) return;
  if (lookOpen()) { closeLook(); return; }
  closeNotebook();
});

bookEl.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && book.state === "shut") { e.preventDefault(); openNotebook(); }
});
bookEl.addEventListener("click", (e) => {
  if (book.state === "shut" && onBook(e.clientX, e.clientY)) openNotebook();
});

// Plain click on the surrounding desk closes the notebook.
const clearOfBook = (x, y) => {
  const b = geometry().book, pad = phone() ? 2 : b.w * 0.05;
  return x < b.x - pad || x > b.x + b.w + pad || y < b.y - pad || y > b.y + b.h + pad;
};
let deskDown = null;
addEventListener("pointerdown", (e) => {
  if (e.target.closest?.("#siteHeader")) { deskDown = null; return; }
  deskDown = book.state === "open" && e.button === 0 && clearOfBook(e.clientX, e.clientY)
    ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
}, true);
$("desk").addEventListener("click", (e) => {
  const d = deskDown; deskDown = null;
  if (book.state !== "open" || ui.modal || !d || turning()) return;
  if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || performance.now() - d.t > 700) return;
  if (clearOfBook(e.clientX, e.clientY)) closeNotebook();
});

// Table of contents jump buttons inside spreads
$("flat").addEventListener("click", (e) => {
  const btn = e.target.closest?.("[data-jump]");
  if (!btn || ui.modal) return;
  const target = Number(btn.dataset.jump);
  if (Number.isInteger(target) && target >= 0 && target < spreadCount()) {
    e.preventDefault();
    goToSpread(target, 0);
  }
});

// Ribbon tail returns smoothly to the bookmarked Contents spread.
const tailHit = $("tailHit");
tailHit.addEventListener("click", (e) => {
  e.stopPropagation();
  goToSpread(bookmarked(), 0);
});
tailHit.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); goToSpread(bookmarked(), 0); }
});

// ---------------------------------------------------------------- minimal framing & overview sheet (Darwish / DarwishLab)
const overviewEl = $("overview");
const dismissHello = () => {
  const h = $("hello");
  if (!h.hidden) { h.hidden = true; document.body.classList.remove("greeting"); }
};
function populateFraming() {
  const entries = allEntries();
  const footWork = $("footWork");
  footWork.replaceChildren(...entries.map((entry) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "foot-chip";
    b.textContent = entry.title;
    b.addEventListener("click", () => jumpFromFrame(2, entry.id));
    return b;
  }));

  $("ovBio").textContent = `${PROFILE.tagline} Built as a quiet, read-only flipbook showcase — turn the pages for the full story, selected projects, and field notes.`;
  $("ovWork").replaceChildren(...entries.map((entry) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "ov-card";
    const m = document.createElement("div");
    m.className = "ov-card-meta";
    m.textContent = `${entry.index || ""} · ${entry.year || ""}`;
    const t = document.createElement("div");
    t.className = "ov-card-title";
    t.textContent = entry.title;
    const s = document.createElement("div");
    s.className = "ov-card-sub";
    s.textContent = entry.subtitle || "";
    card.append(m, t, s);
    card.addEventListener("click", () => { closeOverview(); jumpFromFrame(2, entry.id); });
    return card;
  }));
  $("ovContact").replaceChildren(...PROFILE.contact.map((item) => {
    const wrap = document.createElement("div");
    wrap.className = "ov-link-item";
    const k = document.createElement("span");
    k.className = "k";
    k.textContent = item.label;
    wrap.append(k);
    if (item.href && /^(https?:|mailto:)/i.test(item.href)) {
      const a = document.createElement("a");
      a.href = item.href;
      a.textContent = item.text;
      if (/^https?:/i.test(item.href)) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
      wrap.append(a);
    } else {
      const p = document.createElement("span");
      p.className = "pending";
      p.textContent = item.text;
      wrap.append(p);
    }
    return wrap;
  }));
}
function openOverview() {
  if (!overviewEl.hidden) return;
  setMenuOpen(false);
  closeLook();
  overviewEl.hidden = false;
  ui.modal++;
  updateNav();
  $("ovClose").focus({ preventScroll: true });
}
function closeOverview() {
  if (overviewEl.hidden) return;
  overviewEl.hidden = true;
  ui.modal--;
  updateNav();
}
async function jumpFromFrame(spread, entryId = null) {
  closeOverview();
  if (book.state === "shut") {
    dismissHello();
    show(spread);
    const side = entryId && slots[1].querySelector(`.pcard[data-entry="${CSS.escape(entryId)}"]`) ? 1 : 0;
    await openNotebook();
    if (side) panTo(side, 280);
  } else if (book.state === "open") {
    await flipTo(spread);
    const side = entryId && slots[1].querySelector(`.pcard[data-entry="${CSS.escape(entryId)}"]`) ? 1 : 0;
    panTo(side, 280);
  }
  updateNav();
  if (entryId) openZoom(entryId);
}
for (const btn of document.querySelectorAll("[data-nav]")) {
  btn.addEventListener("click", () => {
    const target = btn.dataset.nav;
    setMenuOpen(false);
    if (target === "home") {
      closeOverview();
      if (book.state === "open") closeNotebook();
      else settle();
    } else if (target === "open") {
      closeOverview();
      if (book.state === "shut") { dismissHello(); openNotebook(); }
      else goToSpread(0, 0);
    } else if (target === "work") jumpFromFrame(2);
    else if (target === "contact") jumpFromFrame(4);
    else if (target === "overview") openOverview();
  });
}
$("ovClose").addEventListener("click", closeOverview);
$("ovDim").addEventListener("click", closeOverview);

// ---------------------------------------------------------------- start
const savedCover = prefs.get("cover", "black");
const startCover = COVERS[savedCover] ? savedCover : "black";
await loadArt(startCover).catch(() => loadArt("black"));
placePages();
show(0);
populateFraming();
initZoom();
initLook({ goTo: (spread) => goToSpread(spread, 0) });
hello({ open: openNotebook, done: settle });
settle();
document.fonts?.ready.then(() => { if (book.state === "shut") settle(); });
if ("requestIdleCallback" in window) requestIdleCallback(warmPages, { timeout: 600 });
else setTimeout(warmPages, 120);

// Minimal pose/state hook for manual inspection or automated browser checks.
window.__safwish = {
  book,
  pages,
  ui,
  turn: turnDebug,
  open: openNotebook,
  close: closeNotebook,
  goTo: goToSpread,
  pose(v) {
    book.state = v >= 1 ? "open" : v > 0 ? "moving" : "shut";
    bookEl.classList.toggle("busy", v > 0);
    book.t = v;
    draw();
    updateHint();
  },
};
