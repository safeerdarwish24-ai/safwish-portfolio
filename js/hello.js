// Landing greeting slip beside the shut portfolio notebook.
import { $ } from "./util.js";
import { coverButtons, markLook } from "./look.js";

const el = $("hello"), main = $("hMain");
let api = null;

export const greeting = () => !el.hidden;

function dismiss() {
  if (el.hidden) return;
  el.hidden = true;
  document.body.classList.remove("greeting");
  api.done();
}

export function hello(a) {
  api = a;
  el.hidden = false;
  document.body.classList.add("greeting");
  $("hCovers").replaceChildren(...coverButtons());
  markLook();
}

main.addEventListener("click", () => {
  dismiss();
  api.open();
});
