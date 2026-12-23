import {
  BackSide,
  type BufferGeometry,
  DoubleSide,
  FrontSide,
  MathUtils,
  Mesh,
  MeshDepthMaterial,
  NeutralToneMapping,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Texture,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { Actor, type View } from "./actor";
import { cables } from "./cables";
import { carrier, type Pin } from "./carrier";
import { catalog } from "./catalog";
import { computer } from "./computer";
import { courier } from "./courier";
import { hands } from "./hands";
import { clamp, Spring } from "./kit";
import { keyLight, studio } from "./light";
import { mind } from "./mind";
import { notebook } from "./notebook";
import { printer } from "./printer";
import type { Locale, Prop } from "./prop";
import { table } from "./table";

export type Stage = {
  /** Takes one object apart, or puts them all back together. */
  open(id: string | null): void;
  speak(locale: Locale): void;
  /** What the visitor is writing on the last sheet. It shows on the computer and plugs the last cable in. */
  write(text: string, writing: boolean): void;
  dispose(): void;
};

/** One object per chapter, by the chapter's id. A chapter without one keeps its still image. */
const objects: Record<string, () => Prop> = {
  nubank: catalog,
  ajudme: notebook,
  couvert: table,
  antes: printer,
};

/** Missing from the published types. */
type Program = { isReady(): boolean };

const lens = 20;
/** Most pixels ever drawn at once. */
const budget = 6e6;

export function mountStage(root: HTMLElement, onLost: () => void): Stage | undefined {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new WebGLRenderer({ canvas, context });
  // Reading the compiler's log makes a first visit wait for every shader, one by one.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const environment = studio(renderer);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.52;
  const camera = new PerspectiveCamera(lens);
  const key = keyLight(innerWidth < 800 ? 1024 : 2048);
  scene.add(key, key.target);

  const bar = document.querySelector<HTMLElement>(".bar")!;
  const mail = root.querySelector<HTMLElement>("[data-socket]")!;
  const pen = root.querySelector("textarea")!;
  const carried = carrier(canvas);
  root.after(carried.host);

  const actors = [...root.querySelectorAll<HTMLElement>(".sheet")].flatMap((sheet, i) => {
    const slot = sheet.querySelector<HTMLElement>("[data-model]");
    if (!slot) return [];
    const right = i % 2 === 0 || sheet.matches(".closing");
    return new Actor(sheet, slot, right ? 1 : -1, objects[slot.dataset.model!]);
  });
  const [door, last] = [actors[0], actors[actors.length - 1]];
  const pc = computer();
  const night = Number(new Intl.DateTimeFormat("en", { timeZone: "America/Sao_Paulo", hour: "numeric", hourCycle: "h23" }).format());
  const face = mind(pc, door, last, night < 5);
  const wires = cables(actors, pc.port, root.querySelector<HTMLElement>("h1 span:last-child")!, mail);
  const disk = courier(actors[actors.length - 2], last, pc.drive);
  scene.add(...actors.map((actor) => actor.holder), wires.group, disk.group);

  const view: View = { width: 1, height: 1, canvas: 1, room: 1, y: scrollY };
  const rush = new Spring(0, 0.3);
  let born = 0;
  let request = 0;
  let before = 0;
  /** Frames drawn in a row. */
  let busy = 0;
  let idle = 0;
  let noticed = 0;
  let sharpest = 2;
  let ratio = 0;
  let draft = { text: "", writing: false };

  const clock = () => (born ? (performance.now() - born) / 1000 : 0);
  function ask() {
    if (born && !request) request = requestAnimationFrame(draw);
  }
  /** The visitor did something, as opposed to something still settling. */
  function notice() {
    noticed = clock();
    face.blinks(noticed);
    ask();
  }
  const events = new AbortController();
  const visitor = hands(root, actors, pc, mail, pen, wires.pluck, face.reboot, clock, notice, events.signal);

  function resize() {
    const sharp = Math.min(devicePixelRatio, sharpest, Math.sqrt(budget / (view.width * view.canvas)));
    const size = [view.width, view.canvas].map((side) => Math.floor(side * sharp));
    // Setting a size wipes the canvas, even when it is the same size.
    if (sharp === ratio && canvas.width === size[0] && canvas.height === size[1]) return;
    ratio = sharp;
    renderer.setPixelRatio(ratio);
    renderer.setSize(view.width, view.canvas, false);
    const distance = view.canvas / 2 / Math.tan(MathUtils.degToRad(lens / 2));
    Object.assign(camera, { aspect: view.width / view.canvas, near: distance * 0.4, far: distance * 1.8 });
    camera.position.z = distance;
    camera.updateProjectionMatrix();
    const reach = Math.max(view.width, view.canvas) * 0.62;
    key.position.set(-0.55 * reach, 1.15 * reach, reach);
    Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 3.4 });
    key.shadow.camera.updateProjectionMatrix();
  }

  /** Measures the page: where each object is, and between which scroll positions its story runs. */
  function fit() {
    const { room } = Object.assign(view, {
      width: document.documentElement.clientWidth,
      height: innerHeight,
      canvas: canvas.clientHeight,
      room: innerHeight - bar.offsetHeight,
    });
    const top = innerHeight - room - scrollY;
    const length = root.offsetTop + root.offsetHeight;
    const pins: Pin[] = [];
    for (const actor of actors) {
      const { sheet, slot } = actor;
      if (getComputedStyle(slot.closest(".wrap")!).position === "sticky") {
        const [lip, foot] = [getComputedStyle(sheet).paddingTop, getComputedStyle(sheet).paddingBottom].map(parseFloat);
        actor.from = sheet.getBoundingClientRect().top - top + lip;
        actor.to = actor.from + sheet.offsetHeight - lip - foot - room;
        pins.push({ start: actor.from, room: actor.to - actor.from });
      } else {
        const box = slot.getBoundingClientRect();
        const middle = box.top + box.height / 2 - top;
        actor.from = middle - room * 0.76;
        actor.to = middle - room * 0.26;
      }
    }
    door.from = -1;
    door.to = 0;
    // The last cable lands when its button is well in sight, or at the very end of the page.
    const reached = mail.getBoundingClientRect().bottom + scrollY - innerHeight * 0.94;
    last.from = Math.min(pins.length ? Infinity : reached, length - innerHeight);
    last.to = last.from + 1;
    carried.hold(pins, length);
    resize();
    if (born) draw(before);
  }

  let pace = { frames: 0, time: 0 };
  let blurred: { sharpest: number; mean: number } | undefined;
  let settled = false;
  /** A device that cannot keep up gets fewer pixels. If that does not help, the limit is elsewhere, such as a battery saver, and they come back. */
  function adapt(gap: number) {
    if (settled || busy < 8 || gap > 0.25) return;
    pace = { frames: pace.frames + 1, time: pace.time + gap };
    if (pace.frames < 40) return;
    const mean = pace.time / pace.frames;
    pace = { frames: 0, time: 0 };
    if (blurred && mean > blurred.mean * 0.88) {
      sharpest = blurred.sharpest;
      settled = true;
    } else if (mean > 0.024 && ratio > 1) {
      blurred = { sharpest: ratio, mean };
      sharpest = Math.max(1, ratio * 0.8);
    } else {
      blurred = undefined;
      return;
    }
    resize();
  }

  function draw(now: number) {
    cancelAnimationFrame(request);
    request = 0;
    if (document.hidden) return;
    const gap = Math.max(0, now - before) / 1000;
    const dt = Math.min(gap, 0.05);
    const age = (now - born) / 1000;
    before = now;
    if (dt) rush.target = busy ? clamp((scrollY - view.y) / view.height / dt, -6, 6) : 0;
    view.y = scrollY;
    rush.step(dt);
    adapt(gap);

    let moving = age < 2.4 || !rush.resting;
    for (const actor of actors) moving = actor.step(view, rush.value, dt) || moving;
    // Letters typed into a field that has scrolled away would drag the page back to it.
    if (document.activeElement === pen && (last.box.bottom < 0 || last.box.top > view.height)) pen.blur();
    const reaching = visitor.reaching || !!draft.text;
    wires.plugged.target = reaching ? 1 : 0;
    const linked = reaching && last.live.target === 1;
    root.classList.toggle("linked", linked);
    const plug = wires.tip(face.moved ? last : door);
    moving = face.step({ age, dt, view, visitor, disk, plug, plugged: linked, draft, noticed }) || moving;
    scene.updateMatrixWorld();
    disk.step(view, age, face.moved);
    moving = wires.step(view, age, dt) || moving;
    if (actors.some((actor) => actor.waiting && actor.holder.visible)) void bring();
    carried.carry(view.y);
    renderer.render(scene, camera);

    busy = moving ? busy + 1 : 0;
    clearTimeout(idle);
    if (moving) ask();
    // It blinks while someone is there and holds still once the page has been left alone for a while.
    else if (door.holder.visible || last.holder.visible) {
      const next = face.blinks(age);
      if (next - noticed < face.patience) idle = window.setTimeout(ask, (next - age) * 1000 + 20);
    }
  }

  const caster = new WebGLRenderTarget(1, 1);
  /** Sends an object to the graphics card ahead of time, so nothing stutters when it first shows. */
  async function prepare(object: Object3D) {
    renderer.compile(object, camera, scene);
    // It is drawn once more for its shadow, with other shaders.
    const own = new Map<Mesh, Mesh["material"]>();
    object.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      own.set(node, node.material);
      const [material] = [node.material].flat();
      const side = material.shadowSide ?? [BackSide, FrontSide, DoubleSide][material.side as number];
      node.material = node.customDepthMaterial ?? new MeshDepthMaterial({ side });
    });
    renderer.setRenderTarget(caster);
    renderer.compile(object, camera, scene);
    renderer.setRenderTarget(null);
    own.forEach((material, mesh) => (mesh.material = material));
    while (!events.signal.aborted && !renderer.info.programs!.every((program) => (program as unknown as Program).isReady()))
      await new Promise((done) => setTimeout(done, 16));
    if (events.signal.aborted) return;
    for (const material of [...own.values()].flat())
      for (const value of Object.values(material)) if (value instanceof Texture) renderer.initTexture(value);
  }

  let coming: Promise<void> | undefined;
  /** Makes the nearest object that is still missing. One at a time. */
  function bring() {
    const away = ({ box }: Actor) => Math.abs(box.top + box.height / 2 - view.height / 2);
    const [actor] = actors.filter((each) => each.waiting).sort((a, b) => away(a) - away(b));
    return (coming ??= (async () => {
      const prop = actor.build();
      await prepare(prop.group);
      coming = undefined;
      if (events.signal.aborted) return;
      actor.join(prop);
      ask();
    })());
  }

  /** The still images stand in until the first screen is ready. The other objects follow, one at a time, in spare moments. */
  async function wake() {
    await prepare(scene);
    if (events.signal.aborted) return;
    born = before = performance.now();
    draw(born);
    for (const actor of [door, last]) actor.slot.classList.add("drawn");
    root.classList.add("staged");
    const spare = window.requestIdleCallback ?? setTimeout;
    await new Promise((done) => setTimeout(done, 2200));
    while (!events.signal.aborted && actors.some((actor) => actor.waiting)) {
      await new Promise((done) => spare(done));
      if (!events.signal.aborted) await bring();
    }
  }

  const sizes = new ResizeObserver(fit);
  sizes.observe(root);
  addEventListener("resize", fit, { signal: events.signal });
  document.addEventListener("visibilitychange", ask, { signal: events.signal });
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      onLost();
    },
    { signal: events.signal },
  );
  fit();
  void wake();

  return {
    open(id) {
      for (const actor of actors) actor.open.target = actor.sheet.id === id ? 1 : 0;
      ask();
    },
    speak(locale) {
      for (const actor of actors) actor.speak(locale);
      ask();
    },
    write(text, writing) {
      if (text.length > draft.text.length) visitor.strike(text.slice(-1));
      draft = { text, writing };
      notice();
    },
    dispose() {
      events.abort();
      sizes.disconnect();
      clearTimeout(idle);
      cancelAnimationFrame(request);
      scene.traverse((node) => (node as Object3D & { geometry?: BufferGeometry }).geometry?.dispose());
      environment.dispose();
      caster.dispose();
      renderer.dispose();
      carried.host.remove();
      for (const { slot } of actors) slot.classList.remove("drawn");
      root.classList.remove("staged", "linked");
    },
  };
}
