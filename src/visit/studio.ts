import {
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
  MathUtils,
} from "three";
import { models } from "./models";

type Model = keyof typeof models;

// One canvas follows the visible sheet. The other sheets keep their still renders.
export function createStudio(canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-3.48, 3.48, 3.48, -3.48, 0.1, 36);
  camera.position.z = 12;
  const key = new DirectionalLight(0xfff5ea, 2.35);
  key.position.set(-4, 7, 4);
  const rim = new DirectionalLight(0xffffff, 2.1);
  rim.position.set(2, 4, -5);
  const stage = new Group();
  scene.add(new HemisphereLight(0xfffcf9, 0xd8cfcc, 1.36), key, rim, stage);
  const cache = new Map<Model, Group>();
  let current: Model;

  function select(id: Model, size: number) {
    current = id;
    const model = cache.get(id) ?? models[id]();
    cache.set(id, model);
    stage.clear().add(model);
    if (canvas.width !== size) renderer.setSize(size, size, false);
  }

  function render(yaw = 0, tilt = 0, blink = 1) {
    stage.rotation.set((current === "top" ? 0.33 : 0.27) + tilt, -0.49 + yaw, 0);
    const turn = Math.sin(yaw);
    const lift = (1 - Math.cos(yaw)) / 2;
    stage.position.set(0, 0, 0);
    stage.scale.setScalar(1.13);
    if (current === "top") {
      // Keep the keyboard and mouse inside the frame through a full rotation.
      stage.position.set(0.27 * Math.cos(yaw), 0.04, 0);
      stage.scale.setScalar(1 - 0.12 * Math.min(1, lift * 6));
      const face = stage.getObjectByName("face")!;
      face.position.x = turn * 0.17;
      face.position.y = 0.41 - tilt * 0.6;
      for (const eye of ["eye1", "eye-1"]) face.getObjectByName(eye)!.scale.y = blink;
    } else if (current === "ajudme") {
      stage.getObjectByName("magnifier")!.position.set(turn * 0.85, -tilt * 2.5, 0);
    } else if (current === "couvert") {
      const toast = stage.getObjectByName("toast")!;
      toast.position.y = lift * 0.8;
      toast.rotation.y = -0.28 - turn;
    } else if (current === "antes") {
      stage.getObjectByName("shutter")!.position.x = 0.51 * Math.min(1, Math.abs(turn) + lift);
    } else if (current === "nubank") {
      const step = Math.round(turn * 5);
      stage.traverse((node) => {
        if (!(node instanceof Mesh) || !node.name.startsWith("led-")) return;
        const [, row, column] = node.name.split("-");
        const lit = (Number(row) + step - Number(column)) % 3 === 0;
        node.material.emissive.setHex(lit ? 0xff7020 : 0x95ffa5);
      });
    }
    renderer.render(scene, camera);
  }

  function dispose() {
    for (const group of cache.values()) {
      group.traverse((object) => {
        if (object instanceof Mesh) {
          object.geometry.dispose();
          object.material.map?.dispose();
          object.material.dispose();
        }
      });
    }
    renderer.dispose();
    canvas.remove();
  }
  return { select, render, dispose };
}

