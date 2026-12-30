/* Hypothesis Consulting Oy: small page behaviours. */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const h = document.querySelector(".site-header");
    if (h) {
      const on = () => h.classList.toggle("scrolled", window.scrollY > 8);
      on();
      window.addEventListener("scroll", on, { passive: true });
    }
    // Phone menu: the button opens and closes the full menu
    const t = document.querySelector(".nav-toggle");
    if (h && t) {
      const set = (open) => {
        h.classList.toggle("menu-open", open);
        t.setAttribute("aria-expanded", String(open));
      };
      t.addEventListener("click", () => set(t.getAttribute("aria-expanded") !== "true"));
      document.querySelectorAll("#menu a").forEach((a) => a.addEventListener("click", () => set(false)));
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
      window.addEventListener("resize", () => { if (window.innerWidth > 1020) set(false); });
    }

    const y = document.getElementById("year");
    if (y) y.textContent = String(new Date().getFullYear());
  });
})();
