/* Hypothesis Consulting Oy: "How a project runs" as a state machine,
   modelled on the hypothetico-deductive method:
   observations -> (induction) hypothesis -> team -> (deduction, with explicit
   auxiliary assumptions) prediction -> experiment, then
   corroborated: decide, or test further; rejected: back to the observations.

   Several coloured signals move through the machine at once, like parallel
   lines of inquiry. The lead signal (green) drives the list beside the
   diagram, slowly enough to read each step, and it waits while the mouse or
   keyboard focus is on the list. Clicking a state, in the diagram or the
   list, jumps there and hands control to the reader: from then on the list
   only changes when they choose another step. */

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
  const f = (n) => (+n).toFixed(1);

  const items = [...list.querySelectorAll("li")];
  const names = items.map((li) => li.querySelector("button").textContent.replace(/^\d+/, "").trim());
  const N = names.length; // 6 states on the ring
  const CX = 320, CY = 300, R = 205, NODE = 64;
  const ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / N;
  const pos = (i, r = R) => [CX + r * Math.cos(ang(i)), CY + r * Math.sin(ang(i))];
  const toward = (a, b, d) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
    return [a[0] + (dx / L) * d, a[1] + (dy / L) * d];
  };

  const S = { OBS: 0, HYP: 1, TEAM: 2, PRED: 3, EXP: 4, DEC: 5, AUX: 6 };
  const css = getComputedStyle(document.documentElement);
  const v = (n, d) => css.getPropertyValue(n).trim() || d;
  const COLORS = [v("--leaf", "#8dc73f"), v("--signal", "#7fd1c7"), v("--amber", "#f2b84b"), "#e89baf", "#b6a4f0"];

  // ---------- drawing ----------
  const defs = el("defs", {}, svg);
  const marker = (id, cls) => {
    const m = el("marker", { id, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
    el("path", { d: "M0 0 L10 5 L0 10 z", class: cls }, m);
  };
  marker("arr", "arrow-head");
  marker("arr-loop", "arrow-head loop");
  marker("arr-good", "arrow-head good");

  const gEdges = el("g", { class: "edges" }, svg);
  const gLabels = el("g", { class: "edge-labels" }, svg);
  const gPulses = el("g", { class: "pulses" }, svg);
  const gNodes = el("g", { class: "nodes" }, svg);
  const gTokens = el("g", { class: "tokens" }, svg);

  const edges = {};
  const addEdge = (key, d, cls = "", mk = "arr") => (edges[key] = el("path", { d, class: "edge " + cls, "marker-end": `url(#${mk})` }, gEdges));
  const label = (x, y, lines, anchor = "middle") => {
    const t = el("text", { x: f(x), y: f(y), class: "edge-label", "text-anchor": anchor }, gLabels);
    lines.forEach((s, i) => (el("tspan", { x: f(x), dy: i ? 21 : 0 }, t).textContent = s));
  };

  // Ring: i -> i+1
  const off = (NODE + 7) / R;
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const a1 = ang(i) + off, a2 = ang(i) + (2 * Math.PI) / N - off;
    const d = `M${f(CX + R * Math.cos(a1))} ${f(CY + R * Math.sin(a1))} A${R} ${R} 0 0 1 ${f(CX + R * Math.cos(a2))} ${f(CY + R * Math.sin(a2))}`;
    addEdge(`${i}-${j}`, d, j === S.OBS ? "closing" : "");
  }
  { const a = ang(S.DEC) + Math.PI / N; label(CX + (R + 30) * Math.cos(a), CY + (R + 30) * Math.sin(a), ["next question"], "end"); }
  {
    const a = ang(S.OBS) + Math.PI / N + 0.05;
    label(CX + (R + 28) * Math.cos(a), CY + (R + 28) * Math.sin(a) - 4, ["induction"], "start");
    const b = ang(S.TEAM) + Math.PI / N;
    label(CX + (R + 30) * Math.cos(b) + 6, CY + (R + 30) * Math.sin(b) + 10, ["deduction"], "start");
  }

  // Experiment -> Hypothesis: corroborated, test further (through the middle)
  {
    const a = toward(pos(S.EXP), pos(S.HYP), NODE + 6), b = toward(pos(S.HYP), pos(S.EXP), NODE + 8);
    addEdge(`${S.EXP}-${S.HYP}`, `M${f(a[0])} ${f(a[1])} Q ${CX + 40} ${CY + 40} ${f(b[0])} ${f(b[1])}`, "good", "arr-good");
    label(CX + 30, CY + 72, ["corroborated:", "test further"]);
  }
  // Experiment -> Observation: rejected, rethink
  {
    const a = toward(pos(S.EXP), pos(S.OBS), NODE + 6), b = toward(pos(S.OBS), pos(S.EXP), NODE + 8);
    addEdge(`${S.EXP}-${S.OBS}`, `M${f(a[0])} ${f(a[1])} Q ${CX - 70} ${CY - 10} ${f(b[0])} ${f(b[1])}`, "loop", "arr-loop");
    label(CX - 82, CY + 0, ["rejected:", "rethink"], "start");
  }
  // Experiment self-loop: more data
  {
    const [x, y] = pos(S.EXP), a = ang(S.EXP);
    const nx = -Math.sin(a), ny = Math.cos(a);
    const bx = x + Math.cos(a) * (NODE + 2), by = y + Math.sin(a) * (NODE + 2);
    const s1 = [bx + nx * 16, by + ny * 16], s2 = [bx - nx * 16, by - ny * 16];
    const c = [x + Math.cos(a) * (NODE + 66), y + Math.sin(a) * (NODE + 66)];
    addEdge(`${S.EXP}-${S.EXP}`, `M${f(s1[0])} ${f(s1[1])} C ${f(c[0] + nx * 50)} ${f(c[1] + ny * 50)}, ${f(c[0] - nx * 50)} ${f(c[1] - ny * 50)}, ${f(s2[0])} ${f(s2[1])}`, "loop", "arr-loop");
    label(c[0] - 10, c[1] + 30, ["more data"]);
  }
  // Auxiliary assumptions feed the prediction
  const AUX_R = 48;
  const AUXP = [CX + 264, CY + 244];
  {
    const a = toward(AUXP, pos(S.PRED), AUX_R), b = toward(pos(S.PRED), AUXP, NODE + 8);
    addEdge(`${S.AUX}-${S.PRED}`, `M${f(a[0])} ${f(a[1])} L ${f(b[0])} ${f(b[1])}`, "aux");
  }

  // Nodes
  const nodePos = names.map((_, i) => pos(i)).concat([AUXP]);
  const nodes = names.map((name, i) => {
    const [x, y] = nodePos[i];
    const g = el("g", { class: "node", transform: `translate(${f(x)} ${f(y)})` }, gNodes);
    el("circle", { r: NODE + 9, class: "halo" }, g);
    el("circle", { r: NODE, class: "disc" }, g);
    el("text", { y: -12, class: "node-n" }, g).textContent = String(i + 1);
    el("text", { y: 14, class: "node-name" }, g).textContent = name;
    g.addEventListener("click", () => jump(i));
    return g;
  });
  {
    const g = el("g", { class: "node aux", transform: `translate(${f(AUXP[0])} ${f(AUXP[1])})` }, gNodes);
    el("circle", { r: AUX_R, class: "disc" }, g);
    const t = el("text", { y: -3, class: "node-aux" }, g);
    el("tspan", { x: 0, dy: 0 }, t).textContent = "auxiliary";
    el("tspan", { x: 0, dy: 16 }, t).textContent = "assumptions";
  }

  // ---------- state & list ----------
  function setActive(i) {
    // The Autonomio workflow below the diagram follows along (js/workflow.js).
    document.dispatchEvent(new CustomEvent("approach:step", { detail: i }));
    nodes.forEach((n, k) => n.classList.toggle("active", k === i));
    items.forEach((li, k) => {
      li.classList.toggle("active", k === i);
      li.querySelector("button").setAttribute("aria-expanded", String(k === i));
    });
  }
  items.forEach((li, i) => li.querySelector("button").addEventListener("click", () => jump(i)));
  setActive(0);

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let jump = (i) => setActive(i);
  if (still) return;

  // ---------- signals ----------
  function nextOf(i) {
    const r = Math.random();
    switch (i) {
      case S.EXP: return r < 0.15 ? S.EXP : r < 0.5 ? S.DEC : r < 0.78 ? S.HYP : S.OBS;
      case S.AUX: return S.PRED;
      case S.DEC: return S.OBS;
      default: return (i + 1) % N;
    }
  }
  // The lead signal stays on a state long enough to read its text
  // (about 4 words a second, never under 5 seconds).
  const readTime = (i) => Math.max(5, items[i].querySelector("p").textContent.trim().split(/\s+/).length / 4);
  // pinned: the reader picked a step, so the list no longer moves by itself.
  // held: the mouse or keyboard focus is on the list, so wait for now.
  let pinned = false, held = false;
  const hold = (on) => () => (held = on);
  list.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && (held = true));
  list.addEventListener("pointerleave", hold(false));
  list.addEventListener("focusin", hold(true));
  list.addEventListener("focusout", (e) => !list.contains(e.relatedTarget) && (held = false));

  const TRAIL = 14;
  function makeToken(color, lead, start, delay) {
    const g = el("g", { class: "token" }, gTokens);
    const dots = Array.from({ length: TRAIL }, (_, k) =>
      el("circle", { r: f(lead ? 6.5 - k * 0.35 : 4.8 - k * 0.28), fill: color, opacity: f((1 - k / TRAIL) * (lead ? 0.9 : 0.75)) }, g));
    return {
      g, dots, color, lead, at: start, edge: null, next: start,
      phase: "dwell", t: -delay, hist: [], speed: lead ? 1 : 0.75 + Math.random() * 0.5,
      dwell: lead ? readTime(start) : 0.5 + Math.random() * 0.8,
    };
  }
  const tokens = [
    makeToken(COLORS[0], true, S.OBS, 0),
    makeToken(COLORS[1], false, S.HYP, 0.6),
    makeToken(COLORS[2], false, S.PRED, 1.4),
    makeToken(COLORS[3], false, S.AUX, 2.2),
    makeToken(COLORS[4], false, S.EXP, 3.0),
  ];
  tokens.forEach((tk) => (tk.g.style.opacity = "0"));

  // Arrival pulses
  const pulses = [];
  function pulse(i, color) {
    const [x, y] = nodePos[i];
    const c = el("circle", { cx: f(x), cy: f(y), r: NODE, fill: "none", stroke: color, "stroke-width": 2 }, gPulses);
    pulses.push({ c, t: 0, r0: i === S.AUX ? AUX_R : NODE });
  }

  jump = (i) => {
    const lead = tokens[0];
    if (lead.edge) lead.edge.classList.remove("hot");
    lead.at = i; lead.phase = "dwell"; lead.t = 0; lead.hist = []; lead.g.style.opacity = "0";
    pinned = true;
    setActive(i);
  };

  const TRAVEL = 1.15;
  function stepToken(tk, dt) {
    tk.t += dt;
    if (tk.phase === "dwell") {
      // The lead signal parks on the reader's step instead of moving on.
      if (tk.lead && (pinned || held)) { tk.t = Math.min(tk.t, tk.dwell); return; }
      if (tk.t > tk.dwell) {
        tk.next = nextOf(tk.at);
        tk.edge = edges[`${tk.at}-${tk.next}`];
        if (tk.lead) tk.edge.classList.add("hot");
        tk.phase = "travel"; tk.t = 0;
        tk.g.style.opacity = "";
      }
      return;
    }
    const k = Math.min(1, (tk.t * tk.speed) / TRAVEL);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const p = tk.edge.getPointAtLength(tk.edge.getTotalLength() * e);
    tk.hist.unshift([p.x, p.y]);
    if (tk.hist.length > TRAIL) tk.hist.length = TRAIL;
    tk.dots.forEach((d, i) => {
      const h = tk.hist[Math.min(i, tk.hist.length - 1)];
      d.setAttribute("cx", f(h[0])); d.setAttribute("cy", f(h[1]));
    });
    if (k >= 1) {
      if (tk.lead) { tk.edge.classList.remove("hot"); setActive(tk.next); tk.dwell = readTime(tk.next); }
      pulse(tk.next, tk.color);
      tk.at = tk.next; tk.phase = "dwell"; tk.t = 0; tk.hist = [];
      tk.g.style.opacity = "0";
      if (!tk.lead) tk.dwell = 0.4 + Math.random() * 0.9;
    }
  }

  let raf = 0, running = false, last = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    tokens.forEach((tk) => stepToken(tk, dt));
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i];
      p.t += dt;
      const k = p.t / 0.9;
      p.c.setAttribute("r", f(p.r0 + 22 * k));
      p.c.setAttribute("opacity", f(Math.max(0, 0.9 * (1 - k))));
      if (k >= 1) { p.c.remove(); pulses.splice(i, 1); }
    }
    raf = requestAnimationFrame(loop);
  }
  function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  // Run while either the diagram or the workflow that follows it is on screen.
  let inView = false;
  const visible = new Set();
  const watcher = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    inView = visible.size > 0;
    inView && !document.hidden ? start() : stop();
  }, { threshold: 0.2 });
  watcher.observe(svg);
  const follower = document.querySelector(".workflow");
  if (follower) watcher.observe(follower);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : inView && start()));
})();
