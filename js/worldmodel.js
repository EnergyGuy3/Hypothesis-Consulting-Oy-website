/* Hypothesis Consulting Oy: Research & media world model.
   Picking a service lights up the fields of knowledge that feed it
   and names the service in the centre of the model. */

(function () {
  "use strict";

  const root = document.querySelector(".world-model");
  if (!root) return;
  const buttons = [...root.querySelectorAll(".wm-svc")];
  const fields = [...root.querySelectorAll(".wm-field")];
  const current = root.querySelector(".wm-current");
  const count = root.querySelector(".wm-count");

  function pick(btn) {
    const on = btn.dataset.fields.split(" ");
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    fields.forEach((f) => f.classList.toggle("on", on.includes(f.dataset.n)));
    current.textContent = btn.querySelector(".wm-svc-name").textContent;
    count.textContent = "draws on " + on.length + " of " + fields.length + " fields";
  }

  buttons.forEach((b) => b.addEventListener("click", () => pick(b)));
})();
