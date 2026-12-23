/* Hypothesis Consulting Oy: the Autonomio section on the main page.
   Two pixel strands, our people (leaf) and Autonomio's tools (blue), weave
   through the stages of a project. A question travels along them once,
   lighting each tool's picture as it arrives. Every tool then sends what it
   finds down to the shared world model, a small globe that is pieced together
   from their colours; after that everything keeps flowing quietly. Lies across the page on wide screens and runs down it on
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
  const world = root.querySelector(".sym-world");
  const roots = root.querySelector(".sym-roots");
  const globe = root.querySelector(".sym-globe");
  const ctx = canvas && canvas.getContext("2d");
  const wtx = roots && roots.getContext("2d");
  if (!ctx || !wtx || !world || !globe || !stages.length) return;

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
  ];

  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const STAGE_MS = 1500;

  // World model: what each tool sends is drawn in that tool's own colour.
  const FEED = [INK.g, INK.y, INK.t, INK.o, INK.w];
  const PIPE = "#343e4b", SEA = "#4f7fcb", SEA_ASLEEP = "#262e36", LAND_ASLEEP = "#333d47";
  const PACE = 0.08;          // cells per millisecond
  const REST_MS = 1100;       // between packets once the world is complete
  const grown = stages.map(() => (still.matches ? 1 : 0));  // each tool's share of the globe, 0 to 1
  let packets = [], turn = 0, rest = 0, spin = 0;
  let wcell = 4, wcols = 0, wrows = 0, taps = [], gx = 0, gy = 0, gr = 10, bus = 0;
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

    const wb = world.getBoundingClientRect(), g = globe.getBoundingClientRect();
    wcell = cell;
    wcols = Math.max(1, Math.floor(wb.width / wcell)); wrows = Math.max(1, Math.floor(wb.height / wcell));
    roots.width = wcols; roots.height = wrows;
    roots.style.width = wcols * wcell + "px"; roots.style.height = wrows * wcell + "px";
    gx = Math.round((g.left + g.width / 2 - wb.left) / wcell);
    gr = Math.floor(Math.min(g.width, g.height) / wcell / 2) - 1;
    gy = Math.round((g.top - wb.top) / wcell) + gr;
    bus = Math.round((gy - gr) * 0.5);
    // Side by side, each tool has its own pipe; stacked, they share the one under the weave.
    taps = r.map((q) => (across ? Math.round((q.left + q.width / 2 - wb.left) / wcell) : gx));
  }

  // Where a packet is after `d` cells: down its pipe, along the shared one, into the globe.
  function along(i, d) {
    const x = taps[i], side = Math.abs(x - gx);
    if (d < bus) return [x, d];
    if (d < bus + side) return [x + Math.sign(gx - x) * (d - bus), bus];
    return [gx, d - side];
  }
  const reach = (i) => gy - gr + Math.abs(taps[i] - gx);

  function advance(dt) {
    spin += dt * 0.00025;
    packets = packets.filter((p) => {
      p.d += dt * PACE;
      if (p.d < reach(p.i)) return true;
      grown[p.i] = Math.min(1, grown[p.i] + 0.5);
      return false;
    });
    if (head < stages.length) return;
    rest += dt;
    if (rest > REST_MS) { rest = 0; packets.push({ i: turn, d: 0 }); turn = (turn + 1) % stages.length; }
  }

  function paintWorld() {
    wtx.clearRect(0, 0, wcols, wrows);
    wtx.fillStyle = PIPE;
    const top = gy - gr;
    taps.forEach((x) => {
      wtx.fillRect(x, 0, 1, bus);
      wtx.fillRect(Math.min(x, gx), bus, Math.abs(x - gx) + 1, 1);
    });
    wtx.fillRect(gx, bus, 1, top - bus);
    for (const p of packets) {
      if (p.d < 0) continue;
      const [x, y] = along(p.i, Math.floor(p.d));
      wtx.fillStyle = FEED[p.i];
      wtx.fillRect(x - 1, y - 1, 3, 3);
    }
    for (let y = -gr; y <= gr; y++) {
      for (let x = -gr; x <= gr; x++) {
        if (x * x + y * y > gr * gr + gr * 0.6) continue;
        const lat = Math.asin(Math.max(-1, Math.min(1, y / (gr + 0.5))));
        const ring = Math.max(0.5, Math.sqrt(Math.max(0, gr * gr + gr * 0.6 - y * y)));
        const lon = Math.asin(Math.max(-1, Math.min(1, x / ring))) - spin;
        // Invented continents: a few waves over the sphere. Each tool holds a slice of it.
        const land = Math.sin(3 * lon + 1.3 * Math.sin(4 * lat)) + Math.cos(5 * lat + 2 * Math.sin(2 * lon)) > 0.25;
        const n = stages.length;
        const part = (Math.floor((lon / (2 * Math.PI) + 0.04 * Math.sin(6 * lat)) * n * 2) % n + n) % n;
        const speck = Math.abs(Math.sin(Math.round(lon * 9) * 12.9898 + Math.round(lat * 9) * 78.233) * 43758.5453) % 1;
        const awake = speck < grown[part];
        wtx.fillStyle = land ? (awake ? FEED[part] : LAND_ASLEEP) : awake ? SEA : SEA_ASLEEP;
        wtx.fillRect(gx + x, gy + y, 1, 1);
      }
    }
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
      stages.forEach((_, i) => { if (Number.isNaN(woke[i]) && head >= i + 0.4) {
        woke[i] = now; mark(i);
        packets.push({ i, d: 0 }, { i, d: -8 });
      } });
      if (head === stages.length) mark(-1);
    }
    advance(dt);
    paint(now); paintWorld();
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
      head = stages.length; woke.fill(-1e6); grown.fill(1); packets = []; mark(-1);
      cancelAnimationFrame(raf); raf = 0; paint(performance.now()); paintWorld();
    } else wake();
  });

  const resized = new ResizeObserver(() => { measure(); paint(performance.now()); paintWorld(); });
  resized.observe(list); resized.observe(world);
  const inView = new Set();
  const watcher = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? inView.add(e.target) : inView.delete(e.target)));
    seen = inView.size > 0;
    if (seen) wake(); else { cancelAnimationFrame(raf); raf = 0; }
  }, { rootMargin: "0px 0px -20% 0px" });
  watcher.observe(list); watcher.observe(world);
})();
