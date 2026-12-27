// Curated portfolio spreads for Safeer Ahmad Darwish ("Safwish").
// Edit SPREADS below to add real project screenshots, descriptions, links, or contact details.
// Every page is built safely with DOM nodes and textContent (no raw HTML injection).
import { $ } from "./util.js";
import { book } from "./book.js";

export const BOOKMARK_SPREAD = 0; // Ribbon marks the Contents spread.

export const PROFILE = {
  brand: "DarwishLab",
  name: "Safeer Ahmad Darwish",
  monogram: "Safwish",
  tagline: "Interactive notebooks, restrained interfaces, and thoughtful web artifacts.",
  contact: [
    { label: "email", text: "add email", href: null },
    { label: "github", text: "add github profile", href: null },
    { label: "linkedin", text: "add linkedin profile", href: null },
  ],
};

export const SPREADS = [
  {
    id: "intro",
    label: "contents",
    left: {
      eyebrow: "01 / intro",
      title: "DarwishLab",
      hero: true,
      subtitle: "curated portfolio notebook · safwish",
      blocks: [
        { type: "prose", text: "I’m Safeer Ahmad Darwish (DarwishLab). Welcome to a quiet corner of the web where I keep who I am, what I create, and where I’m heading." },
        { type: "prose", muted: true, text: "Think of this as a working sketchbook rather than a loud resume — designed to be paged through slowly, one spread at a time." },
        {
          type: "signature",
          name: "Safeer Ahmad Darwish",
          note: "DarwishLab · turn the corner to begin",
        },
      ],
    },
    right: {
      eyebrow: "02 / contents",
      title: "index",
      subtitle: "jump to any chapter",
      blocks: [
        {
          type: "toc",
          items: [
            { num: "01", title: "intro & contents", page: "01–02", spread: 0 },
            { num: "02", title: "who i am & focus", page: "03–04", spread: 1 },
            { num: "03", title: "selected work", page: "05–06", spread: 2 },
            { num: "04", title: "experiments & process", page: "07–08", spread: 3 },
            { num: "05", title: "direction & colophon", page: "09–10", spread: 4 },
          ],
        },
        { type: "divider" },
        {
          type: "note",
          lead: "reading tip: ",
          text: "Drag or click any bottom corner to turn a page, use ← → keys, or click the red ribbon below anytime to return here. Tap Aa in the top-right corner to change cover colour or paper ruling.",
        },
      ],
    },
  },
  {
    id: "about",
    label: "about",
    left: {
      eyebrow: "03 / who i am",
      title: "about",
      blocks: [
        { type: "prose", text: "I care about thoughtful things built with restraint — ideas that feel human, tactile, and clear on the first look." },
        { type: "divider" },
        {
          type: "list",
          items: [
            { num: "i.", title: "clarity over noise", desc: "Say the essential thing cleanly; let spacing and craft carry the rest." },
            { num: "ii.", title: "tactile interfaces", desc: "Digital work can feel as considered and calm as paper and ink." },
            { num: "iii.", title: "curious by default", desc: "Learning through prototypes, notebooks, and small finished artifacts." },
          ],
        },
      ],
    },
    right: {
      eyebrow: "04 / focus & craft",
      title: "what i make",
      blocks: [
        { type: "prose", muted: true, text: "Core themes across this notebook — refine these entries in js/pages.js as your body of work grows." },
        {
          type: "list",
          items: [
            { num: "01", title: "digital experiences", desc: "Interactive interfaces and personal web artifacts focused on feel and usability." },
            { num: "02", title: "visual storytelling", desc: "Typography, layout, and quiet motion that give an idea its own voice." },
            { num: "03", title: "creative experiments", desc: "Small prototypes exploring how everyday tools can feel more deliberate." },
          ],
        },
        { type: "divider" },
        {
          type: "chips",
          items: [
            { text: "web craft", accent: true },
            { text: "interface design" },
            { text: "creative coding" },
            { text: "prototyping" },
            { text: "writing" },
          ],
        },
      ],
    },
  },
  {
    id: "work",
    label: "work",
    left: {
      eyebrow: "05 / selected work",
      title: "projects",
      blocks: [
        {
          type: "cards",
          items: [
            {
              id: "work-notebook",
              index: "01",
              eyebrow: "featured artifact",
              title: "Safwish Notebook",
              subtitle: "interactive portfolio flipbook",
              year: "2026",
              category: "web / interaction",
              tone: "ink",
              tilt: -1.1,
              tape: "#d9bd85",
              tapeRot: -1.8,
              summary: "This very site — a static, dependency-free flipbook refactored into a curated portfolio notebook with real folding page geometry, responsive single-page reading, five cover themes, and four paper rulings.",
              tags: ["HTML", "CSS", "ES Modules", "page-fold geometry"],
              image: null,
              link: null,
              linkLabel: "live demo",
            },
            {
              id: "work-slot-02",
              index: "02",
              eyebrow: "curated slot",
              title: "Project Slot II",
              subtitle: "ready for your next case study",
              year: "TBD",
              category: "add screenshot + link",
              tone: "sage",
              tilt: 0.9,
              tape: "#8fbcae",
              tapeRot: 1.5,
              summary: "Replace this entry in js/pages.js with a real project title, screenshot path (image), short story, tags, and live/repo link. Clicking the taped card flies it open for a closer look.",
              tags: ["case study", "replaceable slot"],
              image: null,
              link: null,
              linkLabel: "view project",
            },
          ],
        },
      ],
    },
    right: {
      eyebrow: "06 / selected work (cont.)",
      title: "archive",
      blocks: [
        {
          type: "cards",
          items: [
            {
              id: "work-slot-03",
              index: "03",
              eyebrow: "curated slot",
              title: "Project Slot III",
              subtitle: "design, code, or visual study",
              year: "TBD",
              category: "add screenshot + link",
              tone: "warm",
              tilt: -0.7,
              tape: "#d9bd85",
              tapeRot: 1.2,
              summary: "A dedicated space for another highlight — whether it is a product, essay, design system, or visual experiment. Keep descriptions concise so each spread breathes.",
              tags: ["highlight", "replaceable slot"],
              image: null,
              link: null,
              linkLabel: "open link",
            },
          ],
        },
        { type: "divider" },
        {
          type: "note",
          lead: "curating tip: ",
          text: "Click any taped card above to inspect its full detail view. Drop screenshots into art/work/ and set image in SPREADS inside js/pages.js.",
        },
      ],
    },
  },
  {
    id: "notes",
    label: "notes",
    left: {
      eyebrow: "07 / experiments",
      title: "field notes",
      blocks: [
        { type: "prose", muted: true, text: "Smaller sketches, studies, and ideas worth keeping between larger projects." },
        {
          type: "sketches",
          items: [
            { title: "paper & motion", tag: "study", body: "Exploring realistic corner curls, crease shadows, and gentle spring physics directly in DOM/CSS." },
            { title: "notebook typography", tag: "type", body: "Pairing editorial Lora serif headings with crisp Inter body copy and generous margins." },
            { title: "zero-build simplicity", tag: "craft", body: "Shipping expressive interactive sites with plain HTML, CSS, and native ES modules." },
          ],
        },
      ],
    },
    right: {
      eyebrow: "08 / process",
      title: "how i work",
      blocks: [
        {
          type: "list",
          items: [
            { num: "01", title: "observe", desc: "Start with the real feeling or problem before reaching for tools." },
            { num: "02", title: "sketch", desc: "Explore rough shapes, words, and flows quickly on paper or in code." },
            { num: "03", title: "build", desc: "Turn the strongest sketch into a crisp, working artifact that holds up in use." },
            { num: "04", title: "refine", desc: "Strip away what distracts until every transition and detail feels earned." },
          ],
        },
        { type: "divider" },
        {
          type: "note",
          lead: "notebook habit: ",
          text: "Keep a page for unfinished sparks — half the best projects start as a small margin note.",
        },
      ],
    },
  },
  {
    id: "next",
    label: "next",
    left: {
      eyebrow: "09 / where i’m heading",
      title: "next",
      blocks: [
        { type: "prose", text: "Always building toward more deliberate work — collaborations that value curiosity, clarity, and care for the final detail." },
        { type: "divider" },
        {
          type: "list",
          items: [
            { num: "→", title: "shipping meaningful tools", desc: "Projects that solve real problems with calm, memorable interfaces." },
            { num: "→", title: "sharpening craft", desc: "Going deeper into design engineering, motion, and accessible interactions." },
            { num: "→", title: "open conversations", desc: "Connecting with thoughtful makers, designers, and teams." },
          ],
        },
      ],
    },
    right: {
      eyebrow: "10 / colophon & contact",
      title: "say hello",
      blocks: [
        { type: "prose", muted: true, text: "Add your preferred contact and profile links in SPREADS inside js/pages.js:" },
        {
          type: "links",
          items: PROFILE.contact,
        },
        { type: "divider" },
        {
          type: "note",
          lead: "colophon: ",
          text: "Set in Lora and Inter on plain cream pages. Five cover themes (black, navy, red, green, tan) and optional rulings (plain, lines, grid) live under Aa.",
        },
      ],
    },
  },
];

