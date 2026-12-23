/* Hypothesis Consulting Oy: the hero network as a translator.
   A rule of logic, stacked like an inference in a textbook, sits on the
   network's left. The network reads it line by line, runs it through its
   layers (with drifting weights, feedback loops and a training cycle) and
   writes the meaning out in plain English on its right.
   Every formula with ⊢ is a valid inference; the ones with ⊬ correctly
   state that an inference is NOT valid. The English reading of each one
   must stay true to its formula.
   The animation pauses when the hero is off screen or the tab is hidden,
   and draws a single still frame for people who prefer reduced motion. */

(function () {
  "use strict";

  const canvas = document.getElementById("net");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const hero = canvas.closest(".hero");
  const out = {
    epoch: document.getElementById("r-epoch"),
    loss: document.getElementById("r-loss"),
    energy: document.getElementById("r-energy"),
    val: document.getElementById("r-val"),
    dec: document.getElementById("r-dec"),
    co2: document.getElementById("r-co2"),
  };
  // Fingrid's 2025 average for electricity consumed in Finland: 26 g CO2/kWh.
  const GRID_G_PER_KWH = 26;

  // Premises, conclusion (null for a plain statement) and the English reading.
  // Keep each line to 11 characters: the longest one sets the width of the
  // formula column, and with it the room left for the network on phones.
  const PAIRS = [
    { lines: ["H → E", "¬E"], concl: "⊢ ¬H",
      text: "If the hypothesis implies the evidence and the evidence is absent, the hypothesis is false." },
    { lines: ["¬W(s)"], concl: "⊢ ¬∀x W(x)",
      text: "One black swan is enough to refute the claim that all swans are white." },
    { lines: ["S ∨ T", "S → A", "T → A"], concl: "⊢ A",
      text: "If both possible scenarios call for the same action, you can act without knowing which will occur." },
    { lines: ["(H ∧ A) → E", "¬E"], concl: "⊢ ¬H ∨ ¬A",
      text: "When a prediction fails, either the hypothesis or an assumption behind it is wrong." },
    { lines: ["Cor(x, y)"], concl: "⊬ Cau(x, y)",
      text: "That two things move together does not prove that one causes the other." },
    { lines: ["A ∨ B", "¬A"], concl: "⊢ B",
      text: "If one of two explanations must hold and the first is ruled out, the second is true." },
    { lines: ["H → E", "E"], concl: "⊬ H",
      text: "A prediction that comes true does not prove the hypothesis." },
    { lines: ["A → B", "A → ¬B"], concl: "⊢ ¬A",
      text: "If an assumption leads to a contradiction, the assumption is wrong." },
    { lines: ["W(a)", "W(b)"], concl: "⊬ ∀x W(x)",
      text: "Seeing two white swans does not prove that all swans are white." },
    { lines: ["D → I", "I → V"], concl: "⊢ D → V",
      text: "If data brings insight and insight brings value, then data brings value." },
    { lines: ["H → E", "¬H"], concl: "⊬ ¬E",
      text: "Even a false hypothesis can make a prediction that comes true." },
    { lines: ["F → S"], concl: "⊢ ¬S → ¬F",
      text: "If fire always makes smoke, then no smoke means no fire." },
    { lines: ["∀c (C(c) →", "∃e S(e, c))"], concl: null,
      text: "Every claim we make is supported by some piece of evidence." },
    { lines: ["¬(A ∧ B)"], concl: "⊢ ¬A ∨ ¬B",
      text: "If two claims cannot both be true, at least one of them is false." },
    { lines: ["¬□H"], concl: "⊢ ◇¬H",
      text: "If a hypothesis is not certain to be true, it may still be false." },
  ];
  const SYMS = "∀∃¬∧∨→⊢⊬⊨≡∴□◇∈⊂";
  const LETTERS = "abcdefghijklmnopqrstuvwxyz";
  const pick = (set) => set[Math.floor(Math.random() * set.length)];

  const css = getComputedStyle(document.documentElement);
  const v = (name, fb) => css.getPropertyValue(name).trim() || fb;
  const C = {
    pos: v("--signal", "#7fd1c7"),
    neg: v("--muted", "#93a8a2"),
    fwd: v("--leaf", "#8dc73f"),
    back: v("--amber", "#f2b84b"),
    node: v("--text", "#e6efea"),
    bg: v("--night", "#0d1b1e"),
    muted: v("--muted", "#93a8a2"),
  };
  const SANS = "'Geist', 'Segoe UI', system-ui, sans-serif";
  const MONO = "'Geist Mono', ui-monospace, Consolas, monospace";

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Seeded random numbers for the structure, so it looks the same on every visit.
  let seed = 20261216;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  function rgba(hex, a) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`;
  }

  let W = 0, H = 0, dpr = 1;
  let G = null;        // geometry: fonts, columns, anchors
  let layers = [];     // [{x, nodes:[{x,y,a,base}]}]
  let edges = [];      // [{from, to, l, w0, f, ph, w}]
  let loops = [];      // feedback arcs [{from, to, cx, cy}]
  let pulses = [];     // [{pt(t), t, speed, col, r, g, hit, done}]
  let pointer = { x: -1e4, y: -1e4 };

  const state = { epoch: 0, loss: 0.92, val: 0.946, ci: 0.051, energy: 0, phase: 0, clock: 0 };
  // Every visit starts from a random example and goes through the list from there.
  const dec = { i: Math.floor(Math.random() * PAIRS.length), t: 0, typed: 0, resolved: 0 };

  // ---------- Layout ----------
  function wrapText(text, width) {
    const words = text.split(" ");
    const lines = [];
    let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > width && line) { lines.push(line); line = w; }
      else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  function build() {
    const rect = hero.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width; H = rect.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const wide = W >= 1200;
    const small = W < 600;
    const cR = document.querySelector(".hero-copy").getBoundingClientRect();
    const left = wide ? cR.right - rect.left + 28 : (small ? 14 : 32);
    const right = wide ? W - Math.max(32, (W - 1400) / 2) : W - (small ? 14 : 32);

    // On wide screens the readout spans exactly under the translator.
    const ro = document.querySelector(".readout");
    ro.style.width = ""; ro.style.marginRight = "";
    if (wide) {
      const inner = ro.parentElement;
      const contentRight = inner.getBoundingClientRect().right - parseFloat(getComputedStyle(inner).paddingRight) - rect.left;
      ro.style.width = Math.round(right - left) + "px";
      ro.style.marginRight = Math.round(contentRight - right) + "px";
    }
    const rR = ro.getBoundingClientRect();
    const top = wide ? 96 : 76;
    const bottom = wide ? rR.top - rect.top - 28 : cR.top - rect.top - 28;
    const mid = (top + bottom) / 2;

    const fF = wide ? 20 : small ? 12.5 : 17;      // formula font
    const fS = wide ? 16.5 : small ? 12.5 : 16;    // sentence font
    ctx.font = `500 ${fF}px ${MONO}`;
    let fw = 0;
    for (const p of PAIRS) for (const s of [...p.lines, p.concl || ""]) fw = Math.max(fw, ctx.measureText(s).width);
    const sw = wide ? 200 : small ? Math.round(W * 0.33) : 230;
    ctx.font = `400 ${fS}px ${SANS}`;
    const lineH = Math.round(fS * 1.5);
    const wrapped = PAIRS.map((p) => wrapText(p.text, sw));

    const gap = small ? 16 : 26;
    const xIn = left + fw + gap;
    const xOut = right - sw - gap;
    // The input and output layers have five neurons each; on short screens
    // (phones in landscape) squeeze their spacing so they stay inside the
    // band between the menu and the headline instead of spilling over them.
    const band = Math.max(0, bottom - top);
    const gIn = Math.max(14, Math.min(Math.max(fF * 2.2, 30), (band - fF * 2) / 4));
    G = { gap, wide, small, mid, fF, fS, sw, lineH, wrapped, xIn, xOut, gIn };

    const sizes = wide ? [5, 9, 13, 16, 13, 9, 5] : small ? [5, 7, 9, 7, 5] : [5, 8, 12, 14, 12, 8, 5];
    const maxN = Math.max(...sizes);
    // Keep the network roughly as tall as it is wide, so it does not look squeezed.
    const span = Math.min(bottom - top, (xOut - xIn) * (small ? 1.6 : 1.25));
    const gOut = Math.max(14, Math.min(Math.max(lineH, 22), band / 4));
    seed = 20261216;
    layers = sizes.map((n, li) => {
      const x = xIn + (xOut - xIn) * (li / (sizes.length - 1));
      let gapY;
      if (li === 0) gapY = G.gIn;
      else if (li === sizes.length - 1) gapY = gOut;
      else gapY = (span * (0.45 + 0.55 * (n / maxN))) / (n - 1);
      const nodes = [];
      for (let i = 0; i < n; i++) {
        nodes.push({ x, y: mid + (i - (n - 1) / 2) * gapY, a: 0, base: 0.12 + rand() * 0.2 });
      }
      return { x, nodes };
    });

    edges = [];
    for (let l = 0; l < layers.length - 1; l++) {
      for (const from of layers[l].nodes) {
        for (const to of layers[l + 1].nodes) {
          edges.push({ from, to, l, w0: rand() * 2 - 1, f: 0.3 + rand() * 0.9, ph: rand() * 6.28, w: 0 });
        }
      }
    }
    for (const e of edges) e.w = e.w0;

    // Feedback loops: later layers send signals back to earlier ones.
    loops = [];
    const nLoops = wide ? 12 : small ? 6 : 9;
    for (let k = 0; k < nLoops; k++) {
      const lb = 2 + Math.floor(rand() * (layers.length - 3));
      const la = Math.max(1, lb - 1 - Math.floor(rand() * 2));
      const from = layers[lb].nodes[Math.floor(rand() * layers[lb].nodes.length)];
      const to = layers[la].nodes[Math.floor(rand() * layers[la].nodes.length)];
      const bow = (rand() < 0.5 ? -1 : 1) * (30 + rand() * 50);
      loops.push({ from, to, cx: (from.x + to.x) / 2, cy: (from.y + to.y) / 2 + bow });
    }
    pulses = [];
  }

  // Anchor points of the formula lines and the sentence lines.
  function formulaLines(p) {
    const rows = [...p.lines];
    if (p.concl) rows.push(p.concl);
    const n = rows.length;
    return rows.map((s, k) => ({ s, y: G.mid + (k - (n - 1) / 2) * G.gIn, concl: !!p.concl && k === n - 1 }));
  }
  function sentenceLines(i) {
    const rows = G.wrapped[i];
    const n = rows.length;
    return rows.map((s, k) => ({ s, y: G.mid + (k - (n - 1) / 2) * G.lineH }));
  }
  const nearest = (nodes, y) => nodes.reduce((b, n) => (Math.abs(n.y - y) < Math.abs(b.y - y) ? n : b));

  // ---------- Pulses ----------
  function line(x1, y1, x2, y2) { return (t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]; }
  function curve(a, cx, cy, b) {
    return (t) => {
      const u = 1 - t;
      return [u * u * a.x + 2 * u * t * cx + t * t * b.x, u * u * a.y + 2 * u * t * cy + t * t * b.y];
    };
  }
  function addPulse(pt, dur, col, r, g, hit) {
    pulses.push({ pt, t: 0, speed: 1 / dur, col, r, g: g || "", hit, done: false });
  }
  function edgePulse(e, dir, col, dur, g) {
    const a = dir > 0 ? e.from : e.to, b = dir > 0 ? e.to : e.from;
    addPulse(line(a.x, a.y, b.x, b.y), dur, col, 2.1, g, b);
  }

  // Training cycle: a forward wave, a backward wave, then a weight update.
  const FORWARD = 1.5, BACKWARD = 1.1, REST = 0.35;
  const STEP = FORWARD + BACKWARD + REST;
  const EPOCHS_PER_PAIR = 4;
  const CYCLE = EPOCHS_PER_PAIR * STEP;

  function launch(layer, dir) {
    const fSeg = FORWARD / (layers.length - 1), bSeg = BACKWARD / (layers.length - 1);
    for (const e of edges) {
      if (e.l !== layer) continue;
      const p = dir > 0 ? 0.06 + Math.abs(e.w) * 0.2 : 0.04 + Math.abs(e.w) * 0.12;
      if (Math.random() < p) edgePulse(e, dir, dir > 0 ? C.fwd : C.back, dir > 0 ? fSeg : bSeg);
    }
  }

  // ---------- Simulation ----------
  function step(dt) {
    state.clock += dt;
    const nL = layers.length - 1;
    const prev = state.phase;
    state.phase = (state.phase + dt) % STEP;
    const wrapped = state.phase < prev;

    const fSeg = FORWARD / nL, bSeg = BACKWARD / nL;
    const segOf = (ph) => {
      if (ph < FORWARD) return { dir: 1, l: Math.floor(ph / fSeg) };
      if (ph < FORWARD + BACKWARD) return { dir: -1, l: nL - 1 - Math.floor((ph - FORWARD) / bSeg) };
      return null;
    };
    const a = wrapped ? null : segOf(prev);
    const b = segOf(state.phase);
    if (b && (!a || a.dir !== b.dir || a.l !== b.l)) launch(b.l, b.dir);

    if (wrapped) {
      for (const e of edges) e.w0 = Math.max(-1, Math.min(1, e.w0 + (Math.random() - 0.5) * 0.3));
      state.epoch += 1;
      const target = 0.018 + 0.9 * Math.exp(-state.epoch / 38);
      state.loss = target * (1 + (Math.random() - 0.5) * 0.12);
      // Held-out error: a little above the training error; spread over 5 folds
      // gives a 95% interval of t(0.975, 4) * sd / sqrt(5), with t = 2.776.
      state.val = target * 1.08 + 0.012 + (Math.random() - 0.5) * 0.01;
      state.ci = (2.776 * (0.05 * state.val + 0.003)) / Math.sqrt(5);
      if (state.epoch > 400) state.epoch = 0;
      render();
    }
    // Energy keeps rising: about 41 Wh per epoch on an imaginary GPU node.
    state.energy += dt * (41 / STEP);

    // Weights drift all the time.
    for (const e of edges) e.w = Math.max(-1, Math.min(1, e.w0 + 0.45 * Math.sin(state.clock * e.f + e.ph)));

    // Background traffic: the network is always busy.
    let n = (G.wide ? 34 : G.small ? 14 : 24) * dt;
    while (n > 0) {
      if (Math.random() < n) {
        const e = edges[Math.floor(Math.random() * edges.length)];
        edgePulse(e, 1, Math.random() < 0.25 ? C.fwd : C.pos, 0.45 + Math.random() * 0.4);
      }
      n -= 1;
    }
    if (Math.random() < dt * (G.wide ? 5 : 3)) {
      const L = loops[Math.floor(Math.random() * loops.length)];
      addPulse(curve(L.from, L.cx, L.cy, L.to), 0.9 + Math.random() * 0.5, C.back, 2.1, "", L.to);
    }

    decode(dt);

    for (const p of pulses) {
      p.t += dt * p.speed;
      if (p.t >= 1 && !p.done) {
        p.done = true;
        if (p.hit) p.hit.a = Math.min(1, p.hit.a + 0.4);
      }
    }
    pulses = pulses.filter((p) => p.t < 1.15);

    for (const L of layers) {
      for (const nd of L.nodes) {
        const d = Math.hypot(nd.x - pointer.x, nd.y - pointer.y);
        if (d < 90) nd.a = Math.min(1, nd.a + (1 - d / 90) * dt * 4);
        nd.a = Math.max(0, nd.a - dt * 0.9);
      }
    }
  }

  // The formula is typed in line by line, each line feeding the input layer;
  // the English sentence then resolves from noise, with letters flowing out.
  function decode(dt) {
    dec.t += dt;
    if (dec.t >= CYCLE) { dec.t -= CYCLE; dec.i = (dec.i + 1) % PAIRS.length; dec.typed = 0; dec.resolved = 0; }
    const rows = formulaLines(PAIRS[dec.i]);
    const totalF = rows.reduce((s, r) => s + r.s.length, 0);
    const typed = Math.floor(Math.max(0, Math.min(1, (dec.t - 0.2) / 1.6)) * totalF);
    let acc = 0;
    for (const r of rows) {
      acc += r.s.length;
      if (dec.typed < acc && typed >= acc) {
        const node = nearest(layers[0].nodes, r.y);
        addPulse(line(G.xIn - G.gap + 4, r.y, node.x, node.y), 0.35, C.pos, 2.6, pick(SYMS), node);
        for (const e of edges) {
          if (e.l === 0 && e.from === node && Math.random() < 0.6) {
            edgePulse(e, 1, C.pos, 0.3 + Math.random() * 0.3, Math.random() < 0.4 ? pick(SYMS) : "");
          }
        }
      }
    }
    dec.typed = typed;

    const text = PAIRS[dec.i].text;
    const p = Math.max(0, Math.min(1, (dec.t - STEP * 0.8) / (STEP * 2.1)));
    const resolved = Math.floor(p * text.length);
    if (resolved > dec.resolved && Math.random() < 0.5) {
      const srows = sentenceLines(dec.i);
      let c = 0, target = srows[srows.length - 1];
      for (const r of srows) { if (resolved <= c + r.s.length) { target = r; break; } c += r.s.length + 1; }
      const node = nearest(layers[layers.length - 1].nodes, target.y);
      const prevL = layers[layers.length - 2].nodes;
      const src = prevL[Math.floor(Math.random() * prevL.length)];
      addPulse(line(src.x, src.y, node.x, node.y), 0.3, C.fwd, 2.1, "", node);
      addPulse(line(node.x, node.y, G.xOut + G.gap - 4, target.y), 0.3, C.fwd, 2.4, pick(LETTERS));
    }
    dec.resolved = resolved;
  }

  function render() {
    if (out.epoch) out.epoch.textContent = String(state.epoch).padStart(3, "0");
    if (out.loss) out.loss.textContent = state.loss.toFixed(3);
    if (out.energy) out.energy.textContent = (state.energy / 1000).toFixed(2) + " kWh";
    if (out.val) out.val.innerHTML = `${state.val.toFixed(3)} <small>± ${state.ci.toFixed(3)}</small>`;
    if (out.co2) out.co2.textContent = Math.round((state.energy / 1000) * GRID_G_PER_KWH) + " g";
    if (out.dec) {
      const len = PAIRS[dec.i].text.length;
      const pct = still ? 100 : Math.round((Math.min(dec.resolved, len) / len) * 100);
      out.dec.textContent = pct + " %";
    }
  }

  // ---------- Drawing ----------
  function drawTexts(full) {
    const fade = full ? 1 : Math.max(0, Math.min(1, dec.t / 0.3, (CYCLE - dec.t) / 0.5));
    const rows = formulaLines(PAIRS[dec.i]);
    const srows = sentenceLines(dec.i);
    const xR = G.xIn - G.gap;
    const xL = G.xOut + G.gap;

    // Labels
    ctx.font = `400 ${G.small ? 10.5 : 12}px ${SANS}`;
    ctx.fillStyle = rgba(C.muted, 0.9);
    ctx.textAlign = "right";
    ctx.fillText("Logic in", xR, rows[0].y - G.fF * 1.6);
    ctx.textAlign = "left";
    ctx.fillText("Plain English out", xL, srows[0].y - G.fS * 1.6);

    // Formula, stacked like an inference rule
    ctx.font = `500 ${G.fF}px ${MONO}`;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 1;
    const ruleW = Math.max(...rows.map((q) => ctx.measureText(q.s).width));
    let budget = full ? Infinity : dec.typed;
    for (const r of rows) {
      const shown = r.s.slice(0, Math.max(0, Math.min(r.s.length, budget)));
      budget -= r.s.length;
      if (r.concl && shown.length) {
        ctx.strokeStyle = rgba(C.pos, 0.45 * fade);
        ctx.beginPath(); ctx.moveTo(xR - ruleW, r.y - G.gIn / 2); ctx.lineTo(xR, r.y - G.gIn / 2); ctx.stroke();
      }
      ctx.fillStyle = rgba(r.concl ? C.fwd : C.pos, fade);
      ctx.fillText(shown, xR, r.y);
      const node = nearest(layers[0].nodes, r.y);
      ctx.strokeStyle = rgba(C.pos, (shown.length === r.s.length ? 0.4 : 0.08) * fade);
      ctx.beginPath(); ctx.moveTo(xR + 6, r.y); ctx.lineTo(node.x - 7, node.y); ctx.stroke();
    }

    // Sentence, resolving from noise
    ctx.textAlign = "left";
    const outNodes = layers[layers.length - 1].nodes;
    let left = full ? Infinity : dec.resolved;
    for (const r of srows) {
      const n = Math.max(0, Math.min(r.s.length, left));
      const node = nearest(outNodes, r.y);
      ctx.strokeStyle = rgba(C.fwd, (n > 0 ? 0.4 : 0.08) * fade);
      ctx.beginPath(); ctx.moveTo(node.x + 7, node.y); ctx.lineTo(xL - 6, r.y); ctx.stroke();
      const head = r.s.slice(0, n);
      ctx.font = `400 ${G.fS}px ${SANS}`;
      ctx.fillStyle = rgba(C.node, fade);
      ctx.fillText(head, xL, r.y);
      if (!full && dec.resolved > 0 && left >= 0 && left < r.s.length) {
        let noise = "";
        for (let k = 0; k < Math.min(5, r.s.length - n); k++) {
          noise += r.s[n + k] === " " ? " " : pick(Math.random() < 0.6 ? SYMS : LETTERS);
        }
        const hx = xL + ctx.measureText(head).width + 1;
        ctx.font = `500 ${G.fS - 1}px ${MONO}`;
        ctx.fillStyle = rgba(C.fwd, 0.9 * fade);
        ctx.fillText(noise, hx, r.y);
      }
      left -= r.s.length + 1;
    }
    ctx.textBaseline = "alphabetic";
  }

  function draw(full) {
    ctx.clearRect(0, 0, W, H);

    // Edges, coloured and weighted by their current weight
    ctx.lineWidth = 1;
    for (const e of edges) {
      ctx.strokeStyle = rgba(e.w > 0 ? C.pos : C.neg, 0.03 + Math.abs(e.w) * 0.15);
      ctx.beginPath(); ctx.moveTo(e.from.x, e.from.y); ctx.lineTo(e.to.x, e.to.y); ctx.stroke();
    }
    // Feedback arcs
    ctx.setLineDash([3, 5]);
    ctx.strokeStyle = rgba(C.back, 0.22);
    for (const L of loops) {
      ctx.beginPath(); ctx.moveTo(L.from.x, L.from.y); ctx.quadraticCurveTo(L.cx, L.cy, L.to.x, L.to.y); ctx.stroke();
    }
    ctx.setLineDash([]);

    // Pulses with short trails; some carry a glyph
    ctx.font = `500 11px ${MONO}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    for (const p of pulses) {
      const t = Math.min(1, p.t);
      const [x, y] = p.pt(t);
      const [x2, y2] = p.pt(Math.max(0, t - 0.14));
      const fade = p.t > 1 ? 1 - (p.t - 1) / 0.15 : 1;
      ctx.strokeStyle = rgba(p.col, 0.5 * fade);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = rgba(p.col, fade);
      ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.fill();
      if (p.g) { ctx.fillStyle = rgba(p.col, 0.9 * fade); ctx.fillText(p.g, x + 5, y - 8); }
    }
    ctx.textBaseline = "alphabetic";

    // Neurons
    for (const L of layers) {
      for (const n of L.nodes) {
        const a = Math.min(1, n.base + n.a);
        if (n.a > 0.05) {
          ctx.fillStyle = rgba(C.fwd, n.a * 0.18);
          ctx.beginPath(); ctx.arc(n.x, n.y, 8 + n.a * 9, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = C.bg;
        ctx.beginPath(); ctx.arc(n.x, n.y, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = rgba(C.node, 0.3 + a * 0.5);
        ctx.stroke();
        ctx.fillStyle = rgba(C.fwd, a);
        ctx.beginPath(); ctx.arc(n.x, n.y, 2.9, 0, Math.PI * 2); ctx.fill();
      }
    }

    drawTexts(full);
  }

  // ---------- Loop ----------
  let running = false, visible = true, last = 0, raf = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    step(dt);
    draw(false);
    if (Math.floor(state.clock * 4) !== Math.floor((state.clock - dt) * 4)) render();
    raf = requestAnimationFrame(loop);
  }
  function start() {
    if (running || still || !visible || document.hidden) return;
    running = true; last = performance.now();
    raf = requestAnimationFrame(loop);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  function stillFrame() {
    state.epoch = 128; state.loss = 0.021; state.val = 0.035; state.ci = 0.003; state.energy = 5248;
    for (const L of layers) for (const n of L.nodes) n.a = rand() * 0.6;
    draw(true); render();
  }

  build();
  if (still) stillFrame();
  else { draw(false); render(); start(); }

  let resizeT = 0;
  const rebuild = () => { build(); if (still) stillFrame(); else draw(false); };
  window.addEventListener("resize", () => { clearTimeout(resizeT); resizeT = setTimeout(rebuild, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(rebuild);

  hero.addEventListener("pointermove", (ev) => {
    const r = hero.getBoundingClientRect();
    pointer = { x: ev.clientX - r.left, y: ev.clientY - r.top };
  });
  hero.addEventListener("pointerleave", () => { pointer = { x: -1e4, y: -1e4 }; });

  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    visible ? start() : stop();
  }).observe(hero);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
})();
