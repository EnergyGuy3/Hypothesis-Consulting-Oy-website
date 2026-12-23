/* Hypothesis Consulting Oy: the Autonomio section on the main page.
   Two pixel strands, our people (leaf) and Autonomio's tools (blue), weave
   through the six stages of a project. A question travels along them once,
   lighting each tool's picture as it arrives; after that the strands keep
   flowing quietly. Lies across the page on wide screens and runs down it on
   narrow ones. Pauses off screen; still and fully lit for reduced motion.
   The pictures are our own drawings in the pixel spirit of autonom.io. */

(function () {
  "use strict";

  const root = document.querySelector(".symbiosis");
  if (!root) return;
  const list = root.querySelector(".sym-stages");
  const canvas = root.querySelector(".sym-weave");
  const stages = [...root.querySelectorAll(".sym-stage")];
  const slots = stages.map((s) => s.querySelector(".sym-slot"));
  const ctx = canvas && canvas.getContext("2d");
  if (!ctx || !stages.length) return;

  const OURS = "#8dc73f", OURS_LIT = "#d3f0a4", OURS_DIM = "#34432f";
  const THEIRS = "#9fb7d9", THEIRS_LIT = "#eef4fc", THEIRS_DIM = "#343e4b";
  const HEAD = "#f7f7f2", ASLEEP = "#4d5863", ASLEEP_DEEP = "#333d47";
  const INK = {
    y: "#f2c14b", o: "#e58a34", r: "#de5438", t: "#35b8a6", b: "#6d9be6",
    p: "#e88fb0", g: "#8dc73f", w: "#f7f7f2", k: "#191d22",
  };

  const SPRITES = [
    // Milfoil: the feathery plant
    ["......p......",
     ".g...ppp...g.",
     "..g...g...g..",
     "...g..g..g...",
     "g...g.g.g...g",
     ".g...ggg...g.",
     "..g...g...g..",
     "...g..g..g...",
     "....g.g.g....",
     ".....ggg.....",
     "......g......"],
    // Canary: the bird, reading
    [".....yyyy....",
     "....yyyykyoo.",
     "....yyyyyy...",
     ".yyyyyyyyy...",
     "yyoooyyyyy...",
     ".yyoooyyy....",
     "...yyyyy.....",
     "....r.r......",
     "wwwwww.wwwwww",
     "wbbbbw.wbbbbw",
     "wwwwww.wwwwww"],
    // Poise: a measuring instrument
    ["....ttttt....",
     "..tttttttrt..",
     ".tt..w...rtt.",
     ".t......r..t.",
     "tt.w...r.w.tt",
     "t......r....t",
     "t.....ww....t",
     "t.....ww....t",
     "ttttttttttttt",
     ".wwwwwwwwwww.",
     ".w.w.w.w.w.w."],
    // Talos: the bronze guardian
    ["......r......",
     ".....rrr.....",
     "...ooooooo...",
     "..ooooooooo..",
     "..oyyyyyyyo..",
     "..okkkokkko..",
     "..okbkokbko..",
     "..ooooooooo..",
     "..ooo.o.ooo..",
     "...oo.o.oo...",
     "....o.o.o...."],
    // Galley: a page proof with a correction
    [".wwwwwwwww...",
     ".wwwwwwwww...",
     ".wbbbbbbww.r.",
     ".wwwwwwwwwrrr",
     ".wbbbbwwwrrr.",
     ".wwwwwwwrrr..",
     ".wbbbbwrrrw..",
     ".wwwwwwyrww..",
     ".wbbbwwwwww..",
     ".wwwwwwwww...",
     ".wwwwwwwww..."],
    // Resolvent: the shared world
    ["....bbbbb....",
     "..bbttbbbbb..",
     ".btttttbbbtb.",
     ".bbttttbbttb.",
     "bbbbttbbbtttb",
     "bbbbbtbbbbttb",
     "bbbbtttbbbbbb",
     ".bbbtttbbbbb.",
     ".bbbbttbbtbb.",
     "..bbbtbbbbb..",
     "....bbbbb...."],
  ];

  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const STAGE_MS = 1500;
  let across = true, cell = 4, cols = 0, rows = 0, edges = [], amp = 8, mid = 0;
  let head = still.matches ? stages.length : 0;   // position of the question, in stages
  let flow = 0, last = 0, raf = 0, seen = false, current = -1;
  const woke = stages.map(() => (still.matches ? -1e6 : NaN));  // when each stage was reached

  function measure() {
    const box = list.getBoundingClientRect();
    const r = slots.map((s) => s.getBoundingClientRect());
    across = r.length > 1 && Math.abs(r[1].top - r[0].top) < 4;
    cell = across ? 4 : 3;
    const lo = (q) => (across ? q.left - box.left : q.top - box.top);
    const hi = (q) => (across ? q.right - box.left : q.bottom - box.top);
    const e = [lo(r[0])];
    for (let i = 1; i < r.length; i++) e.push((hi(r[i - 1]) + lo(r[i])) / 2);
    e.push(hi(r[r.length - 1]));
    const depth = across ? r[0].height : r[0].width;
    const start = e[0], span = e[e.length - 1] - start;
    const w = across ? span : depth, h = across ? depth : span;
    cols = Math.max(1, Math.floor(w / cell)); rows = Math.max(1, Math.floor(h / cell));
    canvas.width = cols; canvas.height = rows;
    canvas.style.width = cols * cell + "px"; canvas.style.height = rows * cell + "px";
    canvas.style.left = (across ? start : r[0].left - box.left) + "px";
    canvas.style.top = (across ? r[0].top - box.top : start) + "px";
    edges = e.map((x) => (x - start) / cell);
    mid = (across ? rows : cols) / 2;
    amp = mid - 2;
  }

  // Draw one cell of a strand: `a` runs along the weave, `d` across it.
  function dot(a, d, colour) {
    ctx.fillStyle = colour;
    if (across) ctx.fillRect(a, d, 1, 2); else ctx.fillRect(d, a, 2, 1);
  }

  function strandAt(a) {
    let i = 0;
    while (i < stages.length - 1 && a >= edges[i + 1]) i++;
    return i + (a - edges[i]) / (edges[i + 1] - edges[i]);
  }

  function paint(now) {
    ctx.clearRect(0, 0, cols, rows);
    const end = across ? cols : rows;
    let before = null;
    for (let a = 0; a < end; a++) {
      const s = strandAt(a + 0.5);
      const swing = amp * Math.sin(Math.PI * s);
      const lit = s <= head;
      const near = lit && head < stages.length && head - s < 0.05;
      const pulse = lit && !still.matches && ((a - Math.floor(flow)) % 14 + 14) % 14 < 2;
      const at = [Math.round(mid - swing - 1), Math.round(mid + swing - 1)];
      const colour = [
        near ? HEAD : !lit ? OURS_DIM : pulse ? OURS_LIT : OURS,
        near ? HEAD : !lit ? THEIRS_DIM : pulse ? THEIRS_LIT : THEIRS,
      ];
      // The strands take turns passing over each other at every crossing.
      const over = Math.round(s) % 2;
      const crossing = Math.abs(at[0] - at[1]) < 4;
      for (const k of [1 - over, over]) {
        if (k !== over && crossing) continue;
        const from = before ? before[k] : at[k];
        const step = Math.sign(at[k] - from);
        // Fill the steep parts so that a strand never breaks into dots.
        for (let d = from + step; step && d !== at[k]; d += step) dot(a, d, colour[k]);
        dot(a, at[k], colour[k]);
      }
      before = at;
    }

    SPRITES.forEach((art, i) => {
      if (!edges[i + 1]) return;
      const t = now - woke[i];
      const awake = t >= 0;
      // One hop when the question arrives, or when a visitor points at the tool.
      const hop = awake && t < 420 ? Math.round(3 * Math.sin((Math.PI * t) / 420)) : 0;
      const c = (edges[i] + edges[i + 1]) / 2;
      const x0 = Math.round((across ? c : mid) - 6.5);
      const y0 = Math.round((across ? mid : c) - 5.5) - hop;
      art.forEach((line, y) => {
        for (let x = 0; x < line.length; x++) {
          const ink = line[x];
          if (ink === ".") continue;
          ctx.fillStyle = awake ? INK[ink] : ink === "k" ? INK.k : ink === "b" ? ASLEEP_DEEP : ASLEEP;
          ctx.fillRect(x0 + x, y0 + y, 1, 1);
        }
      });
    });
  }

  function mark(i) {
    if (i === current) return;
    current = i;
    stages.forEach((s, k) => s.classList.toggle("on", k === i));
  }

  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(now - last, 60) : 0;
    last = now;
    flow += dt * 0.012;
    if (head < stages.length) {
      head = Math.min(stages.length, head + dt / STAGE_MS);
      stages.forEach((_, i) => { if (Number.isNaN(woke[i]) && head >= i + 0.4) { woke[i] = now; mark(i); } });
      if (head === stages.length) mark(-1);
    }
    paint(now);
    if (seen) raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (raf || !seen || still.matches) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  stages.forEach((s, i) => {
    const point = () => {
      if (still.matches || head < stages.length) return;
      mark(i); woke[i] = performance.now();
    };
    s.addEventListener("pointerenter", point);
    s.addEventListener("focusin", point);
    s.addEventListener("pointerleave", () => { if (head >= stages.length) mark(-1); });
    s.addEventListener("focusout", () => { if (head >= stages.length) mark(-1); });
  });

  still.addEventListener("change", () => {
    if (still.matches) {
      head = stages.length; woke.fill(-1e6); mark(-1);
      cancelAnimationFrame(raf); raf = 0; paint(performance.now());
    } else wake();
  });

  new ResizeObserver(() => { measure(); paint(performance.now()); }).observe(list);
  new IntersectionObserver((e) => {
    seen = e[e.length - 1].isIntersecting;
    if (seen) wake(); else { cancelAnimationFrame(raf); raf = 0; }
  }, { rootMargin: "0px 0px -20% 0px" }).observe(list);
})();
