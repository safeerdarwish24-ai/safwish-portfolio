// First open: a slip of paper beside the shut book says hello, lets you name the notebook and pick its cover
// and writing, says where wins are kept, and then puts the diary on the desktop (or just opens it).
import { $, prefs } from "./util.js";
import { coverButtons, markLook } from "./look.js";

const el = $("hello"), main = $("hMain"), skip = $("hSkip");
let api = null, action = null;

export const greeting = () => !el.hidden;

async function fill() {
  $("hCovers").replaceChildren(...(await coverButtons()));
  markLook();
}

// The desktop or install step, when the app finds there is one to offer.
export function helloAction(label, fn) {
  action = fn;
  main.textContent = label;
  skip.hidden = false;
}

function done() {
  if (el.hidden) return;
  prefs.set("welcomed", true);
  el.hidden = true;
  document.body.classList.remove("greeting");
  api.done();
}

export async function hello(a) {
  api = a;
  el.hidden = false;
  document.body.classList.add("greeting");
  await fill();
}

main.addEventListener("click", async () => {
  const fn = action;
  done();
  if (fn) await fn(); else api.open();
});
skip.addEventListener("click", () => { done(); api.open(); });
