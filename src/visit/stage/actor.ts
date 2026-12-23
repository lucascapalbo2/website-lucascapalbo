import { Group, Vector3 } from "three";
import { over } from "./carrier";
import { beat, easeOut, Spring } from "./kit";
import type { Locale, Prop, Spot } from "./prop";

/** The window during one frame, in CSS pixels. */
export type View = {
  width: number;
  height: number;
  /** The canvas is taller than the window by `over` at each end. */
  canvas: number;
  /** What the bar leaves for a sheet. */
  room: number;
  y: number;
};

/** Object units across one slot. */
const frame = 6.96;
/** Seconds. However fast the page is thrown, a story never plays faster than this. */
const shortest = 1.2;
const [up, down] = [new Vector3(0, 1, 0), new Vector3(0, -1, 0)];

/** One object on the page: where it stands, how far its story has gone and everything that moves it. */
export class Actor {
  readonly holder = new Group();
  readonly rotor = new Group();
  readonly sheet: HTMLElement;
  readonly slot: HTMLElement;
  readonly facing: number;
  box: DOMRect;
  prop?: Prop;
  /** Scroll positions where its cable has landed and where its story is over. */
  from = 0;
  to = 1;
  readonly yaw = new Spring(0, 0.6, 0.82);
  readonly tilt = new Spring(0, 0.45);
  readonly live = new Spring(0, 0.5, 0.7);
  readonly open = new Spring(0, 0.45);
  readonly progress = new Spring(0, 0.18);
  /** A tap does not wait for the scroll: it runs the story to its end. */
  readonly done = new Spring(0, 0.45);
  readonly hover = new Spring(0, 0.35);
  readonly x = new Spring(0, 0.3);
  readonly y = new Spring(0, 0.3);
  private readonly bump = new Spring(0, 0.32, 0.5);
  private readonly push = new Vector3();
  private readonly make?: () => Prop;
  /** What a tap does to an object that is not a prop, such as the computer. */
  use?: () => void;
  private locale: Locale = "pt";
  /** The language the object was made in. Saying it again would send its words to the graphics card twice. */
  private made?: Locale;

  /** `facing` is 1 when the words are on the object's right and -1 when they are on its left. */
  constructor(sheet: HTMLElement, slot: HTMLElement, facing: number, make?: () => Prop) {
    this.sheet = sheet;
    this.slot = slot;
    this.facing = facing;
    this.make = make;
    this.box = slot.getBoundingClientRect();
    this.holder.add(this.rotor);
  }

  get waiting() {
    return !this.prop && !!this.make;
  }

  build() {
    const prop = this.make!();
    prop.speak?.((this.made = this.locale));
    return prop;
  }

  /** The object takes the place of its still image. */
  join(prop: Prop) {
    if (this.made !== this.locale) prop.speak?.(this.locale);
    this.prop = prop;
    this.rotor.add(prop.group);
    this.slot.classList.add("drawn");
  }

  speak(locale: Locale) {
    this.locale = locale;
    this.prop?.speak?.(locale);
  }

  /** The object takes a hit and settles: a plug or a disk going in, a tap. */
  knock(direction: Vector3, speed: number) {
    this.push.copy(direction);
    this.bump.velocity = speed;
  }

  /** With power it does its own thing. Without, it only hops. */
  tap(at?: Spot) {
    if (this.use) this.use();
    else if (this.live.target === 1 && this.prop?.tap?.(at)) {
      this.done.target = 1;
      return this.knock(down, 1.1);
    }
    this.knock(up, 2.6);
  }

  /** Follows the slot on the page. Returns true while something still moves. */
  step(view: View, rush: number, dt: number) {
    const { holder, rotor, facing, progress } = this;
    const box = (this.box = this.slot.getBoundingClientRect());
    const played = beat(view.y, this.from, this.to);
    // Cables end at an object even when it is out of sight, so its place is always up to date.
    holder.position.set(box.left + (box.width - view.width) / 2, view.canvas / 2 - over - box.top - box.height / 2, 0);
    holder.scale.setScalar(box.width / frame);
    holder.visible = box.bottom > -box.height * 0.6 && box.top < view.height + box.height * 0.6;
    if (!holder.visible) {
      progress.jump(played);
      this.done.jump(0);
      return false;
    }

    const was = progress.value;
    progress.target = played;
    let moving = false;
    for (const spring of [this.yaw, this.tilt, this.live, this.open, progress, this.done, this.hover, this.x, this.y, this.bump]) {
      if (spring.resting) continue;
      spring.step(dt);
      moving = true;
    }
    const way = Math.sign(progress.value - was);
    if (Math.abs(progress.value - was) > dt / shortest) {
      progress.value = was + (way * dt) / shortest;
      progress.velocity = way / shortest;
    }

    // It turns to face the reader as it comes in, and looks away as it leaves.
    const coming = this.from > 0 ? 1 - easeOut(beat(view.y, this.from - view.room, this.from)) : 0;
    const going = beat(view.y, this.to, this.to + view.room) ** 2;
    rotor.rotation.set(0.33 + this.tilt.value, this.yaw.value + facing * (going * 0.35 - coming * 0.55 - 0.49), 0);
    rotor.position.copy(this.push).multiplyScalar(this.bump.value);
    if (!this.prop) return moving;
    const cue = {
      p: Math.max(progress.value, this.done.value),
      done: this.done.value,
      live: this.live.value,
      open: this.open.value,
      x: this.x.value,
      y: this.y.value,
      hover: this.hover.value,
      rush,
      dt,
    };
    return this.prop.update(cue) || moving;
  }
}
