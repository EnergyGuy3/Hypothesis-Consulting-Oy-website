/* Hypothesis Consulting Oy: the Autonomio workflow on approach.html.
   Runs below the six-step diagram and keeps in step with it: js/process.js
   announces each step, a signal travels from that step to the tools it uses,
   and those tools light up and send what they find down to the shared world
   model, a small globe pieced together from their colours. Two pixel strands,
   our people (leaf) and Autonomio's tools (blue), weave around the tools.
   Pauses off screen; still for reduced motion.
   The pictures are our own drawings in the pixel spirit of autonom.io. */

(function () {
  "use strict";

  const root = document.querySelector(".workflow");
  const states = [...document.querySelectorAll(".states li")];
  if (!root || !states.length) return;
  const find = (s) => root.querySelector(s);
  const tools = [...root.querySelectorAll(".workflow-tool")];
  const slots = tools.map((t) => t.querySelector(".workflow-slot"));
  const buttons = [...root.querySelectorAll(".workflow-steps button")];
  const caption = find(".workflow-caption");
  const world = find(".workflow-world"), globe = find(".workflow-globe"), body = find(".workflow-body");
  const wires = find(".workflow-wires"), weave = find(".workflow-weave"), roots = find(".workflow-roots");
  const ftx = wires.getContext("2d"), ctx = weave.getContext("2d"), wtx = roots.getContext("2d");
  if (!ftx || !ctx || !wtx) return;

  const OURS = "#8dc73f", OURS_LIT = "#d3f0a4";
  const THEIRS = "#9fb7d9", THEIRS_LIT = "#eef4fc";
  const HEAD = "#f7f7f2", ASLEEP = "#55646b", ASLEEP_DEEP = "#38474c";
  // The wires from the steps are ours (green when used); the pipes to the globe are the tools' (blue).
  const PIPE = "#34494f", TOOL_PIPE = "#4d6480", SEA = "#4f7fcb", SEA_ASLEEP = "#21343a", LAND_ASLEEP = "#30454a";
  const INK = {
    y: "#f2c14b", o: "#e58a34", r: "#de5438", t: "#35b8a6", b: "#6d9be6",
    p: "#e88fb0", g: "#8dc73f", w: "#f7f7f2", k: "#12262a",
  };
  // What each tool sends to the world model is drawn in that tool's own colour.
  const FEED = [INK.g, INK.y, INK.t, INK.o, INK.w];
  const PACE = 0.08;       // cells per millisecond
  const REST_MS = 1100;    // between packets while a step lasts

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

  // The tools (by position) that carry each step.
  const STEPS = [
    [[0, 1], "Milfoil digs into the question and its scenarios, and Canary reviews what is already known."],
    [[0], "Milfoil sets competing explanations side by side, so the hypothesis is clear enough to be proven wrong."],
    [[0, 1, 2, 3, 4], "The whole team works with the same tools and shares one world model."],
    [[2], "Poise builds and tests the software instruments that will measure it."],
    [[0, 3], "Milfoil tests the competing explanations, and Talos runs the deep learning experiments."],
    [[4], "Galley takes the draft through review and checks its citations."],
  ];

  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const woke = tools.map(() => NaN);                        // when each tool lit up, NaN while asleep
  const grown = tools.map(() => (still.matches ? 1 : 0));   // each tool's share of the globe, 0 to 1
  let step = 0, signals = [], linked = new Set(), packets = [], turn = 0, rest = 0;
  let flow = 0, spin = 0, last = 0, raf = 0, seen = false;
  const cell = 3;                                           // CSS pixels per drawn pixel
  let cols = 0, rows = 0, edges = [];                       // the weave
  let fcols = 0, frows = 0, ticks = [], drops = [], rail = 0; // steps to tools
  let wcols = 0, wrows = 0, taps = [], gx = 0, gy = 0, gr = 10, bus = 0; // tools to globe

  function fit(canvas, width, height) {
    const c = Math.max(1, Math.floor(width / cell)), r = Math.max(1, Math.floor(height / cell));
    canvas.width = c; canvas.height = r;
    canvas.style.width = c * cell + "px"; canvas.style.height = r * cell + "px";
    return [c, r];
  }

  function measure() {
    const r = slots.map((s) => s.getBoundingClientRect());
    const centres = (list, left) => list.map((q) => Math.round((q.left + q.width / 2 - left) / cell));

    const bb = body.getBoundingClientRect();
    [cols, rows] = fit(weave, bb.width, r[0].height);
    edges = r.map((q) => (q.left - bb.left) / cell).concat((r[r.length - 1].right - bb.left) / cell);

    // The wires fill the space between the row of steps and the weave.
    const rb = root.getBoundingClientRect(), top = buttons[0].getBoundingClientRect().bottom - rb.top + 6;
    [fcols, frows] = fit(wires, rb.width, r[0].top - rb.top - top - 4);
    wires.style.top = top + "px";
    ticks = centres(buttons.map((b) => b.querySelector(".state-n").getBoundingClientRect()), rb.left);
    drops = centres(r, rb.left);
    rail = Math.floor(frows / 2);

    const wb = world.getBoundingClientRect(), g = globe.getBoundingClientRect();
    [wcols, wrows] = fit(roots, wb.width, wb.height);
    taps = centres(r, wb.left);
    gx = centres([g], wb.left)[0];
    gr = Math.floor(Math.min(g.width, g.height) / cell / 2) - 1;
    gy = Math.round((g.top - wb.top) / cell) + gr;
    bus = Math.round((gy - gr) * 0.5);
  }

  // Where a signal is after `d` cells: down from its step, along the rail, down to its tool.
  function wireAt(i, d) {
    const a = ticks[step], b = drops[i], side = Math.abs(b - a);
    if (d < rail) return [a, d];
    if (d < rail + side) return [a + Math.sign(b - a) * (d - rail), rail];
    return [b, d - side];
  }
  const wireLength = (i) => frows + Math.abs(drops[i] - ticks[step]);

  function paintWires() {
    if (!ftx) return;
    ftx.clearRect(0, 0, fcols, frows);
    ftx.fillStyle = PIPE;
    ticks.forEach((x) => ftx.fillRect(x, 0, 1, rail));
    drops.forEach((x) => ftx.fillRect(x, rail, 1, frows - rail));
    const all = ticks.concat(drops), from = Math.min(...all);
    ftx.fillRect(from, rail, Math.max(...all) - from + 1, 1);
    const trace = (i, end) => {
      ftx.fillStyle = OURS;
      for (let d = 0; d < end; d++) ftx.fillRect(...wireAt(i, d), 1, 1);
    };
    linked.forEach((i) => trace(i, wireLength(i)));
    signals.forEach((s) => {
      trace(s.i, s.d);
      const [x, y] = wireAt(s.i, Math.floor(s.d));
      ftx.fillStyle = HEAD; ftx.fillRect(x - 1, y - 1, 3, 3);
    });
  }

  function paintWeave(now) {
    ctx.clearRect(0, 0, cols, rows);
    const mid = rows / 2, amp = mid - 2;
    let before = null, i = 0;
    for (let x = 0; x < cols; x++) {
      while (i < tools.length - 1 && x + 0.5 >= edges[i + 1]) i++;
      const s = i + (x + 0.5 - edges[i]) / (edges[i + 1] - edges[i]);
      const swing = amp * Math.sin(Math.PI * s);
      const pulse = !still.matches && (((x - Math.floor(flow)) % 14) + 14) % 14 < 2;
      const at = [Math.round(mid - swing - 1), Math.round(mid + swing - 1)];
      const colour = pulse ? [OURS_LIT, THEIRS_LIT] : [OURS, THEIRS];
      // The strands take turns passing over each other at every crossing.
      const over = Math.round(s) % 2;
      const crossing = Math.abs(at[0] - at[1]) < 4;
      for (const k of [1 - over, over]) {
        if (k !== over && crossing) continue;
        // Fill the steep parts so that a strand never breaks into dots.
        const from = before ? before[k] : at[k], lo = Math.min(from, at[k]), hi = Math.max(from, at[k]);
        ctx.fillStyle = colour[k];
        ctx.fillRect(x, from < at[k] ? lo + 1 : lo, 1, Math.max(2, hi - lo + 1));
      }
      before = at;
    }

    SPRITES.forEach((art, k) => {
      const t = now - woke[k], awake = t >= 0;
      // One hop when the signal arrives.
      const hop = awake && t < 420 ? Math.round(3 * Math.sin((Math.PI * t) / 420)) : 0;
      const x0 = Math.round((edges[k] + edges[k + 1]) / 2 - 6.5), y0 = Math.round(mid - 5.5) - hop;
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

  // Where a packet is after `d` cells: down its pipe, along the shared one, into the globe.
  function pipeAt(i, d) {
    const x = taps[i], side = Math.abs(x - gx);
    if (d < bus) return [x, d];
    if (d < bus + side) return [x + Math.sign(gx - x) * (d - bus), bus];
    return [gx, d - side];
  }
  const pipeLength = (i) => gy - gr + Math.abs(taps[i] - gx);

  function paintWorld() {
    wtx.clearRect(0, 0, wcols, wrows);
    wtx.fillStyle = TOOL_PIPE;
    const left = Math.min(gx, ...taps);
    taps.forEach((x) => wtx.fillRect(x, 0, 1, bus));
    wtx.fillRect(left, bus, Math.max(gx, ...taps) - left + 1, 1);
    wtx.fillRect(gx, bus, 1, gy - gr - bus);
    for (const p of packets) {
      if (p.d < 0) continue;
      const [x, y] = pipeAt(p.i, Math.floor(p.d));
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
        const n = tools.length;
        const part = (Math.floor((lon / (2 * Math.PI) + 0.04 * Math.sin(6 * lat)) * n * 2) % n + n) % n;
        const speck = Math.abs(Math.sin(Math.round(lon * 9) * 12.9898 + Math.round(lat * 9) * 78.233) * 43758.5453) % 1;
        const awake = speck < grown[part];
        wtx.fillStyle = land ? (awake ? FEED[part] : LAND_ASLEEP) : awake ? SEA : SEA_ASLEEP;
        wtx.fillRect(gx + x, gy + y, 1, 1);
      }
    }
  }

  function paint(now) { paintWires(); paintWeave(now); paintWorld(); }

  function advance(now, dt) {
    flow += dt * 0.012;
    spin += dt * 0.00025;
    signals = signals.filter((s) => {
      s.d += dt * PACE;
      if (s.d < wireLength(s.i)) return true;
      linked.add(s.i);
      tools[s.i].classList.add("on");
      if (Number.isNaN(woke[s.i])) woke[s.i] = now;
      packets.push({ i: s.i, d: -6 }, { i: s.i, d: -14 });
      return false;
    });
    packets = packets.filter((p) => {
      p.d += dt * PACE;
      if (p.d < pipeLength(p.i)) return true;
      grown[p.i] = Math.min(1, grown[p.i] + 0.5);
      return false;
    });
    rest += dt;
    if (rest > REST_MS && !signals.length) {
      const uses = STEPS[step][0];
      rest = 0;
      packets.push({ i: uses[turn % uses.length], d: 0 });
      turn += 1;
    }
  }

  function takeStep(i) {
    step = i;
    const [uses, text] = STEPS[i];
    buttons.forEach((b, k) => (k === i ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
    // Tool names carry the tools' colour, as in the legend.
    caption.replaceChildren(...text.split(/(Milfoil|Canary|Poise|Talos|Galley)/).map((part, k) => {
      if (k % 2 === 0) return part;
      const name = document.createElement("span");
      name.className = "by-tools";
      name.textContent = part;
      return name;
    }));
    linked = new Set(still.matches ? uses : []);
    signals = still.matches ? [] : uses.map((k) => ({ i: k, d: 0 }));
    rest = 0; turn = 0;
    tools.forEach((t, k) => {
      const used = uses.includes(k);
      if (!used) woke[k] = NaN; else if (still.matches) woke[k] = -1e6;
      t.classList.toggle("on", used && still.matches);
    });
    if (still.matches) paint(performance.now());
  }

  function frame(now) {
    advance(now, last ? Math.min(now - last, 60) : 0);
    last = now;
    paint(now);
    raf = seen ? requestAnimationFrame(frame) : 0;
  }
  function wake() {
    if (raf || !seen || still.matches) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }
  function sleep() { cancelAnimationFrame(raf); raf = 0; }

  still.addEventListener("change", () => {
    if (!still.matches) { takeStep(step); wake(); return; }
    sleep();
    grown.fill(1); packets = [];
    takeStep(step);
  });

  root.classList.add("ready");
  measure();
  takeStep(Math.max(0, states.findIndex((li) => li.classList.contains("active"))));
  document.addEventListener("approach:step", (e) => takeStep(e.detail));
  // Picking a step here is the same as picking it in the diagram's list.
  buttons.forEach((b, i) => b.addEventListener("click", () => states[i].querySelector("button").click()));

  new ResizeObserver(() => { measure(); paint(performance.now()); }).observe(root);
  new IntersectionObserver((e) => {
    seen = e[e.length - 1].isIntersecting;
    if (seen) wake(); else sleep();
  }).observe(root);
})();
