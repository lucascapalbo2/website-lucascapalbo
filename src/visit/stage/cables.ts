import { Group, type Object3D, Quaternion, Vector3 } from "three";
import type { Actor, View } from "./actor";
import { over } from "./carrier";
import { beat, clamp, easeInOut, easeOut, mix, Spring } from "./kit";
import { type End, route } from "./route";
import { strand, tail } from "./thread";

function endOf(object: Object3D): End {
  const position = object.getWorldPosition(new Vector3());
  const direction = new Vector3(0, 1, 0).applyQuaternion(object.getWorldQuaternion(new Quaternion())).normalize();
  return { position, direction };
}

/** One cable between every two neighbours. It leaves when a story is over and lands as the next one begins. */
export function cables(actors: Actor[], port: Object3D, name: HTMLElement, mail: HTMLElement) {
  const last = actors[actors.length - 1];
  /** The last plug stops just short of the visitor's button until they reach for it. */
  const plugged = new Spring(0, 0.24, 0.72);
  const strands = actors.slice(1).map(() => ({ ...strand(), reach: new Spring(0, 0.28), tip: new Vector3(), met: false }));
  const group = new Group();
  group.add(...strands.map((s) => s.group));
  let seen: View | undefined;
  const [a, b] = [new Vector3(), new Vector3()];

  return {
    group,
    plugged,
    /** Where the plug of the cable that leaves the computer, or of the one that reaches the button, is. */
    tip: (host: Actor) => strands[host === last ? strands.length - 1 : 0].tip,
    /** The pointer went from one place in the window to another. A cable in its way rings like a string. */
    pluck(x0: number, y0: number, x1: number, y1: number) {
      const speed = Math.hypot(x1 - x0, y1 - y0);
      if (!seen || speed < 3) return false;
      const place = (out: Vector3, x: number, y: number) => out.set(x - seen!.width / 2, seen!.canvas / 2 - over - y, 0);
      place(a, x0, y0);
      place(b, x1, y1);
      const strength = clamp(speed * 0.1, 1.2, 4) * clamp(seen.width / 1440, 0.62, 1.15);
      return strands.some((s) => s.group.visible && s.pluck(a, b, strength));
    },
    step(view: View, age: number, dt: number) {
      seen = view;
      const { width, canvas: height, room, y } = view;
      const unit = clamp(width / 1440, 0.62, 1.15);
      const narrow = width < 821;
      const size = 19 * unit;
      plugged.step(dt);
      let moving = !plugged.resting;
      strands.forEach((s, i) => {
        moving = s.swing(dt) || moving;
        const [from, to] = [actors[i], actors[i + 1]];
        const kind = i === 0 ? "first" : to === last ? "last" : "between";
        s.group.visible = to.box.top < view.height * 1.7 && from.box.bottom > -view.height * 1.1;
        const leaves = Math.max(from.to, to.from - room * 0.95);
        const grown = easeInOut(beat(y, leaves, Math.max(leaves + 1, to.from - room * 0.05)));
        // A cable needs both of its objects. The first one can wait for the second at the door.
        const loose = from.waiting || (to.waiting && (i > 0 || grown > 0));
        s.group.visible &&= !loose;
        if (!s.group.visible) {
          s.reach.jump(grown);
          s.met = true;
          to.live.jump(grown > 0.992 ? 1 : 0);
          return;
        }
        const button = mail.getBoundingClientRect();
        const line = kind === "first" ? name.getBoundingClientRect() : mail.parentElement!.getBoundingClientRect();
        const start = endOf(i === 0 ? port : (from.prop?.outlet ?? from.holder));
        const end: End =
          kind === "last"
            ? {
                position: new Vector3(button.right - 7 * unit - width / 2, height / 2 - over - button.top - button.height / 2, 0),
                direction: new Vector3(1, 0, 0),
              }
            : endOf(to.prop?.socket ?? to.holder);
        const { points, hook } = route(kind, start, end, {
          width,
          height,
          unit,
          narrow,
          seam: to.sheet.getBoundingClientRect().top + over,
          frame: to.box.top + over,
          rule: {
            left: line.left,
            right: line.right,
            y: (kind === "first" ? line.top + line.height * 0.66 : button.top + button.height / 2) + over,
          },
        });
        points.push(end.position.clone().addScaledVector(end.direction, -1.28 * size));
        s.trace(points);
        // Until it is time to go, the first cable waits along its rule and the others hang by the plug.
        const rest = hook ? s.near(hook) : ((tail + 1.6) * size) / s.length();
        let target = mix(rest, 1, grown);
        if (hook && !grown && age < 1.9) target = rest * easeOut(beat(age, 0.7, 1.7));
        if (kind === "last") target -= ((1 - plugged.value) * 46 * unit) / s.length();
        s.reach.target = target;
        if (!s.met && (!hook || grown)) s.reach.jump(target);
        s.met = true;
        s.reach.step(dt);
        const landed = grown > 0.992 && s.reach.value > 0.985;
        if (landed && !to.live.target) to.knock(end.direction.negate(), 1.5);
        to.live.target = landed ? 1 : 0;
        moving ||= !s.reach.resting || !to.live.resting;
        s.tip.copy(s.grow(clamp(s.reach.value, 1e-4), 5.6 * unit, size));
      });
      return moving;
    },
  };
}