export const CHAPTERS = SPREADS.map((s, index) => ({ label: s.label, spread: index }));

const entryMap = new Map();
for (const sp of SPREADS) {
  for (const side of [sp.left, sp.right]) {
    for (const b of side.blocks || []) {
      if (b.type === "cards") {
        for (const item of b.items) entryMap.set(item.id, item);
      }
    }
  }
}
export const findEntry = (id) => entryMap.get(id) || null;
export const allEntries = () => [...entryMap.values()];

export const pages = { spread: 0 };
export const slots = [$("slotL"), $("slotR")];
const holder = $("pre");
const built = new Map();

export const spreadCount = () => SPREADS.length;
export const bookmarked = () => BOOKMARK_SPREAD;

const make = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

export function createPlate(item) {
  const plate = make("div", "plate" + (item.tone ? ` tone-${item.tone}` : ""));
  const top = make("div", "plate-top");
  top.append(make("span", null, item.index || ""), make("span", null, item.category || ""));
  const title = make("div", "plate-title", item.title);
  const sub = make("div", "plate-sub", item.subtitle || "");
  plate.append(top, title, sub);
  return plate;
}

function renderCard(item) {
  const card = make("button", "pcard");
  card.type = "button";
  card.dataset.entry = item.id;
  card.style.setProperty("--tilt", `${item.tilt ?? 0}deg`);
  card.setAttribute("aria-label", `Inspect ${item.title}`);

  const tape = make("div", "tape");
  tape.style.setProperty("--tape", item.tape || "#d9bd85");
  tape.style.setProperty("--tape-rot", `${item.tapeRot ?? -1.5}deg`);
  card.append(tape);

  if (item.image) {
    const img = make("img", "pcard-img");
    img.src = item.image;
    img.alt = item.title;
    img.draggable = false;
    card.append(img);
  } else {
    card.append(createPlate(item));
  }

  const cap = make("div", "pcard-cap");
  cap.append(make("span", "pcard-label", item.title), make("span", "pcard-meta", item.year || ""));
  card.append(cap);
  return card;
}

