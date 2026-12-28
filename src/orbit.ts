import { check, votesFor } from "./motor";

export function startOrbit(root: HTMLElement, cancelLookup: () => void) {
  const el = <T extends HTMLElement = HTMLElement>(s: string) =>
    root.querySelector<T>(s)!;
  const map = el(".map");
  const nodes = Array.from(map.querySelectorAll<HTMLButtonElement>(".node"));
  const paths = Array.from(map.querySelectorAll<SVGPathElement>(".links path"));
  const play = el<HTMLButtonElement>("#play-stream"),
    speed = el<HTMLSelectElement>("#orbit-speed");
  const limit = el<HTMLInputElement>("#alert-limit");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const fa = (n: number) => n.toLocaleString("fa-IR");
  const entries = check.map((p) => ({ ...p, percent: votesFor(p, 5) * 20 }));
  const bars = Array.from(root.querySelectorAll<HTMLButtonElement>(".measure"));
  let playing = !motion.matches,
    visible = false,
    hover = false,
    elapsed = 0,
    angle = 0,
    index = 0,
    frame = 0,
    last = 0;
  function draw() {
    nodes.forEach((node, i) => {
      const r = i % 2 === 0 ? 39 : 25;
      const a = angle + (i * Math.PI) / 3 - Math.PI / 2;
      const dx = Math.cos(a) * r,
        dy = Math.sin(a) * r;
      node.style.left = 50 + dx + "%";
      node.style.top = 50 + dy + "%";
      paths[i].setAttribute(
        "d",
        "M50 50 Q" +
          (50 + dx * 0.5 - dy * 0.18) +
          " " +
          (50 + dy * 0.5 + dx * 0.18) +
          " " +
          (50 + dx) +
          " " +
          (50 + dy),
      );
    });
  }
  function show() {
    const row = entries[index],
      threshold = limit.valueAsNumber,
      yes = row.percent >= threshold;
    nodes[1].dataset.ask = "دمای " + fa(row.t) + " و لرزش " + fa(row.v);
    el("#current-row").textContent =
      "نمونه " + fa(index + 1) + " از " + fa(entries.length);
    el("#degrees-live").textContent = fa(row.t);
    el("#vib-live").textContent = fa(row.v);
    el("#vote-live").textContent = fa(row.percent) + "٪";
    el("#limit-value").textContent = fa(threshold) + "٪";
    el("#decision").textContent = yes
      ? row.y
        ? "هشدار درست"
        : "هشدار اشتباه"
      : row.y
        ? "مشکل پنهان"
        : "عادیِ درست";
    el("#decision").classList.toggle("wrong", yes !== !!row.y);
    el("#truth").textContent = row.y
      ? "برچسب نمونه · مشکل‌دار"
      : "برچسب نمونه · عادی";
    bars.forEach((b, i) => {
      b.setAttribute("aria-pressed", String(i === index));
      b.classList.toggle(
        "miss",
        entries[i].percent >= threshold !== !!entries[i].y,
      );
    });
    root.style.setProperty("--threshold", threshold + "%");
  }
  function tick(now: number) {
    if (!visible || !playing || document.hidden) {
      frame = 0;
      return;
    }
    frame = requestAnimationFrame(tick);
    if (now - last < 32) return;
    const dt = Math.min(100, now - last) * Number(speed.value);
    last = now;
    if (!hover) {
      angle = (angle + (dt * 2 * Math.PI) / 58000) % (2 * Math.PI);
      draw();
    }
    elapsed += dt;
    if (elapsed >= 4200) {
      index = (index + 1) % entries.length;
      elapsed %= 4200;
      show();
    }
    const stage = elapsed < 1100 ? 0 : elapsed < 2600 ? 1 : 4;
    if (map.dataset.stage !== String(stage)) {
      map.dataset.stage = String(stage);
      nodes.forEach((n, i) => {
        n.classList.toggle("pulse", i === stage);
        paths[i].classList.toggle("pulse", i === stage);
      });
    }
  }
  function schedule() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (playing && visible && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function setPlaying(state: boolean) {
    playing = state;
    root.classList.toggle("paused", !state);
    play.textContent = state ? "توقف پخش" : "ادامه پخش";
    el("#run-mode").textContent = state ? "در حال پخش" : "متوقف";
    if (state) {
      cancelLookup();
      nodes.forEach((n, i) => {
        n.classList.remove("running");
        paths[i].classList.remove("running");
      });
    } else {
      map.dataset.stage = "";
      nodes.forEach((n, i) => {
        n.classList.remove("pulse");
        paths[i].classList.remove("pulse");
      });
    }
    schedule();
  }
  function step(i: number) {
    setPlaying(false);
    cancelLookup();
    index = i;
    elapsed = 0;
    show();
  }
  bars.forEach((b, i) => (b.onclick = () => step(i)));
  play.onclick = () => setPlaying(!playing);
  el("#step-next").onclick = () => step((index + 1) % entries.length);
  limit.oninput = () => {
    setPlaying(false);
    cancelLookup();
    show();
  };
  motion.addEventListener("change", () => {
    if (motion.matches) setPlaying(false);
  });
  map.addEventListener("pointerenter", (e) => {
    hover = e.pointerType === "mouse";
  });
  map.addEventListener("pointerleave", () => (hover = false));
  map.addEventListener("focusin", () => setPlaying(false));
  map.addEventListener("pointerdown", () => setPlaying(false));
  el("#ask").addEventListener("focus", () => setPlaying(false));
  document.addEventListener("visibilitychange", schedule);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(root);
  draw();
  show();
  setPlaying(playing);
  return () => setPlaying(false);
}
