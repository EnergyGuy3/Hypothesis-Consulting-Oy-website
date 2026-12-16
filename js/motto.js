/* Hypothesis Consulting Oy: motto animation.
   An illustration of a generative model at work: a portrait of Immanuel Kant
   (public-domain engraving, 96 x 96 greyscale, embedded below) is "denoised"
   from random pixels, coarse to fine, while a classifier grows more confident
   about who it is. Then it dissolves and starts again. It runs only while it
   is on screen, and shows the finished portrait to people who prefer reduced
   motion. */

(function () {
  "use strict";

  const canvas = document.getElementById("kant");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const N = 96;
  const KANT = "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";

  const target = new Float32Array(N * N);
  {
    const bin = atob(KANT);
    for (let i = 0; i < N * N; i++) target[i] = bin.charCodeAt(i) / 255;
  }

  // Off-screen buffer at native resolution, scaled up without smoothing.
  const buf = document.createElement("canvas");
  buf.width = N; buf.height = N;
  const bctx = buf.getContext("2d");
  const img = bctx.createImageData(N, N);

  const DARK = [13, 27, 30];     // --night
  const LIGHT = [230, 239, 234]; // --text
  const TINT = [127, 209, 199];  // --signal, for the noise

  let seed = 7;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  let noise = new Float32Array(N * N);
  function reseed(cycle) {
    seed = 1000 + cycle * 7919;
    for (let i = 0; i < N * N; i++) noise[i] = rand();
  }

  const STEPS = 50;
  const T_GEN = 4.2, T_HOLD = 3.2, T_FADE = 0.9;
  const CYCLE = T_GEN + T_HOLD + T_FADE;

  // Classifier read-out
  const out = document.getElementById("kant-step");
  const bars = [...document.querySelectorAll(".classifier li")].map((li) => ({
    li, bar: li.querySelector("i"), val: li.querySelector("b"), key: li.dataset.k,
  }));
  const OTHERS_BIAS = { kant: 0, newton: 0.5, voltaire: 0.3, smith: 0.15 };

  function classify(p, jitter) {
    const logits = bars.map((b) => b.key === "kant"
      ? 5.2 * Math.pow(p, 1.4)
      : OTHERS_BIAS[b.key] + 0.8 * (1 - p) * jitter());
    const m = Math.max(...logits);
    const ex = logits.map((l) => Math.exp(l - m));
    const s = ex.reduce((a, b) => a + b, 0);
    return ex.map((e) => e / s);
  }

  function frame(p, fade) {
    // p: generation progress 0..1; fade: 0..1 dissolve back to noise
    const a = Math.min(1, Math.pow(1 - p, 1.6) + fade);   // noise share
    const block = Math.max(1, Math.round(1 + 11 * Math.pow(1 - p, 1.8)));
    const d = img.data;
    for (let by = 0; by < N; by += block) {
      for (let bx = 0; bx < N; bx += block) {
        // block average of the target: coarse first, fine later
        let s = 0, c = 0;
        for (let y = by; y < Math.min(N, by + block); y++)
          for (let x = bx; x < Math.min(N, bx + block); x++) { s += target[y * N + x]; c++; }
        const avg = s / c;
        for (let y = by; y < Math.min(N, by + block); y++) {
          for (let x = bx; x < Math.min(N, bx + block); x++) {
            const i = y * N + x;
            const v = avg * (1 - a) + noise[i] * a;
            const t = Math.min(1, Math.max(0, v));
            const k = i * 4;
            for (let ch = 0; ch < 3; ch++) {
              const base = DARK[ch] + (LIGHT[ch] - DARK[ch]) * t;
              d[k + ch] = base * (1 - a * 0.5) + TINT[ch] * t * a * 0.5;
            }
            d[k + 3] = 255;
          }
        }
      }
    }
    bctx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(buf, 0, 0, canvas.width, canvas.height);
  }

  function readout(p, fade, jitter) {
    const probs = classify(fade > 0 ? Math.max(0, 1 - fade) : p, jitter);
    bars.forEach((b, i) => {
      b.bar.style.transform = `scaleX(${probs[i].toFixed(3)})`;
      b.val.textContent = Math.round(probs[i] * 100) + "%";
      b.li.classList.toggle("top", probs[i] === Math.max(...probs) && probs[i] > 0.5);
    });
    if (out) {
      const step = Math.min(STEPS, Math.round(p * STEPS));
      out.textContent = fade > 0 ? "Resetting" : p >= 1 ? "Done: 50 of 50 steps" : `Denoising: step ${step} of ${STEPS}`;
    }
  }

  function size() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.width * dpr);
  }

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  size();
  reseed(0);
  if (still) { frame(1, 0); readout(1, 0, () => 0.5); return; }

  let running = false, raf = 0, t0 = 0, cycle = 0, lastQ = -1;
  const jitter = () => rand();
  function loop(now) {
    const t = (now - t0) / 1000;
    const c = Math.floor(t / CYCLE);
    if (c !== cycle) { cycle = c; reseed(c); }
    const u = t - c * CYCLE;
    const p = Math.min(1, u / T_GEN);
    const fade = u > T_GEN + T_HOLD ? (u - T_GEN - T_HOLD) / T_FADE : 0;
    // Quantise to discrete denoising steps, as a sampler would.
    const q = Math.floor(p * STEPS) / STEPS;
    const key = q + fade;
    if (key !== lastQ) { frame(q, fade); readout(q, fade, jitter); lastQ = key; }
    raf = requestAnimationFrame(loop);
  }
  function start() {
    if (running) return;
    running = true; t0 = performance.now(); cycle = 0; reseed(0);
    raf = requestAnimationFrame(loop);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  frame(0, 0); readout(0, 0, jitter);
  let inView = false;
  new IntersectionObserver((e) => {
    inView = e[0].isIntersecting;
    inView && !document.hidden ? start() : stop();
  }, { threshold: 0.3 }).observe(canvas);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : inView && start()));
  window.addEventListener("resize", () => { size(); lastQ = -1; });
})();
