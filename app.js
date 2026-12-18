"use strict";

(() => {
  const get = id => document.getElementById(id);
  const canvas = get("city");
  const count = get("count");
  const speed = get("speed");
  const levels = get("levels");
  const avoidance = get("avoidance");
  const pause = get("pause");
  const orbit = get("orbit");
  const top = get("top");
  const view = new CityView(canvas, Orbits.makeCity());
  const outputs = ["time", "completed", "entries", "pairs"].map(get);
  let simulation;
  let paused = false;
  let previousTime;
  let accumulator = 0;
  let pointer;

  function updateMetrics() {
    const values = [(simulation.ticks * Orbits.DT).toFixed(1) + " s",
      simulation.completed, simulation.entries, simulation.activePairs];
    outputs.forEach((node, i) => {
      const value = String(values[i]);
      if (node.textContent !== value) node.textContent = value;
    });
  }

  function reset() {
    simulation = new Orbits.Simulation({
      count: Number(count.value),
      layered: levels.value === "layered",
      avoidance: avoidance.checked
    });
    accumulator = 0;
    previousTime = undefined;
    get("higher-levels").hidden = get("highest-level").hidden = !simulation.layered;
    updateMetrics();
    view.draw(simulation);
  }

  function setCamera(topDown) {
    view.setView(topDown);
    orbit.setAttribute("aria-pressed", String(!topDown));
    top.setAttribute("aria-pressed", String(topDown));
  }

  function rotate(yaw, pitch) {
    view.orbit(yaw, pitch);
    orbit.setAttribute("aria-pressed", "true");
    top.setAttribute("aria-pressed", "false");
  }

  count.addEventListener("input", () => { get("count-value").value = count.value; });
  count.addEventListener("change", reset);
  levels.addEventListener("change", reset);
  get("reset").addEventListener("click", reset);
  speed.addEventListener("input", () => { get("speed-value").value = speed.value + "×"; });
  avoidance.addEventListener("change", () => { simulation.avoidance = avoidance.checked; });
  get("trails").addEventListener("change", event => { view.trails = event.target.checked; });
  pause.addEventListener("click", () => {
    paused = !paused;
    previousTime = undefined;
    pause.textContent = paused ? "Resume" : "Pause";
  });
  orbit.addEventListener("click", () => setCamera(false));
  top.addEventListener("click", () => setCamera(true));
  get("zoom-in").addEventListener("click", () => view.magnify(1.2));
  get("zoom-out").addEventListener("click", () => view.magnify(1 / 1.2));

  canvas.addEventListener("pointerdown", event => {
    if (event.button !== 0 || pointer) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", event => {
    if (!pointer || event.pointerId !== pointer.id) return;
    rotate((event.clientX - pointer.x) * 0.009, (event.clientY - pointer.y) * 0.007);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });
  canvas.addEventListener("lostpointercapture", () => { pointer = undefined; });
  canvas.addEventListener("wheel", event => {
    event.preventDefault();
    view.magnify(event.deltaY < 0 ? 1.10 : 1 / 1.10);
  }, { passive: false });
  canvas.addEventListener("keydown", event => {
    const directions = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0],
      ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] };
    if (directions[event.key]) rotate(...directions[event.key]);
    else if (event.key === "+" || event.key === "=") view.magnify(1.2);
    else if (event.key === "-") view.magnify(1 / 1.2);
    else return;
    event.preventDefault();
  });

  function frame(time) {
    const elapsed = previousTime === undefined ? 0 : Math.min((time - previousTime) / 1000, 0.1);
    previousTime = time;
    if (!paused) {
      accumulator += elapsed * Number(speed.value);
      while (accumulator >= Orbits.DT) {
        simulation.step();
        accumulator -= Orbits.DT;
      }
    }
    view.draw(simulation);
    updateMetrics();
    requestAnimationFrame(frame);
  }

  reset();
  requestAnimationFrame(frame);
})();
