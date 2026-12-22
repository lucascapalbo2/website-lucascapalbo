import { Vector3 } from "three";
import { clamp } from "./kit";

export type End = { position: Vector3; direction: Vector3 };

/** What a cable has to go round, in screen pixels. */
export type Ground = {
  width: number;
  height: number;
  /** Thickness, bends and slack grow with the layout. */
  unit: number;
  narrow: boolean;
  /** Where the next sheet begins, and where its object's frame does. */
  seam: number;
  frame: number;
  /** What the cable runs along: the surname on the first sheet, the contact button's rule on the last. */
  rule: { left: number; right: number; y: number };
};

/** The points a cable passes through between two sockets. `hook` is where the first one waits. */
export function route(kind: "first" | "between" | "last", from: End, to: End, ground: Ground) {
  const { width, height, unit, narrow, seam, frame, rule } = ground;
  const at = (x: number, y: number, z = 0) => new Vector3(x - width / 2, height / 2 - y, z);
  const step = (end: End, by: number) => end.position.clone().addScaledVector(end.direction, by * unit);
  const start = { x: from.position.x + width / 2, y: height / 2 - from.position.y };
  const goal = { x: to.position.x + width / 2, y: height / 2 - to.position.y };
  const out = from.direction.x < 0 ? -1 : 1;
  // On a phone the words need the whole width, so the cable keeps to the margin beside them.
  const margin = (side: number) => (side < 0 ? width * 0.024 : width * 0.976);
  const points = [from.position.clone(), step(from, 34)];
  let hook: Vector3 | undefined;

  if (kind === "first") {
    // It goes in and out behind the letters like a line through beads.
    const along = (t: number) => rule.left + (rule.right - rule.left) * t;
    const turn = narrow ? margin(-1) : rule.left - 78 * unit;
    hook = at(turn, rule.y + 104 * unit);
    points.push(
      at(Math.min(width - 14 * unit, Math.max(rule.right + 6 * unit, start.x + 74 * unit)), (start.y + rule.y) / 2, 10),
      at(along(0.93), rule.y + 4 * unit),
      at(along(0.74), rule.y + 24 * unit),
      at(along(0.5), rule.y - 10 * unit),
      at(along(0.26), rule.y + 26 * unit),
      at(along(0.06), rule.y - 22 * unit),
      at(turn, rule.y + 30 * unit),
      hook,
    );
    if (narrow) points.push(at(turn, (rule.y + frame) / 2), at(turn, frame - 40 * unit));
  } else if (narrow) {
    const side = kind === "last" || goal.x + to.direction.x * 60 > width / 2 ? 1 : -1;
    points.push(at(margin(out), start.y + 70 * unit), at(margin(out), seam - 60 * unit), at(margin(side), seam + 40 * unit));
    if (kind === "between") points.push(at(margin(side), frame - 40 * unit), at(margin(side), frame + 30 * unit));
  } else {
    const edge = clamp(start.x + out * 90 * unit, 40 * unit, width - 40 * unit);
    points.push(at(edge, (start.y + seam) / 2));
    if (kind === "between")
      points.push(
        at(start.x + (goal.x - start.x) * 0.3, seam - 44 * unit),
        at(start.x + (goal.x - start.x) * 0.72, seam + 26 * unit),
      );
  }
  if (kind === "last" && narrow) {
    // Little room is left beside the button, so the turn uses all of it.
    const turn = rule.right - goal.x;
    points.push(at(margin(1), rule.y - 150 * unit), at(goal.x + turn * 0.97, rule.y - 40 * unit), at(goal.x + turn * 0.74, rule.y - 6 * unit));
  } else if (kind === "last")
    points.push(
      at(rule.right - 4 * unit, rule.y - 150 * unit),
      at(rule.right - 70 * unit, rule.y - 14 * unit),
      at(rule.right - 200 * unit, rule.y),
    );
  points.push(step(to, narrow ? 62 : 170), step(to, 40));
  return { points, hook };
}