function renderBlock(block) {
  if (block.type === "prose") {
    return make("p", "prose" + (block.muted ? " muted" : ""), block.text);
  }
  if (block.type === "divider") {
    return make("hr", "divider");
  }
  if (block.type === "signature") {
    const box = make("div", "sig-block");
    box.append(make("div", "sig-name", block.name), make("div", "sig-note", block.note));
    return box;
  }
  if (block.type === "note") {
    const box = make("div", "note-box");
    if (block.lead) box.append(make("strong", null, block.lead));
    box.append(document.createTextNode(block.text));
    return box;
  }
  if (block.type === "toc") {
    const nav = make("div", "toc");
    for (const it of block.items) {
      const btn = make("button", "toc-item");
      btn.type = "button";
      btn.dataset.jump = String(it.spread);
      btn.append(
        make("span", "toc-idx", it.num),
        make("span", "toc-title", it.title),
        make("span", "toc-dots"),
        make("span", "toc-pg", it.page),
      );
      nav.append(btn);
    }
    return nav;
  }
  if (block.type === "list") {
    const list = make("div", "list");
    for (const it of block.items) {
      const row = make("div", "list-row");
      const body = make("div");
      body.append(make("div", "list-title", it.title));
      if (it.desc) body.append(make("div", "list-desc", it.desc));
      row.append(make("span", "list-num", it.num), body);
      list.append(row);
    }
    return list;
  }
  if (block.type === "chips") {
    const wrap = make("div", "chips");
    for (const it of block.items) {
      wrap.append(make("span", "chip" + (it.accent ? " accent" : ""), it.text));
    }
    return wrap;
  }
  if (block.type === "cards") {
    const stack = make("div", "card-stack");
    for (const item of block.items) stack.append(renderCard(item));
    return stack;
  }
  if (block.type === "sketches") {
    const grid = make("div", "sketch-grid");
    for (const it of block.items) {
      const s = make("div", "sketch");
      const h = make("div", "sketch-head");
      h.append(make("span", "sketch-title", it.title), make("span", "sketch-tag", it.tag || ""));
      s.append(h, make("div", "sketch-body", it.body));
      grid.append(s);
    }
    return grid;
  }
  if (block.type === "links") {
    const list = make("div", "plink-list");
    for (const it of block.items) {
      const row = make("div", "plink-row");
      row.append(make("span", "k", it.label));
      if (it.href && /^(https?:|mailto:)/i.test(it.href)) {
        const a = make("a", null, it.text);
        a.href = it.href;
        if (/^https?:/i.test(it.href)) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
        row.append(a);
      } else {
        row.append(make("span", "pending", it.text));
      }
      list.append(row);
    }
    return list;
  }
  return make("div");
}

