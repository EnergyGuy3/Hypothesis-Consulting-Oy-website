/* Hypothesis Consulting Oy: live neural-network hero.
   A small feed-forward network "trains" on the hero canvas: signals run
   forward through the layers, an error signal runs back, the weights shift,
   and a readout shows the loss falling while the energy used keeps rising.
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
  };

  // The network as a translator: it reads a rule of logic and writes it out
  // in plain English. Every formula is a valid inference (or, for the last
  // but one, a correct statement that an inference is NOT valid).
  const PAIRS = [
    ["(H → E), ¬E ⊢ ¬H",
     "If the hypothesis implies the evidence and the evidence is absent, the hypothesis is false."],
    ["(H ∧ A) → E, ¬E ⊢ ¬H ∨ ¬A",
     "When a prediction fails, either the hypothesis or an assumption behind it is wrong."],
    ["(H → E), E ⊬ H",
     "A prediction that comes true does not prove the hypothesis."],
    ["(D → I), (I → V) ⊢ D → V",
     "If data brings insight and insight brings value, then data brings value."],
    ["∀c (C(c) → ∃e S(e, c))",
     "Every claim we make is supported by some piece of evidence."],
  ];
  const SYMS = "∀∃¬∧∨→⊢⊬⊨≡∴□◇∈⊂";
  const LETTERS = "abcdefghijklmnopqrstuvwxyz";
  const dec = {
    formula: document.getElementById("dec-formula"),
    sentence: document.getElementById("dec-sentence"),
    i: 0, t: 0, shown: "",
  };
  const EPOCHS_PER_PAIR = 4;

  const css = getComputedStyle(document.documentElement);
  const C = {
    pos: css.getPropertyValue("--signal").trim() || "#7fd1c7",
    neg: css.getPropertyValue("--muted").trim() || "#93a8a2",
    fwd: css.getPropertyValue("--leaf").trim() || "#8dc73f",
    back: css.getPropertyValue("--amber").trim() || "#f2b84b",
    node: css.getPropertyValue("--text").trim() || "#e6efea",
    bg: css.getPropertyValue("--night").trim() || "#0d1b1e",
  };

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Seeded random numbers, so the network looks the same on every visit.
  let seed = 20261216;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  let W = 0, H = 0, dpr = 1;
  let layers = [];   // [{x, nodes:[{x,y,a,base}]}]
  let edges = [];    // [{from, to, l, w}]
  let pulses = [];   // [{e, t, dir}]
  let pointer = { x: -1e4, y: -1e4 };

  const state = { epoch: 0, loss: 0.92, energy: 0, phase: 0, clock: 0 };

  function hexToRgba(hex, a) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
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

    const narrow = W < 860;
    const sizes = narrow ? [4, 6, 7, 5, 2] : [5, 8, 11, 9, 6, 3];
    // Keep the network clear of the headline and the readout.
    const copy = document.querySelector(".hero-copy");
    const readout = document.querySelector(".readout");
    const cR = copy ? copy.getBoundingClientRect() : null;
    const rR = readout ? readout.getBoundingClientRect() : null;
    const x0 = narrow ? W * 0.08 : Math.max(W * 0.46, (cR ? cR.right - rect.left : 0) + 56);
    const x1 = narrow ? W * 0.92 : Math.min(W * 0.95, x0 + 760);
    const top = narrow ? H * 0.1 : Math.max(H * 0.14, 96);
    const bottom = narrow
      ? (cR ? cR.top - rect.top - 32 : H * 0.42)
      : Math.min(H * 0.86, rR ? rR.top - rect.top - 36 : H);

    seed = 20261216;
    layers = sizes.map((n, li) => {
      const x = x0 + (x1 - x0) * (li / (sizes.length - 1));
      const span = (bottom - top) * (0.45 + 0.55 * (n / Math.max(...sizes)));
      const mid = (top + bottom) / 2;
      const nodes = [];
      for (let i = 0; i < n; i++) {
        const y = n === 1 ? mid : mid - span / 2 + (span * i) / (n - 1);
        nodes.push({ x, y, a: 0, base: 0.15 + rand() * 0.2 });
      }
      return { x, nodes };
    });

    edges = [];
    for (let l = 0; l < layers.length - 1; l++) {
      for (const from of layers[l].nodes) {
        for (const to of layers[l + 1].nodes) {
          edges.push({ from, to, l, w: rand() * 2 - 1 });
        }
      }
    }
    pulses = [];
  }

  // One training step: a forward wave, then a backward wave, then an update.
  const FORWARD = 1.5, BACKWARD = 1.1, REST = 0.35;
  const STEP = FORWARD + BACKWARD + REST;

  function launch(layer, dir) {
    for (const e of edges) {
      if (e.l !== layer) continue;
      const p = dir > 0 ? 0.1 + Math.abs(e.w) * 0.35 : 0.06 + Math.abs(e.w) * 0.2;
      if (rand() < p) {
        const nL = layers.length - 1;
        let g = "";
        if (dir > 0 && layer === 0 && Math.random() < 0.55) g = pick(SYMS);
        if (dir > 0 && layer === nL - 1 && Math.random() < 0.7) g = pick(LETTERS);
        pulses.push({ e, t: 0, dir, g });
      }
    }
  }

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
      // Weight update and a new epoch.
      for (const e of edges) e.w = Math.max(-1, Math.min(1, e.w + (rand() - 0.5) * 0.18));
      state.epoch += 1;
      const target = 0.018 + 0.9 * Math.exp(-state.epoch / 38);
      state.loss = target * (1 + (rand() - 0.5) * 0.12);
      if (state.epoch > 400) { state.epoch = 0; }
      render();
    }
    // Energy keeps rising: about 41 Wh per epoch on an imaginary GPU node.
    state.energy += dt * (41 / STEP);

    const speed = 1 / fSeg;
    for (const p of pulses) {
      p.t += dt * speed * (p.dir > 0 ? 1 : fSeg / bSeg);
      if (p.t >= 1 && !p.done) {
        p.done = true;
        const node = p.dir > 0 ? p.e.to : p.e.from;
        node.a = Math.min(1, node.a + 0.35 + Math.abs(p.e.w) * 0.3);
      }
    }
    pulses = pulses.filter((p) => p.t < 1.15);

    for (const L of layers) {
      for (const n of L.nodes) {
        const d = Math.hypot(n.x - pointer.x, n.y - pointer.y);
        if (d < 90) n.a = Math.min(1, n.a + (1 - d / 90) * dt * 4);
        n.a = Math.max(0, n.a - dt * 0.9);
      }
    }
  }

  // Progress through one pair: the formula appears, then the English
  // sentence resolves from noise, left to right, and holds.
  function decode(dt) {
    if (!dec.sentence) return;
    const len = EPOCHS_PER_PAIR * STEP;
    dec.t += dt;
    if (dec.t >= len) {
      dec.t -= len;
      dec.i = (dec.i + 1) % PAIRS.length;
      dec.formula.classList.add("fade");
      setTimeout(() => {
        dec.formula.textContent = PAIRS[dec.i][0];
        dec.formula.classList.remove("fade");
      }, 450);
    }
    const text = PAIRS[dec.i][1];
    // Resolve between 0.9 and 2.9 steps into the cycle, then hold.
    const p = Math.max(0, Math.min(1, (dec.t - STEP * 0.9) / (STEP * 2.0)));
    const done = Math.floor(p * text.length);
    const fade = dec.t > len - 0.5;
    let html = "";
    if (!fade) {
      html = esc(text.slice(0, done));
      if (done < text.length && p > 0) {
        let noise = "";
        const n = Math.min(6, text.length - done);
        for (let k = 0; k < n; k++) {
          const ch = text[done + k];
          noise += ch === " " ? " " : pick(Math.random() < 0.6 ? SYMS : LETTERS);
        }
        html += `<span class="noise">${esc(noise)}</span>`;
      }
    }
    if (html !== dec.shown) { dec.sentence.innerHTML = html; dec.shown = html; }
  }
  function pick(set) { return set[Math.floor(Math.random() * set.length)]; }
  function esc(t) { return t.replace(/&/g, "&amp;").replace(/</g, "&lt;"); }

  function render() {
    if (out.epoch) out.epoch.textContent = String(state.epoch).padStart(3, "0");
    if (out.loss) out.loss.textContent = state.loss.toFixed(3);
    if (out.energy) out.energy.textContent = (state.energy / 1000).toFixed(2) + " kWh";
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // Edges
    ctx.lineWidth = 1;
    for (const e of edges) {
      const alpha = 0.04 + Math.abs(e.w) * 0.16;
      ctx.strokeStyle = hexToRgba(e.w > 0 ? C.pos : C.neg, alpha);
      ctx.beginPath();
      ctx.moveTo(e.from.x, e.from.y);
      ctx.lineTo(e.to.x, e.to.y);
      ctx.stroke();
    }

    // Pulses travelling along edges; the first layer carries logic symbols
    // in, the last layer carries letters out.
    ctx.font = "500 12px 'Geist Mono', ui-monospace, monospace";
    for (const p of pulses) {
      const t = Math.min(1, p.t);
      const k = p.dir > 0 ? t : 1 - t;
      const x = p.e.from.x + (p.e.to.x - p.e.from.x) * k;
      const y = p.e.from.y + (p.e.to.y - p.e.from.y) * k;
      const col = p.dir > 0 ? C.fwd : C.back;
      const fade = p.t > 1 ? 1 - (p.t - 1) / 0.15 : 1;
      // short trail
      const k2 = p.dir > 0 ? Math.max(0, t - 0.12) : Math.min(1, 1 - t + 0.12);
      const x2 = p.e.from.x + (p.e.to.x - p.e.from.x) * k2;
      const y2 = p.e.from.y + (p.e.to.y - p.e.from.y) * k2;
      ctx.strokeStyle = hexToRgba(col, 0.55 * fade);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = hexToRgba(col, fade);
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
      if (p.g) {
        ctx.fillStyle = hexToRgba(p.e.l === 0 ? C.pos : C.node, 0.85 * fade);
        ctx.fillText(p.g, x + 5, y - 6);
      }
    }

    // Neurons
    for (const L of layers) {
      for (const n of L.nodes) {
        const a = Math.min(1, n.base + n.a);
        if (n.a > 0.05) {
          ctx.fillStyle = hexToRgba(C.fwd, n.a * 0.18);
          ctx.beginPath(); ctx.arc(n.x, n.y, 9 + n.a * 10, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = C.bg;
        ctx.beginPath(); ctx.arc(n.x, n.y, 6, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = hexToRgba(C.node, 0.35 + a * 0.5);
        ctx.stroke();
        ctx.fillStyle = hexToRgba(C.fwd, a);
        ctx.beginPath(); ctx.arc(n.x, n.y, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  let running = false, visible = true, last = 0, raf = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    step(dt);
    draw();
    if (Math.floor(state.clock * 4) !== Math.floor((state.clock - dt) * 4)) render();
    decode(dt);
    raf = requestAnimationFrame(loop);
  }
  function start() {
    if (running || still || !visible || document.hidden) return;
    running = true; last = performance.now();
    raf = requestAnimationFrame(loop);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  build();
  if (still) {
    // A single representative frame.
    state.epoch = 128; state.loss = 0.021; state.energy = 5248;
    for (const L of layers) for (const n of L.nodes) n.a = rand() * 0.6;
    draw(); render();
  } else {
    draw(); render(); start();
  }

  let resizeT = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { build(); draw(); }, 120);
  });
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
