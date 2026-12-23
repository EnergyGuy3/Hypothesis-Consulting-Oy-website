/* Hypothesis Consulting Oy: motto animation.
   An illustration of a generative model at work: a portrait of Friedrich
   Nietzsche (public-domain photograph by F. Hartmann, c. 1875, from Wikimedia
   Commons, 96 x 96 greyscale, embedded below) is "denoised" from random
   pixels, coarse to fine, while a classifier grows more confident about who
   it is. Then it dissolves and starts again. It runs only while it is on
   screen, and shows the finished portrait to people who prefer reduced
   motion. */

(function () {
  "use strict";

  const canvas = document.getElementById("denoise");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const N = 96;
  const PORTRAIT = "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";

  const target = new Float32Array(N * N);
  {
    const bin = atob(PORTRAIT);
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
  const out = document.getElementById("denoise-step");
  const bars = [...document.querySelectorAll(".classifier li")].map((li) => ({
    li, bar: li.querySelector("i"), val: li.querySelector("b"), key: li.dataset.k,
  }));
  const OTHERS_BIAS = { nietzsche: 0, schopenhauer: 0.3, wagner: 0.5, dostoevsky: 0.15 };

  function classify(p, jitter) {
    const logits = bars.map((b) => b.key === "nietzsche"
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
