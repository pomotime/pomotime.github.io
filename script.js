// The try-me timer. Lengths and steps match the app (src/lib/timerLength.ts).
{
  const $ = (id) => document.getElementById(id);
  const PHASES = {
    focus: { minutes: 25, step: 5, max: 180 },
    short: { minutes: 5, step: 1, max: 60 },
    long: { minutes: 15, step: 5, max: 90 },
  };
  const ROUNDS = 4; // focus sessions before a long break
  const PLAY = "M8 4.5v15l12-7.5z";
  const PAUSE = "M7 5h3v14H7zM14 5h3v14h-3z";

  let phase = "focus";
  let done = 0;
  let endAt = null; // timestamp while running, null otherwise
  let left = PHASES.focus.minutes * 60000;

  const total = () => PHASES[phase].minutes * 60000;

  function draw() {
    const ms = endAt === null ? left : Math.min(total(), Math.max(0, endAt - Date.now()));
    const s = Math.ceil(ms / 1000);
    const clock = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    $("time").textContent = clock;
    $("bar").style.strokeDashoffset = (ms / total()) * 100 + 0.5; // the extra 0.5 hides the stroke at zero
    $("play-icon").setAttribute("d", endAt === null ? PLAY : PAUSE);
    $("play").setAttribute("aria-label", endAt === null ? "Start" : "Pause");
    // Like the app, the length can only change before the timer has started.
    const fresh = endAt === null && left === total();
    $("less").disabled = !fresh || PHASES[phase].minutes <= 1;
    $("more").disabled = !fresh || PHASES[phase].minutes >= PHASES[phase].max;
    return ms;
  }

  function go(next) {
    phase = next;
    endAt = null;
    left = total();
    document.body.dataset.phase = phase;
    for (const b of document.querySelectorAll("[data-to]")) b.setAttribute("aria-pressed", b.dataset.to === phase);
    for (const p of document.querySelectorAll("[data-bunny]")) p.hidden = p.dataset.bunny !== phase;
    draw();
  }

  function nextPhase() {
    if (phase !== "focus") return go("focus");
    done += 1;
    go(done % ROUNDS === 0 ? "long" : "short");
  }

  function change(direction) {
    const p = PHASES[phase];
    const steps = p.minutes / p.step;
    const next = direction > 0 ? Math.floor(steps) + 1 : Math.ceil(steps) - 1;
    p.minutes = Math.min(p.max, Math.max(1, next * p.step));
    left = total();
    draw();
  }

  for (const b of document.querySelectorAll("[data-to]")) b.addEventListener("click", () => go(b.dataset.to));
  $("less").addEventListener("click", () => change(-1));
  $("more").addEventListener("click", () => change(1));
  $("reset").addEventListener("click", () => go(phase));
  $("skip").addEventListener("click", nextPhase);
  $("play").addEventListener("click", () => {
    const now = Date.now();
    if (endAt === null) endAt = now + left;
    else {
      left = Math.max(0, endAt - now);
      endAt = null;
    }
    draw();
  });
  setInterval(() => {
    if (endAt !== null && draw() === 0) nextPhase();
  }, 250);

  const week = [["Mon", 75], ["Tue", 50], ["Wed", 100], ["Thu", 25], ["Fri", 90], ["Sat", 0], ["Sun", 60]];
  $("chart").innerHTML = week.map(([day, min]) => `<div>${min || ""}<i style="height:${min * 0.75}%"></i>${day}</div>`).join("");

  if (!/Windows/.test(navigator.userAgent)) document.querySelector(".not-windows").hidden = false;
  draw();
}

// Scroll transitions: mark each piece once as it comes into view (animations are in style.css).
if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  // --i is each item's place in its group, so groups arrive one after another.
  for (const group of document.querySelectorAll(".shelf, .room, .keys, .chart, .work, .more, .install ol")) {
    [...group.children].forEach((el, i) => el.style.setProperty("--i", i));
  }
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("in");
      seen.unobserve(e.target);
    }
  }, { threshold: 0.2 });
  for (const el of document.querySelectorAll(".scene, .inside h2, .more li, .install h2, .install .lead, .install li, footer .wrap")) seen.observe(el);
  document.documentElement.classList.add("motion");
}
