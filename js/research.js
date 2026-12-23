/* Hypothesis Consulting Oy: media list and personal publications on research.html.
   Filter buttons show one kind of media item at a time, and the citation bars
   grow in when a person's publications are opened. */

(function () {
  "use strict";

  const buttons = [...document.querySelectorAll(".pub-filters button")];
  const items = [...document.querySelectorAll("#media-list .pub")];

  buttons.forEach((btn) => btn.addEventListener("click", () => {
    const f = btn.dataset.filter;
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    items.forEach((li) => { li.hidden = f !== "all" && li.dataset.kind !== f; });
  }));

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll(".person-pubs").forEach((box) => {
    const list = box.querySelector(".pubs");
    list.classList.add("pre");
    box.addEventListener("toggle", () => {
      if (box.open) requestAnimationFrame(() => requestAnimationFrame(() => list.classList.remove("pre")));
    });
  });
})();