function build(spread, side) {
  const data = SPREADS[spread];
  const cfg = side ? data.right : data.left;
  const el = make("div", "page " + (side ? "right" : "left"));

  if (cfg.eyebrow) el.append(make("div", "eyebrow", cfg.eyebrow));
  if (cfg.title) el.append(make("h2", "ptitle" + (cfg.hero ? " hero" : ""), cfg.title));
  if (cfg.subtitle) el.append(make("div", "subtitle", cfg.subtitle));
  for (const b of cfg.blocks || []) el.append(renderBlock(b));

  const foot = make("div", "pfoot");
  const num = String(spread * 2 + side + 1).padStart(2, "0");
  if (side === 0) foot.append(make("span", null, num), make("span", null, "darwishlab"));
  else foot.append(make("span", null, data.label), make("span", null, num));
  el.append(foot);

  if (side === 1) {
    const aa = make("button", "aa", "Aa");
    aa.type = "button";
    aa.setAttribute("aria-label", "Appearance and navigation");
    aa.title = "Themes & chapters";
    el.append(aa);
  }

  el.dataset.spread = String(spread);
  return el;
}

export function pageEl(spread, side) {
  const key = spread + ":" + side;
  if (!built.has(key)) {
    const el = build(spread, side);
    built.set(key, el);
    holder.append(el);
  }
  return built.get(key);
}

export const stash = (el) => { if (el) holder.append(el); };

let lastMarked = null, lastSpread = -1;
const preloadedImages = new Set();

function preloadEntryImages() {
  for (const entry of entryMap.values()) {
    if (!entry.image || preloadedImages.has(entry.image)) continue;
    preloadedImages.add(entry.image);
    const im = new Image();
    im.decoding = "async";
    im.src = entry.image;
    im.decode?.().catch(() => {});
  }
}

// Pre-build all curated spreads and decode any entry images once so flipping or jumping stays instant.
export function warmPages() {
  for (let s = 0; s < spreadCount(); s++) {
    pageEl(s, 0);
    pageEl(s, 1);
  }
  preloadEntryImages();
}

// Keep all built spreads cached (only 5 curated spreads); update bookmark ribbon & nav state only on change.
export function tidy() {
  const marked = pages.spread === bookmarked();
  if (marked !== lastMarked) {
    lastMarked = marked;
    $("flat").classList.toggle("marked", marked);
  }
  if (pages.spread !== lastSpread) {
    lastSpread = pages.spread;
    dispatchEvent(new CustomEvent("safwish-spread", { detail: { spread: pages.spread } }));
  }
}

export function show(spread = pages.spread) {
  pages.spread = Math.max(0, Math.min(spread, spreadCount() - 1));
  for (const side of [0, 1]) {
    const old = slots[side].firstElementChild, el = pageEl(pages.spread, side);
    if (old !== el) { slots[side].replaceChildren(el); stash(old); }
  }
  tidy();
}

export function placePages() {
  const O = book.meta.open, pc = (v) => (v * 100).toFixed(3) + "%";
  for (const [el, b] of [[slots[0], O.leftPage], [slots[1], O.rightPage], [holder, O.rightPage]]) {
    el.style.left = pc(b.x); el.style.top = pc(b.y); el.style.width = pc(b.w); el.style.height = pc(b.h);
  }
}

export const cardFor = (id) =>
  slots.map((s) => s.querySelector(`.pcard[data-entry="${CSS.escape(id)}"]`)).find(Boolean) || null;
