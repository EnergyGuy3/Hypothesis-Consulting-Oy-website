/* Hypothesis Consulting Oy: Autonomio credit.
   Steps through the Autonomio tools we use, highlighting one at a time and
   typing an example of what it does in a project. The log lines are
   illustrative, not output from a real run. Pauses off screen; people who
   prefer reduced motion see the first line, still. */

(function () {
  "use strict";

  const block = document.querySelector(".tooling");
  if (!block) return;
  const items = [...block.querySelectorAll(".tools li")];
  const nameEl = block.querySelector(".tool-log-name");
  const textEl = block.querySelector(".tool-log-text");
  if (!items.length || !nameEl || !textEl) return;

  const LINES = [
    ["talos", "searching 400 network configurations, best validation loss 0.041"],
    ["milfoil", "profiling the claim with 3 solvers: 2 agree, 1 flags a boundary case"],
    ["canary", "38 citations checked against their sources, 2 need a closer look"],
    ["poise", "workspace ready for the project team, with its own data and notes"],
    ["resolvent", "finding added to the world model, 3 open questions updated"],
    ["galley", "draft report saved, every claim linked to its source"],
  ];

  const show = (i) => {
    items.forEach((li, k) => li.classList.toggle("on", k === i));
    nameEl.textContent = LINES[i][0];
  };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    show(0);
    textEl.textContent = LINES[0][1];
    return;
  }

  let i = 0, n = 0, hold = 0, timer = 0, running = false;
  const TYPE_MS = 28, HOLD_MS = 2600;

  function tick() {
    const text = LINES[i][1];
    if (n < text.length) {
      n += 1;
      textEl.textContent = text.slice(0, n);
      timer = setTimeout(tick, TYPE_MS);
    } else if (hold < HOLD_MS) {
      hold += 100;
      timer = setTimeout(tick, 100);
    } else {
      i = (i + 1) % LINES.length; n = 0; hold = 0;
      show(i); textEl.textContent = "";
      timer = setTimeout(tick, 350);
    }
  }
  function start() { if (running) return; running = true; tick(); }
  function stop() { running = false; clearTimeout(timer); }

  // Hovering a tool jumps the log to it.
  items.forEach((li, k) => li.addEventListener("mouseenter", () => {
    stop(); i = k; n = 0; hold = 0; show(i); textEl.textContent = ""; start();
  }));

  show(0);
  new IntersectionObserver((e) => (e[0].isIntersecting ? start() : stop())).observe(block);
})();
