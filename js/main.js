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
    const y = document.getElementById("year");
    if (y) y.textContent = String(new Date().getFullYear());
  });
})();
