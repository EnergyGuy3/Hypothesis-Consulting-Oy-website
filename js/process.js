/* Hypothesis Consulting Oy: "How a project runs" as a state machine.
   Five states sit on a loop. A token travels between them; at Evidence it
   sometimes loops back to refine the hypothesis, or circles once to gather
   more data, as real studies do. The list beside the diagram shows the
   active state, and clicking a state (or its button) jumps there. */

(function () {
  "use strict";

  const svg = document.getElementById("loop");
  const list = document.querySelector(".states");
  if (!svg || !list) return;
  const NS = "http://www.w3.org/2000/svg";
  const el = (n, a, p) => {
    const e = document.createElementNS(NS, n);
    for (const k in a) e.setAttribute(k, a[k]);
    if (p) p.appendChild(e);
    return e;
  };

  const items = [...list.querySelectorAll("li")];
  const names = items.map((li) => li.querySelector("button").textContent.replace(/^\d+/, "").trim());
  const N = names.length;
  const CX = 280, CY = 280, R = 190, NODE = 56;
  const ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / N;
  const pos = (i, r = R) => [CX + r * Math.cos(ang(i)), CY + r * Math.sin(ang(i))];
  const f = (n) => n.toFixed(1);

  // Arrowhead
  const defs = el("defs", {}, svg);
  const mk = (id, cls) => {
    const m = el("marker", { id, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
    el("path", { d: "M0 0 L10 5 L0 10 z", class: cls }, m);
  };
  mk("arr", "arrow-head");
  mk("arr-loop", "arrow-head loop");

  const gEdges = el("g", { class: "edges" }, svg);
  const gLabels = el("g", { class: "edge-labels" }, svg);
  const gNodes = el("g", { class: "nodes" }, svg);

  // Edges around the ring, i -> i+1
  const edges = {};
  const off = (NODE + 6) / R; // angle offset so arrows start and end at node edges
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const a1 = ang(i) + off, a2 = ang(i) + (2 * Math.PI) / N - off;
    const p1 = [CX + R * Math.cos(a1), CY + R * Math.sin(a1)];
    const p2 = [CX + R * Math.cos(a2), CY + R * Math.sin(a2)];
    const d = `M${f(p1[0])} ${f(p1[1])} A${R} ${R} 0 0 1 ${f(p2[0])} ${f(p2[1])}`;
    edges[`${i}-${j}`] = el("path", { d, class: "edge", "marker-end": "url(#arr)" }, gEdges);
  }

  // Loop back: Evidence (3) -> Hypothesis (0) through the middle
  {
    const [ex, ey] = pos(3, R - NODE - 4), [hx, hy] = pos(0, R - NODE - 4);
    const d = `M${f(ex)} ${f(ey)} C ${CX - 10} ${CY + 40}, ${CX - 60} ${CY - 40}, ${f(hx)} ${f(hy)}`;
    edges["3-0"] = el("path", { d, class: "edge loop", "marker-end": "url(#arr-loop)" }, gEdges);
    const t = el("text", { x: CX - 6, y: CY + 14, class: "edge-label" }, gLabels);
    el("tspan", { x: CX - 6 }, t).textContent = "not supported?";
    el("tspan", { x: CX - 6, dy: 20 }, t).textContent = "refine and retry";
  }
  // Self-loop on Evidence: gather more data
  {
    const [x, y] = pos(3);
    const a = ang(3), out = 1;
    const bx = x + Math.cos(a) * (NODE + 2), by = y + Math.sin(a) * (NODE + 2);
    const nx = -Math.sin(a), ny = Math.cos(a);
    const s1 = [bx + nx * 16, by + ny * 16], s2 = [bx - nx * 16, by - ny * 16];
    const c = [x + Math.cos(a) * (NODE + 62) * out, y + Math.sin(a) * (NODE + 62) * out];
    const d = `M${f(s1[0])} ${f(s1[1])} C ${f(c[0] + nx * 48)} ${f(c[1] + ny * 48)}, ${f(c[0] - nx * 48)} ${f(c[1] - ny * 48)}, ${f(s2[0])} ${f(s2[1])}`;
    edges["3-3"] = el("path", { d, class: "edge loop", "marker-end": "url(#arr-loop)" }, gEdges);
    const t = el("text", { x: f(c[0] - 4), y: f(c[1] + 22), class: "edge-label", "text-anchor": "middle" }, gLabels);
    t.textContent = "more data";
  }
  // Label for the ring's closing edge: Decision -> Hypothesis
  {
    const a = ang(4) + Math.PI / N;
    const t = el("text", { x: f(CX + (R + 26) * Math.cos(a)), y: f(CY + (R + 26) * Math.sin(a)), class: "edge-label", "text-anchor": "end" }, gLabels);
    t.textContent = "next question";
  }

  // Nodes
  const nodes = names.map((name, i) => {
    const [x, y] = pos(i);
    const g = el("g", { class: "node", transform: `translate(${f(x)} ${f(y)})`, "data-i": i }, gNodes);
    el("circle", { r: NODE + 9, class: "halo" }, g);
    el("circle", { r: NODE, class: "disc" }, g);
    const n = el("text", { y: -12, class: "node-n" }, g); n.textContent = String(i + 1);
    const t = el("text", { y: 14, class: "node-name" }, g); t.textContent = name;
    g.addEventListener("click", () => jump(i));
    return g;
  });

  const token = el("circle", { r: 7, class: "token" }, svg);
  const trail = el("circle", { r: 14, class: "token-glow" }, svg);

  // ---- state ----
  let current = 0;
  function setActive(i) {
    current = i;
    nodes.forEach((n, k) => n.classList.toggle("active", k === i));
    items.forEach((li, k) => {
      li.classList.toggle("active", k === i);
      li.querySelector("button").setAttribute("aria-expanded", String(k === i));
    });
  }
  // The token is only visible while it travels; at a state the node itself lights up.
  function placeTokenAt() {
    token.style.opacity = trail.style.opacity = "0";
  }

  items.forEach((li, i) => li.querySelector("button").addEventListener("click", () => jump(i)));

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  setActive(0);
  placeTokenAt(0);
  if (still) { token.style.display = trail.style.display = "none"; return; }

  // ---- animation: dwell at a state, then travel an edge ----
  const DWELL = 2.6, TRAVEL = 1.1;
  let phase = "dwell", t0 = 0, edge = null, next = 0, raf = 0, running = false, paused = 0;
  let visits = 0;

  function chooseNext(i) {
    if (i === 3) {
      visits++;
      // Evidence: every third pass refine, every other pass gather more data once
      if (visits % 3 === 1) return 3;      // more data
      if (visits % 3 === 2) return 0;      // not supported: refine
    }
    return (i + 1) % N;
  }
  function jump(i) {
    if (edge) edge.classList.remove("hot");
    setActive(i); placeTokenAt(i);
    phase = "dwell"; t0 = performance.now(); paused = 1.5; // linger a bit longer after a click
  }

  function loop(now) {
    const dt = (now - t0) / 1000;
    if (phase === "dwell") {
      if (dt > DWELL + paused) {
        paused = 0;
        next = chooseNext(current);
        edge = edges[`${current}-${next}`];
        edge.classList.add("hot");
        token.style.opacity = trail.style.opacity = "";
        phase = "travel"; t0 = now;
      }
    } else {
      const k = Math.min(1, dt / TRAVEL);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const L = edge.getTotalLength();
      const pt = edge.getPointAtLength(L * e);
      token.setAttribute("cx", f(pt.x)); token.setAttribute("cy", f(pt.y));
      trail.setAttribute("cx", f(pt.x)); trail.setAttribute("cy", f(pt.y));
      if (k >= 1) {
        edge.classList.remove("hot");
        placeTokenAt();
        setActive(next);
        phase = "dwell"; t0 = now;
      }
    }
    raf = requestAnimationFrame(loop);
  }
  function start() { if (running) return; running = true; t0 = performance.now(); raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  let inView = false;
  new IntersectionObserver((e) => {
    inView = e[0].isIntersecting;
    inView && !document.hidden ? start() : stop();
  }, { threshold: 0.25 }).observe(svg);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : inView && start()));
})();
