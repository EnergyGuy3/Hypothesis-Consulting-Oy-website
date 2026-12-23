/* Hypothesis Consulting Oy: one small animation per service.
   Each canvas has data-viz naming its drawing. All share one animation loop
   that runs only while at least one of them is on screen. */

(function () {
  "use strict";

  const canvases = [...document.querySelectorAll("canvas.viz")];
  if (!canvases.length) return;

  const css = getComputedStyle(document.documentElement);
  const v = (n, f) => css.getPropertyValue(n).trim() || f;
  const C = {
    text: v("--text", "#e6efea"),
    muted: v("--muted", "#93a8a2"),
    line: v("--line", "#22393b"),
    leaf: v("--leaf", "#8dc73f"),
    signal: v("--signal", "#7fd1c7"),
    amber: v("--amber", "#f2b84b"),
  };
  const rgba = (hex, a) => {
    const n = parseInt(hex.replace("#", ""), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const lerp = (a, b, t) => a + (b - a) * t;

  // Deterministic pseudo-random numbers from an integer.
  const hash = (i) => {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  /* ---------- 1. Strategy: hypotheses branch out, weak paths are pruned ---------- */
  function branches(ctx, w, h, t) {
    const cyc = 6, u = t % cyc, k = Math.floor(t / cyc);
    const levels = [[0.5], [0.28, 0.72], [0.16, 0.4, 0.6, 0.84], [0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.92]];
    const xs = [0.08, 0.38, 0.66, 0.92];
    // The surviving path this cycle
    const best = [0, Math.floor(hash(k) * 2)];
    best.push(best[1] * 2 + Math.floor(hash(k + 9) * 2));
    best.push(best[2] * 2 + Math.floor(hash(k + 17) * 2));
    const prune = ease((u - 2.6) / 0.8);
    for (let l = 0; l < 3; l++) {
      const grow = ease((u - l * 0.7) / 0.7);
      levels[l].forEach((y, i) => {
        for (let j = 0; j < 2; j++) {
          const c = i * 2 + j;
          const onPath = best[l] === i && best[l + 1] === c;
          const x0 = xs[l] * w, y0 = y * h, x1 = xs[l + 1] * w, y1 = levels[l + 1][c] * h;
          const xm = lerp(x0, x1, 0.5);
          ctx.strokeStyle = onPath ? rgba(C.leaf, lerp(0.6, 1, prune)) : rgba(C.signal, lerp(0.55, 0.12, prune));
          ctx.lineWidth = onPath ? lerp(1.2, 2.2, prune) : 1.2;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          // elbow path, drawn progressively
          const pts = [[xm, y0], [xm, y1], [x1, y1]];
          let px = x0, py = y0, total = Math.abs(xm - x0) + Math.abs(y1 - y0) + Math.abs(x1 - xm);
          let left = total * grow;
          for (const [qx, qy] of pts) {
            const seg = Math.hypot(qx - px, qy - py);
            if (left <= 0) break;
            const f = Math.min(1, left / seg);
            ctx.lineTo(lerp(px, qx, f), lerp(py, qy, f));
            left -= seg; px = qx; py = qy;
          }
          ctx.stroke();
        }
      });
    }
    // nodes
    levels.forEach((col, l) => col.forEach((y, i) => {
      const shown = l === 0 || ease((u - (l - 1) * 0.7 - 0.6) / 0.2) > 0.5;
      if (!shown) return;
      const onPath = best[l] === i;
      ctx.fillStyle = onPath && prune > 0.5 ? C.leaf : rgba(C.text, onPath ? 0.9 : lerp(0.7, 0.25, prune));
      ctx.beginPath(); ctx.arc(xs[l] * w, y * h, l === 3 && onPath && prune > 0.5 ? 4 : 2.6, 0, Math.PI * 2); ctx.fill();
    }));
  }

  /* ---------- 2. Sustainability: life-cycle footprint, before and after ---------- */
  function lifecycle(ctx, w, h, t) {
    const before = [0.55, 0.42, 0.92, 0.2];
    const after = [0.46, 0.33, 0.38, 0.1];
    const cyc = 6, u = t % cyc;
    const m = u < 1.2 ? 0 : u < 2.6 ? ease((u - 1.2) / 1.4) : u < 4.8 ? 1 : 1 - ease((u - 4.8) / 1.2);
    const n = before.length, gap = w * 0.06, bw = (w * 0.84 - gap * (n - 1)) / n;
    const base = h * 0.86, top = h * 0.1;
    ctx.strokeStyle = rgba(C.muted, 0.35); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(w * 0.04, base + 0.5); ctx.lineTo(w * 0.96, base + 0.5); ctx.stroke();
    before.forEach((b, i) => {
      const x = w * 0.08 + i * (bw + gap);
      const hb = (base - top) * b, ha = (base - top) * lerp(b, after[i], m);
      // ghost of the original footprint
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = rgba(C.muted, 0.5);
      ctx.strokeRect(x + 0.5, base - hb + 0.5, bw - 1, hb);
      ctx.setLineDash([]);
      ctx.fillStyle = i === 2 ? rgba(C.leaf, 0.9) : rgba(C.signal, 0.75);
      ctx.fillRect(x, base - ha, bw, ha);
    });
  }

  /* ---------- 3. Energy systems: waste heat flows from a data centre to homes ---------- */
  function heat(ctx, w, h, t) {
    // data centre
    const dx = w * 0.06, dy = h * 0.22, dw = w * 0.22, dh = h * 0.6;
    ctx.strokeStyle = rgba(C.text, 0.6); ctx.lineWidth = 1.2;
    ctx.strokeRect(dx + 0.5, dy + 0.5, dw, dh);
    for (let i = 1; i < 5; i++) {
      const y = dy + (dh * i) / 5;
      ctx.beginPath(); ctx.moveTo(dx + 6, y); ctx.lineTo(dx + dw - 6, y); ctx.stroke();
      const on = hash(i + Math.floor(t * 3)) > 0.4;
      ctx.fillStyle = on ? C.leaf : rgba(C.muted, 0.4);
      ctx.fillRect(dx + dw - 12, y - 6, 3, 3);
    }
    // homes
    const homes = [0.62, 0.77, 0.92];
    homes.forEach((hx, i) => {
      const x = hx * w, y = h * 0.62, s = w * 0.05;
      ctx.strokeStyle = rgba(C.text, 0.6);
      ctx.beginPath();
      ctx.moveTo(x - s, y + s * 1.2); ctx.lineTo(x - s, y); ctx.lineTo(x, y - s * 0.9);
      ctx.lineTo(x + s, y); ctx.lineTo(x + s, y + s * 1.2); ctx.closePath(); ctx.stroke();
      const warm = 0.25 + 0.2 * Math.sin(t * 2 + i);
      ctx.fillStyle = rgba(C.amber, warm);
      ctx.fill();
    });
    // pipe
    const path = (k) => {
      const x0 = dx + dw, y0 = dy + dh * 0.5;
      const x1 = w * 0.92, y1 = h * 0.9;
      // along: out of the DC, down, then right under the homes
      const segs = [[x0, y0], [w * 0.42, y0], [w * 0.42, y1], [x1, y1]];
      const lens = segs.slice(1).map((p, i) => Math.hypot(p[0] - segs[i][0], p[1] - segs[i][1]));
      let d = k * lens.reduce((a, b) => a + b, 0);
      for (let i = 0; i < lens.length; i++) {
        if (d <= lens[i]) return [lerp(segs[i][0], segs[i + 1][0], d / lens[i]), lerp(segs[i][1], segs[i + 1][1], d / lens[i])];
        d -= lens[i];
      }
      return segs[segs.length - 1];
    };
    ctx.strokeStyle = rgba(C.muted, 0.35); ctx.lineWidth = 6; ctx.lineJoin = "round";
    ctx.beginPath();
    for (let k = 0; k <= 1.0001; k += 0.02) { const [x, y] = path(k); k === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.stroke();
    homes.forEach((hx) => {
      ctx.beginPath(); ctx.moveTo(hx * w, h * 0.9); ctx.lineTo(hx * w, h * 0.62 + w * 0.06); ctx.stroke();
    });
    for (let i = 0; i < 14; i++) {
      const k = (t * 0.22 + i / 14) % 1;
      const [x, y] = path(k);
      ctx.fillStyle = rgba(C.amber, 0.5 + 0.5 * (1 - k));
      ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }

  /* ---------- 4. ICT and AI energy: a power trace that drops after optimisation ---------- */
  function power(ctx, w, h, t) {
    const L = 3.2; // seconds per regime
    const level = (s) => {
      const ph = ((s % (2 * L)) + 2 * L) % (2 * L);
      const hi = 0.78, lo = 0.36;
      if (ph < L - 0.4) return hi;
      if (ph < L) return lerp(hi, lo, ease((ph - (L - 0.4)) / 0.4));
      if (ph < 2 * L - 0.4) return lo;
      return lerp(lo, hi, ease((ph - (2 * L - 0.4)) / 0.4));
    };
    const noise = (s) => 0.05 * Math.sin(s * 23) + 0.03 * Math.sin(s * 57 + 1) + 0.02 * Math.sin(s * 131);
    const span = 4.5;
    const y = (s) => h * 0.9 - (h * 0.8) * clamp(level(s) + noise(s));
    // area
    ctx.beginPath(); ctx.moveTo(0, h * 0.9);
    for (let x = 0; x <= w; x += 2) ctx.lineTo(x, y(t - span + (x / w) * span));
    ctx.lineTo(w, h * 0.9); ctx.closePath();
    ctx.fillStyle = rgba(C.amber, 0.14); ctx.fill();
    // line
    ctx.beginPath();
    for (let x = 0; x <= w; x += 2) { const yy = y(t - span + (x / w) * span); x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); }
    ctx.strokeStyle = C.amber; ctx.lineWidth = 1.5; ctx.stroke();
    // target line
    ctx.setLineDash([4, 4]); ctx.strokeStyle = rgba(C.leaf, 0.8); ctx.lineWidth = 1;
    const yt = h * 0.9 - h * 0.8 * 0.36;
    ctx.beginPath(); ctx.moveTo(0, yt); ctx.lineTo(w, yt); ctx.stroke(); ctx.setLineDash([]);
    // live dot
    ctx.fillStyle = C.amber;
    ctx.beginPath(); ctx.arc(w - 2, y(t), 3, 0, Math.PI * 2); ctx.fill();
  }

  /* ---------- 5. Data science: a line fits itself to the data ---------- */
  const PTS = Array.from({ length: 22 }, (_, i) => {
    const x = 0.06 + 0.88 * hash(i + 3);
    return [x, clamp(0.18 + 0.62 * x + (hash(i + 40) - 0.5) * 0.28, 0.04, 0.96)];
  });
  function fit(ctx, w, h, t) {
    const cyc = 5, u = t % cyc, k = Math.floor(t / cyc);
    const m0 = lerp(-0.6, 1.4, hash(k + 5)), b0 = lerp(0.1, 0.8, hash(k + 11));
    const m1 = 0.62, b1 = 0.18;
    const f = 1 - Math.exp(-u * 1.6);
    const m = lerp(m0, m1, f), b = lerp(b0, b1, f);
    const X = (x) => x * w, Y = (y) => h - y * h;
    // residuals
    ctx.strokeStyle = rgba(C.amber, 0.45); ctx.lineWidth = 1;
    PTS.forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(X(x), Y(y)); ctx.lineTo(X(x), Y(m * x + b)); ctx.stroke(); });
    // points
    PTS.forEach(([x, y]) => {
      ctx.fillStyle = rgba(C.signal, 0.9);
      ctx.beginPath(); ctx.arc(X(x), Y(y), 2.6, 0, Math.PI * 2); ctx.fill();
    });
    // line
    ctx.strokeStyle = C.leaf; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(X(0), Y(b)); ctx.lineTo(X(1), Y(m + b)); ctx.stroke();
  }

  /* ---------- 6. Review: a scan passes over a document, checking each line ---------- */
  function review(ctx, w, h, t) {
    const cyc = 5, u = t % cyc;
    const dx = w * 0.2, dy = h * 0.06, dw = w * 0.5, dh = h * 0.88;
    ctx.strokeStyle = rgba(C.text, 0.5); ctx.lineWidth = 1;
    ctx.strokeRect(dx + 0.5, dy + 0.5, dw, dh);
    const lines = 7, flag = 4;
    const scanY = dy + dh * clamp(u / 3.5);
    for (let i = 0; i < lines; i++) {
      const y = dy + dh * (0.14 + i * 0.12);
      const lw = dw * (0.55 + 0.3 * hash(i + 2));
      const passed = scanY > y;
      ctx.strokeStyle = passed && i === flag ? rgba(C.amber, 0.9) : rgba(C.muted, passed ? 0.8 : 0.45);
      ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(dx + 10, y); ctx.lineTo(dx + 10 + lw - 20, y); ctx.stroke();
      if (passed) {
        const mx = dx + dw + 14;
        if (i === flag) {
          ctx.fillStyle = C.amber;
          ctx.beginPath(); ctx.moveTo(mx, y - 6); ctx.lineTo(mx + 6, y + 4); ctx.lineTo(mx - 6, y + 4); ctx.closePath(); ctx.fill();
        } else {
          ctx.strokeStyle = C.leaf; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(mx - 4, y); ctx.lineTo(mx - 1, y + 3); ctx.lineTo(mx + 5, y - 4); ctx.stroke();
        }
      }
    }
    ctx.lineCap = "butt";
    if (u < 3.6) {
      const g = ctx.createLinearGradient(0, scanY - 14, 0, scanY);
      g.addColorStop(0, rgba(C.signal, 0)); g.addColorStop(1, rgba(C.signal, 0.35));
      ctx.fillStyle = g; ctx.fillRect(dx, scanY - 14, dw, 14);
      ctx.strokeStyle = C.signal; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(dx - 6, scanY); ctx.lineTo(dx + dw + 6, scanY); ctx.stroke();
    }
  }

  /* ---------- 7. Futures: a cone of possible trajectories from today ---------- */
  function futures(ctx, w, h, t) {
    const x0 = w * 0.12, y0 = h * 0.55, x1 = w * 0.96;
    // the past, a single known line
    ctx.strokeStyle = rgba(C.text, 0.8); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, h * 0.62);
    for (let x = 0; x <= x0; x += 3) ctx.lineTo(x, h * 0.62 - (x / x0) * h * 0.07 + Math.sin(x * 0.4) * 1.5);
    ctx.stroke();
    // the cone
    ctx.fillStyle = rgba(C.signal, 0.08);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, h * 0.04); ctx.lineTo(x1, h * 0.96); ctx.closePath(); ctx.fill();
    // trajectories, redrawn as the "now" moves on
    const cyc = 4, k = Math.floor(t / cyc), u = (t % cyc) / cyc;
    const n = 9;
    for (let i = 0; i < n; i++) {
      const end = (i / (n - 1)) * 2 - 1;           // -1..1 across the cone
      const wob = hash(i + k * 13) * 6;
      const grow = ease(u * 1.6 - i * 0.04);
      const vision = i === 6;
      ctx.strokeStyle = vision ? C.leaf : rgba(C.signal, 0.45);
      ctx.lineWidth = vision ? 2 : 1;
      ctx.beginPath(); ctx.moveTo(x0, y0);
      for (let s = 0; s <= grow; s += 0.02) {
        const x = lerp(x0, x1, s);
        const spread = (h * 0.46) * Math.pow(s, 1.2);
        const y = y0 - end * spread + Math.sin(s * 9 + wob) * 3 * s;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
      if (grow >= 1) {
        ctx.fillStyle = vision ? C.leaf : rgba(C.signal, 0.7);
        ctx.beginPath(); ctx.arc(x1, y0 - end * h * 0.46, vision ? 3.5 : 2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = C.amber;
    ctx.beginPath(); ctx.arc(x0, y0, 3.5, 0, Math.PI * 2); ctx.fill();
  }

  /* ---------- 8. Mentoring: insight flows one way, then the roles flip ---------- */
  function mentor(ctx, w, h, t) {
    const cyc = 8, u = t % cyc, half = cyc / 2;
    const flip = u >= half;                 // second half: flipped mentoring
    const p = (u % half) / half;            // progress within this half
    const people = [{ x: w * 0.2 }, { x: w * 0.8 }];
    const hy = h * 0.42, r = Math.min(w, h) * 0.085;
    // the two channels: experience over the top, fresh perspective underneath
    const arcs = [
      { a: [w * 0.3, hy], c: [w * 0.5, -h * 0.12], b: [w * 0.7, hy], col: C.leaf },
      { a: [w * 0.7, h * 0.66], c: [w * 0.5, h * 1.12], b: [w * 0.3, h * 0.66], col: C.signal },
    ];
    const at = (A, s) => [
      (1 - s) * (1 - s) * A.a[0] + 2 * (1 - s) * s * A.c[0] + s * s * A.b[0],
      (1 - s) * (1 - s) * A.a[1] + 2 * (1 - s) * s * A.c[1] + s * s * A.b[1],
    ];
    const active = flip ? 1 : 0;
    const fade = ease(p / 0.12) * (1 - ease((p - 0.86) / 0.14));
    arcs.forEach((A, i) => {
      ctx.setLineDash(i === active ? [] : [3, 4]);
      ctx.strokeStyle = rgba(A.col, i === active ? lerp(0.2, 0.55, fade) : 0.22);
      ctx.lineWidth = i === active ? 1.5 : 1;
      ctx.beginPath(); ctx.moveTo(A.a[0], A.a[1]); ctx.quadraticCurveTo(A.c[0], A.c[1], A.b[0], A.b[1]); ctx.stroke();
    });
    ctx.setLineDash([]);
    // insight travelling along the active channel
    const A = arcs[active];
    for (let i = 0; i < 6; i++) {
      const s = p * 1.25 - i * 0.07;
      if (s < 0 || s > 1) continue;
      const [x, y] = at(A, s);
      ctx.fillStyle = rgba(A.col, 0.95 - i * 0.12);
      ctx.beginPath(); ctx.arc(x, y, 2.8 - i * 0.25, 0, Math.PI * 2); ctx.fill();
    }
    // the people: whoever is receiving lights up as the insight lands
    const receiver = flip ? 0 : 1, giver = 1 - receiver;
    const lit = ease((p - 0.55) / 0.35) * (1 - ease((p - 0.9) / 0.1));
    people.forEach((P, i) => {
      const glow = i === receiver ? lit : 0;
      if (glow > 0.01) {
        ctx.fillStyle = rgba(A.col, 0.18 * glow);
        ctx.beginPath(); ctx.arc(P.x, hy, r * (1.6 + 0.8 * glow), 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = i === giver ? rgba(A.col, 0.9) : rgba(C.text, lerp(0.6, 0.95, glow));
      ctx.fillStyle = rgba(C.text, 0.08);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(P.x, hy - r * 0.2, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(P.x, hy + r * 2.9, r * 1.9, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    });
    // the flip: a turning pair of arrows between the two halves
    const sw = ((u + half / 2) % half) - half / 2;   // seconds from the nearest switch
    const show = 1 - clamp(Math.abs(sw) / 0.6);
    if (show > 0) {
      const cx = w * 0.5, cy = h * 0.5, rr = Math.min(w, h) * 0.1;
      const turn = ease((sw + 0.6) / 1.2);
      ctx.strokeStyle = rgba(C.amber, show); ctx.fillStyle = rgba(C.amber, show); ctx.lineWidth = 1.5;
      for (let k = 0; k < 2; k++) {
        const a0 = turn * Math.PI + k * Math.PI + 0.35, a1 = a0 + Math.PI - 0.7;
        ctx.beginPath(); ctx.arc(cx, cy, rr, a0, a1); ctx.stroke();
        const ex = cx + rr * Math.cos(a1), ey = cy + rr * Math.sin(a1), tx = -Math.sin(a1), ty = Math.cos(a1);
        ctx.beginPath();
        ctx.moveTo(ex + tx * 4, ey + ty * 4);
        ctx.lineTo(ex - ty * 3.5, ey + tx * 3.5); ctx.lineTo(ex + ty * 3.5, ey - tx * 3.5);
        ctx.closePath(); ctx.fill();
      }
    }
  }

  /* ---------- 9. Startup advisory: pick the team, give it shape, then grow ---------- */
  function startup(ctx, w, h, t) {
    const cyc = 7.5, u = t % cyc;
    const out = 1 - ease((u - 6.6) / 0.9);            // everything fades before the loop restarts
    const slots = [[0.2, 0.24], [0.07, 0.68], [0.2, 0.68], [0.33, 0.68]];
    const cols = [C.amber, C.leaf, C.signal, C.leaf];   // complementary profiles
    const pick = [1, 4, 6, 8];                          // which candidates join the team
    const N = 10, move = ease((u - 0.7) / 1.1);
    for (let i = 0; i < N; i++) {
      const sx = 0.04 + 0.34 * hash(i + 21), sy = 0.12 + 0.76 * hash(i + 57);
      const k = pick.indexOf(i);
      let x = sx, y = sy, a = lerp(0, 0.6, ease(u / 0.5));
      if (k >= 0) { x = lerp(sx, slots[k][0], move); y = lerp(sy, slots[k][1], move); a = lerp(a, 1, move); }
      else a *= 1 - move;
      if (a < 0.02) continue;
      ctx.fillStyle = k >= 0 ? rgba(move > 0.5 ? cols[k] : C.text, a * out) : rgba(C.muted, a * out);
      ctx.beginPath(); ctx.arc(x * w, y * h, k === 0 ? 4 : 3.2, 0, Math.PI * 2); ctx.fill();
    }
    // structure: reporting lines, then the peer links that make it a culture
    const link = ease((u - 1.9) / 0.6), peer = ease((u - 2.4) / 0.6);
    const P = (s) => [s[0] * w, s[1] * h];
    ctx.lineWidth = 1.2;
    if (link > 0) {
      const [rx, ry] = P(slots[0]);
      for (let k = 1; k < 4; k++) {
        const [cx, cy] = P(slots[k]);
        ctx.strokeStyle = rgba(C.text, 0.5 * out);
        ctx.beginPath(); ctx.moveTo(rx, ry + 5); ctx.lineTo(lerp(rx, cx, link), lerp(ry + 5, cy - 4, link)); ctx.stroke();
      }
    }
    if (peer > 0) {
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = rgba(C.signal, 0.6 * peer * out);
      ctx.beginPath(); ctx.moveTo(slots[1][0] * w + 5, slots[1][1] * h); ctx.lineTo(slots[3][0] * w - 5, slots[3][1] * h); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(slots[2][0] * w, slots[2][1] * h + h * 0.02, w * 0.17, h * 0.13, 0, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      ctx.setLineDash([]);
    }
    // growth: a hockey-stick curve takes off once the team is in shape
    const x0 = w * 0.46, x1 = w * 0.96, yb = h * 0.88, yt = h * 0.1;
    ctx.strokeStyle = rgba(C.muted, 0.35 * out); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x0, yt); ctx.lineTo(x0, yb + 0.5); ctx.lineTo(x1, yb + 0.5); ctx.stroke();
    const g = ease((u - 2.9) / 2.6);
    if (g > 0) {
      const Y = (s) => yb - (yb - yt) * (Math.exp(3.2 * s) - 1) / (Math.exp(3.2) - 1);
      ctx.beginPath(); ctx.moveTo(x0, yb);
      for (let s = 0; s <= g; s += 0.02) ctx.lineTo(lerp(x0, x1, s), Y(s));
      ctx.lineTo(lerp(x0, x1, g), Y(g));
      ctx.lineTo(lerp(x0, x1, g), yb); ctx.closePath();
      ctx.fillStyle = rgba(C.leaf, 0.12 * out); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x0, yb);
      for (let s = 0; s <= g; s += 0.02) ctx.lineTo(lerp(x0, x1, s), Y(s));
      ctx.lineTo(lerp(x0, x1, g), Y(g));
      ctx.strokeStyle = rgba(C.leaf, out); ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = rgba(C.leaf, out);
      ctx.beginPath(); ctx.arc(lerp(x0, x1, g), Y(g), 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  /* ---------- 10. Grant applications: the draft is written until every criterion clears the bar ---------- */
  function grant(ctx, w, h, t) {
    const cyc = 6.5, u = t % cyc;
    const out = 1 - ease((u - 5.7) / 0.7);            // everything fades before the loop restarts
    // the application, written line by line in three sections
    const dx = w * 0.08, dy = h * 0.07, dw = w * 0.33, dh = h * 0.86;
    ctx.strokeStyle = rgba(C.text, 0.5 * out); ctx.lineWidth = 1;
    ctx.strokeRect(dx + 0.5, dy + 0.5, dw, dh);
    const widths = [0.45, 0.9, 0.72, 0.5, 0.86, 0.94, 0.4, 0.9, 0.62];   // a short heading, then two lines
    const written = clamp((u - 0.2) / 2.1) * widths.length;
    ctx.lineCap = "round";
    let pen = null;
    widths.forEach((lw, i) => {
      const f = clamp(written - i);
      if (f <= 0) return;
      const x = dx + 9, y = dy + dh * (0.12 + i * 0.085 + Math.floor(i / 3) * 0.045), len = (dw - 18) * lw * f;
      const head = i % 3 === 0;
      ctx.strokeStyle = head ? rgba(C.signal, 0.95 * out) : rgba(C.muted, 0.75 * out);
      ctx.lineWidth = head ? 3 : 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
      if (f < 1) pen = [x + len, y];
    });
    ctx.lineCap = "butt";
    if (pen) {
      ctx.strokeStyle = C.amber; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(pen[0] + 2, pen[1]); ctx.lineTo(pen[0] + 10, pen[1] - 10); ctx.stroke();
    }
    // the evaluation: one bar per section, against the funding threshold
    const x0 = w * 0.5, x1 = w * 0.8, bar = lerp(x0, x1, 0.7);
    const scores = [0.92, 0.84, 0.96];
    scores.forEach((s, i) => {
      const y = h * (0.26 + i * 0.24), th = h * 0.09;
      const val = s * ease((written - i * 3) / 3);
      ctx.fillStyle = rgba(C.muted, 0.2 * out); ctx.fillRect(x0, y - th / 2, x1 - x0, th);
      ctx.fillStyle = rgba(val >= 0.7 ? C.leaf : C.signal, 0.9 * out);
      ctx.fillRect(x0, y - th / 2, (x1 - x0) * val, th);
    });
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = rgba(C.amber, 0.9 * out); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(bar, h * 0.12); ctx.lineTo(bar, h * 0.88); ctx.stroke();
    ctx.setLineDash([]);
    // all three above the threshold: ready to submit
    const done = ease((u - 2.35) / 0.4);
    if (done > 0) {
      const cx = w * 0.91, cy = h * 0.5, r = Math.min(w * 0.06, h * 0.17) * lerp(1.5, 1, done);
      ctx.fillStyle = rgba(C.leaf, 0.16 * done * out); ctx.strokeStyle = rgba(C.leaf, done * out); ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - r * 0.45, cy); ctx.lineTo(cx - r * 0.1, cy + r * 0.35); ctx.lineTo(cx + r * 0.5, cy - r * 0.35); ctx.stroke();
    }
  }

  /* ---------- 11. Agentic development: agents join the tools the team already has, and work flows faster ---------- */
  function agents(ctx, w, h, t) {
    const cyc = 8, u = t % cyc;
    const out = ease(u / 0.4) * (1 - ease((u - 7.2) / 0.7));   // fades in and out around the loop
    const dock = (i) => ease((u - 1.4 - i * 0.15) / 0.6);      // agent i settles on its tool
    const xs = [0.14, 0.38, 0.62, 0.86], y = h * 0.7, s = Math.min(w * 0.065, h * 0.17);
    const px = w * 0.5, py = h * 0.17, r = h * 0.075;
    // the pipeline
    ctx.strokeStyle = rgba(C.muted, 0.4 * out); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    // the work: one slow task at first, a steady stream once the agents are in place
    const lead = u < 2 ? 0.05 + u * 0.1 : 0.25 + (u - 2) * 0.42;
    for (let i = 0; i < 14; i++) {
      const p = lead - i * 0.14;
      if (p < 0 || p > 1 || (i > 0 && u < 2)) continue;
      ctx.fillStyle = rgba(C.leaf, out);
      ctx.beginPath(); ctx.arc(p * w, y, 2.8, 0, Math.PI * 2); ctx.fill();
    }
    // the tools they already have: backlog, code, tests, release
    xs.forEach((fx, i) => {
      const x = fx * w, d = dock(i);
      ctx.fillStyle = v("--night", "#0d1b1e"); ctx.fillRect(x - s, y - s, s * 2, s * 2);
      ctx.strokeStyle = rgba(C.text, lerp(0.5, 0.9, d) * out); ctx.lineWidth = 1.3;
      ctx.strokeRect(x - s, y - s, s * 2, s * 2);
      const g = s * 0.5;
      ctx.beginPath();
      if (i === 0) for (const k of [-1, 0, 1]) { ctx.moveTo(x - g, y + k * g * 0.8); ctx.lineTo(x + g, y + k * g * 0.8); }
      if (i === 1) {
        ctx.moveTo(x - g * 0.4, y - g * 0.8); ctx.lineTo(x - g * 1.2, y); ctx.lineTo(x - g * 0.4, y + g * 0.8);
        ctx.moveTo(x + g * 0.4, y - g * 0.8); ctx.lineTo(x + g * 1.2, y); ctx.lineTo(x + g * 0.4, y + g * 0.8);
      }
      if (i === 2) { ctx.moveTo(x - g, y); ctx.lineTo(x - g * 0.25, y + g * 0.7); ctx.lineTo(x + g, y - g * 0.7); }
      if (i === 3) {
        ctx.moveTo(x, y + g); ctx.lineTo(x, y - g);
        ctx.moveTo(x - g * 0.8, y - g * 0.2); ctx.lineTo(x, y - g); ctx.lineTo(x + g * 0.8, y - g * 0.2);
      }
      ctx.stroke();
      // the agent leaves the developer's side, docks on the tool and stays in touch
      if (d > 0) {
        const ax = lerp(px, x, d), ay = lerp(py + r * 3, y - s, d);
        ctx.setLineDash([2, 3]);
        ctx.strokeStyle = rgba(C.signal, 0.5 * d * out); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(px, py + r * 3); ctx.lineTo(ax, ay); ctx.stroke();
        ctx.setLineDash([]);
        const pulse = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.3);
        ctx.fillStyle = rgba(C.signal, 0.2 * pulse * d * out);
        ctx.beginPath(); ctx.arc(ax, ay, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgba(C.signal, out);
        ctx.beginPath(); ctx.arc(ax, ay, 3.4, 0, Math.PI * 2); ctx.fill();
      }
    });
    // the developer, who stays in charge
    ctx.strokeStyle = rgba(C.amber, out); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(px, py - r * 0.4, r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(px, py + r * 2.7, r * 1.9, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  }

  /* ---------- 12. Research pipeline: papers are screened, mapped and written up with their sources ---------- */
  const KEPT = [[0.45, 0.24], [0.6, 0.14], [0.52, 0.52], [0.66, 0.42], [0.46, 0.82], [0.63, 0.78]];
  const CITES = [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5], [2, 5]];
  function research(ctx, w, h, t) {
    const cyc = 7.5, u = t % cyc;
    const out = 1 - ease((u - 6.6) / 0.8);            // everything fades before the loop restarts
    const gate = w * 0.31, N = 18;
    const pw = Math.max(5, w * 0.026), ph = pw * 1.3;
    // the map of the literature: links between the papers that were kept
    CITES.forEach(([a, b], i) => {
      const f = ease((u - 1.7 - i * 0.08) / 0.4);
      if (f <= 0) return;
      const A = KEPT[a], B = KEPT[b];
      ctx.strokeStyle = rgba(C.signal, 0.55 * out); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(A[0] * w, A[1] * h); ctx.lineTo(lerp(A[0], B[0], f) * w, lerp(A[1], B[1], f) * h); ctx.stroke();
    });
    // the papers: every third one is relevant and passes the screening
    for (let i = 0; i < N; i++) {
      const sx = (0.03 + 0.22 * hash(i + 71)) * w, sy = (0.1 + 0.8 * ((i * 7) % N) / (N - 1)) * h;
      const start = 0.35 + i * 0.05, keep = i % 3 === 0 ? KEPT[i / 3] : null;
      const f = ease((u - start) / 1.1);
      let x, y, a = ease(u / 0.4) * 0.8, col = C.muted;
      if (keep) {
        x = lerp(sx, keep[0] * w, f); y = lerp(sy, keep[1] * h, f);
        if (x > gate) { col = C.leaf; a = 1; }
      } else {
        x = lerp(sx, gate - pw * (1 + 7 * hash(i + 90)), f); y = sy; a *= 1 - 0.65 * ease((u - start - 0.5) / 0.7);
      }
      ctx.fillStyle = v("--night", "#0d1b1e"); ctx.fillRect(x - pw / 2, y - ph / 2, pw, ph);
      ctx.fillStyle = rgba(col, 0.25 * a * out); ctx.fillRect(x - pw / 2, y - ph / 2, pw, ph);
      ctx.strokeStyle = rgba(col, a * out); ctx.lineWidth = 1.2; ctx.strokeRect(x - pw / 2, y - ph / 2, pw, ph);
    }
    // the screening line
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = rgba(C.amber, 0.9 * out); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(gate, h * 0.05); ctx.lineTo(gate, h * 0.95); ctx.stroke();
    ctx.setLineDash([]);
    // the review: each line is written with a marker for its source
    const dx = w * 0.78, dy = h * 0.12, dw = w * 0.19, dh = h * 0.76;
    ctx.strokeStyle = rgba(C.text, 0.55 * out); ctx.lineWidth = 1; ctx.strokeRect(dx, dy, dw, dh);
    for (let i = 0; i < 6; i++) {
      const f = ease((u - 2 - i * 0.22) / 0.3);
      if (f <= 0) continue;
      const y = dy + dh * (0.14 + i * 0.145), x = dx + 6, len = (dw - 20) * (i === 5 ? 0.6 : 0.8 + 0.2 * hash(i + 4));
      ctx.strokeStyle = rgba(C.text, 0.65 * out); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len * f, y); ctx.stroke();
      ctx.fillStyle = rgba(C.leaf, f * out);
      ctx.beginPath(); ctx.arc(dx + dw - 6, y, 2, 0, Math.PI * 2); ctx.fill();
    }
  }

  const VIZ = { branches, lifecycle, futures, heat, power, fit, review, mentor, startup, grant, agents, research };

  const items = canvases.map((c) => ({ c, ctx: c.getContext("2d"), fn: VIZ[c.dataset.viz], w: 0, h: 0, on: false }));
  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const it of items) {
      const r = it.c.getBoundingClientRect();
      it.w = r.width; it.h = r.height;
      it.c.width = Math.round(r.width * dpr); it.c.height = Math.round(r.height * dpr);
      it.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }
  function draw(it, t) {
    if (!it.fn || !it.w) return;
    it.ctx.clearRect(0, 0, it.w, it.h);
    it.fn(it.ctx, it.w, it.h, t);
  }

  size();
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still) { items.forEach((it) => draw(it, 2.9)); return; }

  let raf = 0, running = false;
  const t0 = performance.now();
  function loop(now) {
    const t = (now - t0) / 1000;
    let any = false;
    for (const it of items) if (it.on) { draw(it, t); any = true; }
    if (any && !document.hidden) raf = requestAnimationFrame(loop);
    else running = false;
  }
  function kick() { if (!running) { running = true; raf = requestAnimationFrame(loop); } }

  items.forEach((it) => draw(it, 0.1));
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const it = items.find((i) => i.c === e.target);
      if (it) it.on = e.isIntersecting;
    }
    kick();
  });
  items.forEach((it) => io.observe(it.c));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) kick(); });
  window.addEventListener("resize", () => { size(); items.forEach((it) => draw(it, (performance.now() - t0) / 1000)); });
})();
