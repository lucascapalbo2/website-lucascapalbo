import type { Actor } from "./actor";
import type { cables } from "./cables";
import type { Computer } from "./computer";
import { clamp } from "./kit";
import type { Spot } from "./prop";

const circle = Math.PI * 2;
/** An object's radius in slot widths, so its surface stays under the finger that turns it. */
const radius = 0.23;
/** Seconds. How long what was typed on the first sheet stays on the screen. */
export const kept = 2.6;

/** Where on an object an event happened. */
const spot = ({ box }: Actor, { clientX, clientY }: MouseEvent): Spot => ({
  x: ((clientX - box.left) / box.width) * 2 - 1,
  y: 1 - ((clientY - box.top) / box.height) * 2,
});

/** What the visitor does with a mouse, a finger or a keyboard. Times are in seconds, on the stage's clock. */
export function hands(
  root: HTMLElement,
  actors: Actor[],
  pc: Computer,
  mail: HTMLElement,
  pen: HTMLTextAreaElement,
  pluck: ReturnType<typeof cables>["pluck"],
  reboot: () => void,
  clock: () => number,
  notice: () => void,
  signal: AbortSignal,
) {
  const state = {
    x: 0,
    y: 0,
    /** There is a mouse over the page. */
    here: false,
    scrolled: -9,
    typed: -9,
    /** When a letter last landed on the first computer. Keys that write nothing do not count. */
    wrote: -9,
    /** Enter was pressed after typing something on the first sheet. */
    cheered: -9,
    words: "",
    held: undefined as Actor | undefined,
    /** The visitor is reaching for the contact button. A finger cannot show that, so touch always counts. */
    reaching: !matchMedia("(hover: hover)").matches,
  };

  function on<T extends EventTarget, K extends keyof (WindowEventMap & HTMLElementEventMap)>(
    target: T,
    type: K,
    run: (event: (WindowEventMap & HTMLElementEventMap)[K]) => void,
  ) {
    target.addEventListener(type, run as EventListener, { signal, passive: true });
  }

  on(window, "scroll", () => {
    state.scrolled = clock();
    notice();
  });

  on(window, "pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    if (state.here && !state.held) pluck(state.x, state.y, event.clientX, event.clientY);
    state.here = true;
    state.x = event.clientX;
    state.y = event.clientY;
    pc.mouse((event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1, event.buttons === 1);
    for (const actor of actors) {
      if (!actor.holder.visible || state.held === actor) continue;
      const { x, y } = spot(actor, event);
      // Only the object under the pointer answers it. Everything else stays still for whoever is reading.
      const near = Math.abs(x) < 1 && Math.abs(y) < 1;
      actor.hover.target = near ? 1 : 0;
      actor.yaw.target = Math.round(actor.yaw.target / circle) * circle + (near ? x * 0.14 : 0);
      actor.tilt.target = near ? y * -0.07 : 0;
      actor.x.target = clamp(x, -1, 1);
      actor.y.target = clamp(y, -1, 1);
    }
    notice();
  });
  on(document.documentElement, "pointerleave", () => {
    state.here = false;
    for (const actor of actors) actor.hover.target = actor.tilt.target = 0;
    notice();
  });
  for (const type of ["pointerdown", "pointerup"] as const)
    on(window, type, (event) => {
      if (event.pointerType !== "mouse") {
        const { clientX: x, clientY: y } = event;
        if (type === "pointerdown" && pluck(x - 14, y - 14, x + 14, y + 14)) notice();
        return;
      }
      pc.mouse((event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1, type === "pointerdown");
      notice();
    });
  for (const type of ["keydown", "keyup"] as const)
    on(window, type, (event) => {
      if (!pc.keyboard.press(event.code, type === "keydown")) return;
      state.typed = clock();
      notice();
    });

  const [door, last] = [actors[0], actors[actors.length - 1]];
  door.use = reboot;
  last.use = () => pen.focus({ preventScroll: true });
  // Letters land on the computer that is in view. On the last sheet they go into a real field, which knows about accents.
  addEventListener(
    "keydown",
    (event) => {
      const on = document.activeElement;
      if (event.metaKey || event.ctrlKey || event.altKey || on?.matches("input, textarea") || document.querySelector("dialog[open]")) return;
      const letter = event.key.length === 1;
      const inView = ({ box }: Actor) => box.bottom > 0 && box.top < innerHeight * 0.8;
      if (inView(last) && !inView(door)) {
        if ((letter && event.key !== " ") || event.key === "Dead") last.use!();
        return;
      }
      if (!inView(door)) return;
      if (clock() - state.wrote > kept) state.words = "";
      const idle = !on?.matches("a, button");
      if (letter && (event.key !== " " || (state.words && idle))) state.words += event.key;
      else if (event.key === "Backspace") state.words = state.words.slice(0, -1);
      else if (event.key === "Enter" && idle && state.words) {
        state.words = "";
        state.cheered = clock();
      } else return;
      // While someone is writing, the space bar is a letter and not a way down the page.
      if (event.key === " ") event.preventDefault();
      state.wrote = clock();
      notice();
    },
    { signal },
  );

  if (!state.reaching)
    for (const [type, value] of [["pointerenter", true], ["pointerleave", false], ["focus", true], ["blur", false]] as const)
      on(mail, type, () => {
        state.reaching = value || document.activeElement === mail;
        notice();
      });

  for (const actor of actors) {
    let start = { x: 0, y: 0, yaw: 0, id: -1 };
    let trail: { x: number; t: number }[] = [];
    let moved = false;
    on(actor.slot, "pointerdown", (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      state.held = actor;
      moved = false;
      start = { x: event.clientX, y: event.clientY, yaw: actor.yaw.value, id: event.pointerId };
      trail = [];
      actor.slot.setPointerCapture(event.pointerId);
      notice();
    });
    on(actor.slot, "pointermove", (event) => {
      if (state.held !== actor || event.pointerId !== start.id) return;
      const dx = event.clientX - start.x;
      if (Math.hypot(dx, event.clientY - start.y) > 4) moved = true;
      // Whoever has turned one object knows about the others.
      if (Math.abs(dx) > 12) root.classList.add("turned");
      actor.yaw.jump(start.yaw + dx / (actor.box.width * radius));
      trail.push({ x: event.clientX, t: event.timeStamp });
      notice();
    });
    on(actor.slot, "lostpointercapture", (event) => {
      if (state.held !== actor) return;
      state.held = undefined;
      // It leaves the hand at the hand's speed, coasts a little and comes back to face the reader.
      const recent = trail.filter((point) => event.timeStamp - point.t < 90);
      const [first, final] = [recent[0], recent[recent.length - 1]];
      const speed = recent.length > 1 ? ((final.x - first.x) / (final.t - first.t)) * 1000 : 0;
      actor.yaw.velocity = clamp(speed / (actor.box.width * radius), -14, 14);
      actor.yaw.target = Math.round((actor.yaw.value + actor.yaw.velocity * 0.22) / circle) * circle;
      notice();
    });
    const tap = (at?: Spot) => {
      root.classList.add("turned");
      actor.tap(at);
      notice();
    };
    on(actor.slot, "click", (event) => {
      if (!moved) tap(spot(actor, event));
    });
    // The same tap from the keyboard, on the button under the object.
    const button = actor.slot.nextElementSibling as HTMLElement | null;
    if (button) on(button, "click", () => tap());
  }
  return Object.assign(state, {
    /** A phone's keyboard does not say which key was pressed, so the toy one goes by the letter that arrived. */
    strike(letter: string) {
      const key = letter.normalize("NFD")[0]?.toUpperCase() ?? "";
      const code = key === " " ? "Space" : /[A-Z]/.test(key) ? `Key${key}` : /\d/.test(key) ? `Digit${key}` : "";
      if (clock() - state.typed < 0.15 || !pc.keyboard.press(code, true)) return;
      state.typed = clock();
      setTimeout(() => {
        pc.keyboard.press(code, false);
        notice();
      }, 90);
    },
  });
}
