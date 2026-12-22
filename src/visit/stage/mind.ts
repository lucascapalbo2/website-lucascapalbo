import { Vector3 } from "three";
import type { Actor, View } from "./actor";
import { over } from "./carrier";
import type { Computer } from "./computer";
import type { Mood } from "./face";
import type { hands } from "./hands";
import { beat, clamp, Spring } from "./kit";

type News = {
  age: number;
  dt: number;
  view: View;
  visitor: ReturnType<typeof hands>;
  disk: { group: { position: Vector3 }; flying: boolean; landed: number };
  /** Where the plug of the cable on this sheet is. */
  plug: Vector3;
  plugged: boolean;
};

/** What the computer looks at and what it makes of it. The first sheet and the last one share the same computer. */
export function mind(pc: Computer, door: Actor, last: Actor) {
  const [x, y] = [new Spring(0, 0.2), new Spring(0, 0.2)];
  let blinkAt = 3;
  door.rotor.add(pc.group);

  return {
    /** True while the computer is on the closing sheet. */
    get moved() {
      return pc.group.parent === last.rotor;
    },
    /** When it blinks next. After a pause the next blink is still a moment away. */
    blinks(age: number) {
      if (age > blinkAt + 0.2) blinkAt = age + 1;
      return blinkAt;
    },
    step({ age, dt, view, visitor, disk, plug, plugged }: News) {
      const host = last.holder.visible && !door.holder.visible ? last : door;
      if (!host.holder.visible) return false;
      if (pc.group.parent !== host.rotor) host.rotor.add(pc.group);

      const blink = age > blinkAt ? clamp(1 - Math.abs((age - blinkAt - 0.07) / 0.07)) : 0;
      if (age > blinkAt + 0.16) blinkAt = age + 1.6 + Math.random() * 2.4;
      const typing = age - visitor.typed < 0.6;
      const scrolling = age - visitor.scrolled < 0.6;
      const winking = age - visitor.tapped < 1.3;
      const reading = host === last && age >= disk.landed && age < disk.landed + 1.1;
      const flying = host === last && disk.flying;
      let mood: Mood = "smile";
      if (visitor.held === host || flying) mood = "wow";
      else if (winking) mood = "wink";
      else if (reading) mood = "read";
      else if (host === last && plugged) mood = "happy";

      // It follows the disk if there is one in the air, then the keys, then a cable on the move, then the mouse.
      const { box } = host;
      const seen = flying ? disk.group.position : scrolling ? plug : undefined;
      if (typing && !flying) [x.target, y.target] = [0, 1];
      else if (seen || visitor.here) {
        const [atX, atY] = seen ? [seen.x + view.width / 2, view.canvas / 2 - over - seen.y] : [visitor.x, visitor.y];
        x.target = clamp((atX - box.left - box.width * 0.42) / (view.width * 0.5), -1, 1);
        y.target = clamp((atY - box.top - box.height * 0.4) / (view.height * 0.5), -1, 1);
      } else [x.target, y.target] = [0, 0];
      x.step(dt);
      y.step(dt);

      pc.look({
        power: host === door ? beat(age, 0.15, 1.15) : 1,
        mood,
        blink,
        busy: clamp((age - disk.landed) / 0.9),
        lookX: x.value,
        lookY: y.value,
      });
      if (age < 1.6) pc.keyboard.ripple(beat(age, 0.5, 1.25) * 1.3);
      const watching = !x.resting || !y.resting;
      return pc.step(dt) || watching || blink > 0 || typing || scrolling || winking || reading;
    },
  };
}
