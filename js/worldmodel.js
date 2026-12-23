/* Hypothesis Consulting Oy: the team model on research.html.
   Picking a service lights up the experts a typical team brings together
   and names the service in the centre. */

(function () {
  "use strict";

  const root = document.querySelector(".world-model");
  if (!root) return;
  const buttons = [...root.querySelectorAll(".wm-svc")];
  const fields = [...root.querySelectorAll(".wm-field[data-n]")];
  const current = root.querySelector(".wm-current");
  const count = root.querySelector(".wm-count");

  function pick(btn) {
    const on = btn.dataset.fields.split(" ");
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    fields.forEach((f) => f.classList.toggle("on", on.includes(f.dataset.n)));
    current.textContent = btn.querySelector(".wm-svc-name").textContent;
    count.textContent = on.length + " fields, and any other it needs";
  }

  buttons.forEach((b) => b.addEventListener("click", () => pick(b)));
})();
