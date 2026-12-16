/* Hypothesis Consulting Oy: hero "growth" mark and small page behaviours.
   The mark is drawn from one eighth of the pattern and mirrored with the
   eight symmetries of a square, in the visual language of the HC logo:
   circuit traces at 0 and 45 degrees ending in terminals and leaves. */

(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  // One octant (0 <= y <= x). Each trace: points, and what sits at its end.
  const OCTANT = [
    { pts: [[0, 22], [395, 22]], end: "leaf", size: 1.0 },
    { pts: [[150, 52], [290, 52], [330, 92]], end: "leaf", size: 0.8 },
    { pts: [[110, 86], [190, 86], [224, 120], [262, 120], [322, 180]], end: "leaf", size: 1.0 },
    { pts: [[140, 112], [196, 168]], end: "open" },
    { pts: [[0, 62], [62, 62], [62, 0]], end: "none" },
  ];

  // The 8 symmetries of the square (dihedral group D4).
  const SYMMETRIES = [
    ([x, y]) => [x, y],
    ([x, y]) => [y, x],
    ([x, y]) => [-y, x],
    ([x, y]) => [-x, y],
    ([x, y]) => [-x, -y],
    ([x, y]) => [-y, -x],
    ([x, y]) => [y, -x],
    ([x, y]) => [x, -y],
  ];

  const LEAF_PATH = "M-18 0 C -6 -27 32 -31 66 0 C 32 31 -6 27 -18 0 Z";

  function el(name, attrs, parent) {
    const node = document.createElementNS(SVG_NS, name);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }

  function buildMark(svg) {
    const traces = el("g", { class: "traces" }, svg);
    const leaves = el("g", { class: "leaves" }, svg);
    const rings = el("g", { class: "rings" }, svg);
    const items = [];
    const seen = new Set();

    for (const sym of SYMMETRIES) {
      for (const t of OCTANT) {
        const pts = t.pts.map(sym);
        const key = pts.map((p) => p.join(",")).join(" ");
        const rev = pts.slice().reverse().map((p) => p.join(",")).join(" ");
        if (seen.has(key) || seen.has(rev)) continue; // traces on a mirror line
        seen.add(key);

        const d = "M" + pts.map((p) => p.join(" ")).join(" L");
        const path = el("path", { d, class: "trace" }, traces);
        const len = path.getTotalLength();
        const r0 = Math.hypot(pts[0][0], pts[0][1]);
        const item = { path, len, start: r0 / 420 * 0.9 }; // seconds
        item.dur = 0.35 + len / 520;
        item.end = item.start + item.dur;

        const [ex, ey] = pts[pts.length - 1];
        const [px, py] = pts[pts.length - 2];
        const angle = Math.atan2(ey - py, ex - px) * 180 / Math.PI;

        if (t.end === "leaf") {
          const g = el("g", {}, leaves);
          el("path", { d: LEAF_PATH, class: "leaf" }, g);
          item.leaf = { g, x: ex, y: ey, angle, size: t.size };
        }
        if (t.end !== "none") {
          const ring = el("circle", {
            cx: ex, cy: ey, r: t.end === "open" ? 10 : 12,
            class: "ring" + (t.end === "leaf" ? " on-leaf" : " open"),
          }, rings);
          item.ring = ring;
        }
        items.push(item);
      }
    }
    return items;
  }

  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const easeBack = (t) => {
    const c = 1.6;
    return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
  };
  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  function render(items, time) {
    for (const it of items) {
      const p = clamp01((time - it.start) / it.dur);
      it.path.style.strokeDasharray = it.len;
      it.path.style.strokeDashoffset = it.len * (1 - ease(p));
      if (it.ring) {
        const q = clamp01((time - it.end + 0.05) / 0.25);
        it.ring.style.opacity = q;
      }
      if (it.leaf) {
        const q = clamp01((time - it.end) / 0.6);
        const s = it.leaf.size * easeBack(q);
        it.leaf.g.setAttribute(
          "transform",
          `translate(${it.leaf.x} ${it.leaf.y}) rotate(${it.leaf.angle}) scale(${q === 0 ? 0 : s})`
        );
      }
    }
  }

  function init() {
    const svg = document.getElementById("growth");
    if (!svg) return;
    const items = buildMark(svg);
    const total = Math.max(...items.map((i) => i.end)) + 0.7;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (still) {
      render(items, total);
      return;
    }
    render(items, 0);
    let t0 = null;
    const frame = (now) => {
      if (t0 === null) t0 = now + 250; // let the page settle first
      const t = Math.max(0, (now - t0) / 1000);
      render(items, t);
      if (t < total) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  // Header hairline once the page scrolls.
  function header() {
    const h = document.querySelector(".site-header");
    if (!h) return;
    const on = () => h.classList.toggle("scrolled", window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
  }

  document.addEventListener("DOMContentLoaded", () => {
    init();
    header();
    const y = document.getElementById("year");
    if (y) y.textContent = String(new Date().getFullYear());
  });
})();
