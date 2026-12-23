import type { Group, Object3D } from "three";

export type Locale = "pt" | "en";

/** What the page tells an object on every frame. */
export type Cue = {
  /** Scroll progress through the chapter, 0 to 1, already smoothed. A tap runs it to the end. */
  p: number;
  /** 0 until a tap, 1 once it has run the story to its end. Back to 0 when the object leaves the screen. */
  done: number;
  /** 0 asleep, 1 plugged in. A spring, so it can pass 1 a little. */
  live: number;
  /** 0 whole, 1 taken apart while the detail panel is open. */
  open: number;
  /** Pointer over the object, -1 to 1, y up. `hover` fades in and out with it. */
  x: number;
  y: number;
  hover: number;
  /** Scroll speed in viewports per second, signed. */
  rush: number;
  dt: number;
};

/** A point on the object, -1 to 1, y up, like `x` and `y` of a cue. */
export type Spot = { x: number; y: number };

export type Prop = {
  group: Group;
  /** Socket the plug goes into. Its local +Y points out of the hole. */
  socket: Object3D;
  /** Where the cable to the next chapter leaves. Its local +Y points outwards. */
  outlet: Object3D;
  /** A disk it hands over to the computer on the closing sheet. */
  disk?: Group;
  /** Returns true while something still moves on its own. */
  update(cue: Cue): boolean;
  /** What it does when it is tapped, again and again. From the keyboard there is no spot. False when it has nothing to do. */
  tap?(at?: Spot): boolean;
  speak?(locale: Locale): void;
};
