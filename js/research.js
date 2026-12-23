/* Hypothesis Consulting Oy: publications and media on research.html.
   Each .pub-box (the company, and one per person) has its own list and filter
   buttons. The company list shows a note while a filter has no items; a person's
   filters without items are left out. The citation bars grow in when a person's
   list is opened. */

(function () {
  "use strict";

  document.querySelectorAll(".pub-box").forEach((box) => {
    const buttons = [...box.querySelectorAll(".pub-filters button")];
    const items = [...box.querySelectorAll(".pub")];
    const empty = box.querySelector(".pubs-empty");
    const matches = (li, f) => f === "all" || li.dataset.kind === f;

    function show(btn) {
      const f = btn.dataset.filter;
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      items.forEach((li) => { li.hidden = !matches(li, f); });
      if (empty) {
        empty.hidden = items.some((li) => matches(li, f));
        empty.textContent = btn.dataset.empty;
      }
    }

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => show(btn));
      if (!empty) btn.hidden = !items.some((li) => matches(li, btn.dataset.filter));
    });
    if (empty) show(buttons[0]);
  });

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll(".person-pubs").forEach((box) => {
    const list = box.querySelector(".pubs");
    list.classList.add("pre");
    box.addEventListener("toggle", () => {
      if (box.open) requestAnimationFrame(() => requestAnimationFrame(() => list.classList.remove("pre")));
    });
  });
})();