export function mountStudio(root: HTMLElement) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return;
  const studio = createStudio(canvas, context);
  const slots = root.querySelectorAll<HTMLButtonElement>("[data-model]");
  const visibility = new Map<HTMLButtonElement, number>();
  const events = new AbortController();
  const options = { signal: events.signal };
  let active: HTMLButtonElement | undefined;
  let yaw = 0,
    tilt = 0,
    targetYaw = 0,
    targetTilt = 0;
  let scrollTurn = 0,
    targetScrollTurn = 0;
  let frame = 0,
    last = 0,
    blinkStart = -1000,
    timer = 0;
  let drag: { start: number; base: number } | undefined;
  let spin: { start: number; base: number } | undefined;
  let moved = false;

  function draw(now: number) {
    frame = 0;
    if (!active || document.hidden) return;
    const dt = Math.min((now - last) / 1000, 0.035);
    last = now;
    if (spin) {
      const t = Math.min(1, (now - spin.start) / 290);
      yaw = spin.base + (Math.PI * 2 * (1 - Math.cos(Math.PI * t))) / 2;
      if (t === 1) {
        yaw = spin.base;
        spin = undefined;
      }
    } else {
      yaw = MathUtils.damp(yaw, targetYaw, 15, dt);
    }
    tilt = MathUtils.damp(tilt, targetTilt, 15, dt);
    scrollTurn = MathUtils.damp(scrollTurn, targetScrollTurn, 20, dt);
    const blink = MathUtils.clamp(Math.abs(now - blinkStart - 85) / 85, 0.09, 1);
    studio.render(yaw + scrollTurn, tilt, blink);
    const remaining =
      Math.abs(targetYaw - yaw) + Math.abs(targetTilt - tilt) + Math.abs(targetScrollTurn - scrollTurn);
    if (spin || blink < 1 || remaining > 0.001) requestDraw();
  }
  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    if (!active) return;
    const size = Math.min(1400, Math.round(active.clientWidth * Math.min(devicePixelRatio, 2)));
    studio.select(active.dataset.model as Model, size);
    studio.render(yaw + scrollTurn, tilt);
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        visibility.set(entry.target as HTMLButtonElement, entry.intersectionRatio);
      const next = [...visibility].sort((a, b) => b[1] - a[1])[0];
      const button = next?.[1] > 0 ? next[0] : undefined;
      if (active === button) return;
      if (active) active.disabled = true;
      active = button;
      canvas.remove();
      clearInterval(timer);
      drag = undefined;
      spin = undefined;
      moved = false;
      yaw = tilt = targetYaw = targetTilt = scrollTurn = targetScrollTurn = 0;
      if (!button) return;
      resize();
      button.append(canvas);
      button.disabled = false;
      if (button.dataset.model === "top") {
        timer = window.setInterval(() => {
          blinkStart = performance.now();
          requestDraw();
        }, 3600);
      }
    },
    { threshold: [0, 0.25, 0.5, 0.75, 1] },
  );

  const sizes = new ResizeObserver(resize);
  if (CSS.supports("animation-timeline: view()")) {
    window.addEventListener(
      "scroll",
      () => {
        if (!active || drag) return;
        const { top, bottom, height } = active.getBoundingClientRect();
        const hidden = Math.max(0, bottom - innerHeight) + Math.min(0, top);
        const turn = MathUtils.clamp(hidden / height, -1, 1) * 0.95;
        if (turn === targetScrollTurn) return;
        targetScrollTurn = turn;
        requestDraw();
      },
      { ...options, passive: true },
    );
  }
  for (const button of slots) {
    observer.observe(button);
    sizes.observe(button);
    button.addEventListener(
      "pointerdown",
      (event) => {
        if (!event.isPrimary || event.button !== 0) return;
        moved = false;
        spin = undefined;
        targetYaw = yaw;
        drag = { start: event.clientX, base: yaw };
        button.setPointerCapture(event.pointerId);
      },
      options,
    );
    button.addEventListener(
      "lostpointercapture",
      () => {
        drag = undefined;
        yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
        targetYaw = targetTilt = 0;
        requestDraw();
      },
      options,
    );
    button.addEventListener(
      "click",
      (event) => {
        if (moved && event.detail) return;
        if (event.detail === 0) {
          spin = undefined;
          yaw = targetYaw = yaw === 0 ? 0.95 : 0;
        } else {
          targetYaw = 0;
          spin = { start: performance.now(), base: yaw };
        }
        requestDraw();
      },
      options,
    );
  }
  window.addEventListener(
    "pointermove",
    (event) => {
      if (!active || !event.isPrimary) return;
      if (drag) {
        const dx = event.clientX - drag.start;
        if (Math.abs(dx) > 4) moved = true;
        yaw = targetYaw = drag.base + dx * 0.012;
      } else if (event.pointerType === "mouse") {
        targetYaw = (event.clientX / innerWidth - 0.5) * 0.54;
        targetTilt = (event.clientY / innerHeight - 0.5) * 0.23;
      } else return;
      requestDraw();
    },
    options,
  );
  document.addEventListener("visibilitychange", requestDraw, options);
  function dispose() {
    if (events.signal.aborted) return;
    events.abort();
    observer.disconnect();
    sizes.disconnect();
    clearInterval(timer);
    cancelAnimationFrame(frame);
    if (active) active.disabled = true;
    studio.dispose();
  }
  canvas.addEventListener("webglcontextlost", dispose, options);
  return dispose;
}
