// Read-only zoom showcase: a portfolio card lifts from its page to the centre with details and an optional link.
import { $, tween, lerp, clamp, easeInOutCubic, easeOutBack, ui } from "./util.js";
import { findEntry, cardFor, createPlate } from "./pages.js";
import { whenIdle } from "./turn.js";

const root = $("zoom"), dim = $("zDim"), card = $("zCard"), img = $("zImg"), plateBox = $("zPlate"),
      meta = $("zMeta"), eyebrow = $("zEyebrow"), year = $("zYear"), title = $("zTitle"),
      summary = $("zSummary"), tags = $("zTags"), link = $("zLink"), closeBtn = $("zClose");

let Z = null;

export const zoomed = () => !!Z;

function pose(q) {
  const z = Z;
  card.style.transform = `translate3d(${((z.from.x - z.to.x) * q).toFixed(1)}px, ${((z.from.y - z.to.y) * q).toFixed(1)}px, 0) scale(${lerp(1, z.k, q).toFixed(4)}) rotate(${(z.tilt * q).toFixed(2)}deg)`;
  const shown = clamp(1 - q);
  dim.style.opacity = (0.68 * shown).toFixed(3);
  meta.style.opacity = shown.toFixed(3);
}

export function openZoom(id) {
  if (Z || ui.modal) return;
  whenIdle(() => start(id));
}

function start(id) {
  const entry = findEntry(id), src = cardFor(id);
  if (!entry || !src || Z || ui.modal) return;
  const visual = src.querySelector(".pcard-img, .plate") || src;
  const r = visual.getBoundingClientRect();

  const W = Math.min(innerWidth * 0.84, 520);
  const H = Math.min(innerHeight * 0.42, Math.max(200, W * 0.56));
  const k = Math.max(0.25, Math.min(1, r.width / W));
  const to = { x: innerWidth / 2, y: Math.max(H / 2 + 28, innerHeight * 0.34) };

  if (entry.image) {
    img.src = entry.image;
    img.alt = entry.title;
    img.hidden = false;
    plateBox.hidden = true;
    plateBox.replaceChildren();
  } else {
    img.hidden = true;
    img.removeAttribute("src");
    plateBox.hidden = false;
    plateBox.replaceChildren(createPlate(entry));
  }

  eyebrow.textContent = entry.eyebrow || entry.category || "";
  year.textContent = entry.year || "";
  title.textContent = entry.title;
  summary.textContent = entry.summary || "";
  tags.replaceChildren(...(entry.tags || []).map((t) => {
    const s = document.createElement("span");
    s.textContent = t;
    return s;
  }));

  if (entry.link && /^(https?:|mailto:)/i.test(entry.link)) {
    link.href = entry.link;
    link.textContent = entry.linkLabel || "open link";
    link.hidden = false;
  } else {
    link.hidden = true;
    link.removeAttribute("href");
  }

  Z = {
    src,
    from: { x: r.left + r.width / 2, y: r.top + r.height / 2 },
    to,
    k,
    tilt: parseFloat(src.style.getPropertyValue("--tilt")) || 0,
    closing: false,
  };

  Object.assign(card.style, {
    width: W + "px",
    height: H + "px",
    left: to.x - W / 2 + "px",
    top: to.y - H / 2 + "px",
  });
  Object.assign(meta.style, {
    top: to.y + H / 2 + 18 + "px",
    width: Math.min(W, innerWidth * 0.9) + "px",
  });

  card.style.willChange = "transform";
  dim.style.willChange = "opacity";
  meta.style.willChange = "opacity";
  ui.modal++;
  root.hidden = false;
  src.style.visibility = "hidden";
  pose(1);
  tween(310, (t) => { if (Z && !Z.closing) pose(1 - easeOutBack(t)); });
  closeBtn.focus({ preventScroll: true });
}

export async function closeZoom() {
  if (!Z || Z.closing) return;
  const z = Z;
  z.closing = true;
  await tween(240, (t) => pose(easeInOutCubic(t)));
  card.style.willChange = "";
  dim.style.willChange = "";
  meta.style.willChange = "";
  z.src.style.visibility = "";
  root.hidden = true;
  img.removeAttribute("src");
  plateBox.replaceChildren();
  const prev = z.src;
  Z = null;
  ui.modal--;
  prev.focus?.({ preventScroll: true });
}

export function initZoom() {
  dim.addEventListener("click", closeZoom);
  closeBtn.addEventListener("click", closeZoom);
  addEventListener("keydown", (e) => {
    if (Z && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeZoom(); }
  }, true);
  $("flat").addEventListener("click", (e) => {
    if (ui.modal) return;
    const cardBtn = e.target.closest?.(".pcard[data-entry]");
    if (cardBtn) { e.preventDefault(); openZoom(cardBtn.dataset.entry); }
  });
}
