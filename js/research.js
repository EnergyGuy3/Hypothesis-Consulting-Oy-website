/* Hypothesis Consulting Oy: research and media list.
   Filter buttons show one kind of item at a time, and the citation bars
   grow in once the list scrolls into view. */

(function () {
  "use strict";

  const list = document.querySelector(".pubs");
  const buttons = [...document.querySelectorAll(".pub-filters button")];
  if (!list || !buttons.length) return;
  const items = [...list.querySelectorAll(".pub")];

  buttons.forEach((btn) => btn.addEventListener("click", () => {
    const f = btn.dataset.filter;
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    items.forEach((li) => { li.hidden = f !== "all" && li.dataset.kind !== f; });
  }));

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  list.classList.add("pre");
  const io = new IntersectionObserver((e) => {
    if (e[0].isIntersecting) { list.classList.remove("pre"); io.disconnect(); }
  }, { threshold: 0.15 });
  io.observe(list);
})();
