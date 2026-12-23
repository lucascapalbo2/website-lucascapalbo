import { Vector3 } from "three";
import type { Actor, View } from "./actor";
import { over } from "./carrier";
import type { Computer } from "./computer";
import type { Mood } from "./face";
import { type hands, kept } from "./hands";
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
  /** What is written on the last sheet, and whether someone is writing there. */
  draft: { text: string; writing: boolean };
  /** When the visitor last did anything. */
  noticed: number;
};

/** How many ways of getting its own face wrong it has. After those it gets it right. */
const slips = 3;


/** What the computer looks at and what it makes of it. The first sheet and the last one share the same computer. */
export function mind(pc: Computer, door: Actor, last: Actor, late: boolean) {
  const [x, y] = [new Spring(0, 0.2), new Spring(0, 0.2)];
  let blinkAt = 3;
  let lid = 0;
  let nodded = false;
  let power = 0;
  let falling = false;
  let tries = 0;
  let slip = 0;
  /** When it last started up, and seconds since its picture was back. */
  let started = 0;
  let awake = 9;
  let waving = false;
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
    /** Late at night in São Paulo it takes longer to settle, because its eyes are closing. */
    patience: late ? 14 : 5,
    /** Off and on again. The picture dies like an old tube, and the face that comes back is not quite right. */
    reboot() {
      falling = true;
    },
    step({ age, dt, view, visitor, disk, plug, plugged, draft, noticed }: News) {
      const host = last.holder.visible && !door.holder.visible ? last : door;
      if (!host.holder.visible) return false;
      if (pc.group.parent !== host.rotor) host.rotor.add(pc.group);

      if (falling) {
        power = Math.max(0, power - dt / 0.12);
        if (!power) {
          falling = false;
          tries++;
          slip = tries % (slips + 1);
          started = age - 0.4;
          awake = 0;
        }
      } else if (power < 1) power = age < 0.15 ? 0 : Math.min(1, power + dt / (tries ? 0.65 : 1));
      else awake += dt;
      // It holds the wrong face just long enough to be seen, and puts it right behind a blink.
      const right = tries % (slips + 1) === 0;
      const fixing = right ? 0 : clamp(1 - Math.abs(awake - 0.75) / 0.08);
      if (awake > 0.75) slip = 0;

      let blink = age > blinkAt ? clamp(1 - Math.abs((age - blinkAt - 0.07) / 0.07)) : 0;
      // The lids come down behind a blink. A slow frame can skip the blink, but not the lids.
      if (late && !nodded && age > blinkAt + 0.07 && age - noticed > 2) {
        nodded = true;
        lid = Math.min(0.6, lid + 0.3);
      }
      if (age > blinkAt + 0.16) {
        blinkAt = age + 1.6 + Math.random() * 2.4;
        nodded = false;
      }
      // Caught dozing, it pretends to have been awake the whole time.
      if (age - noticed < 0.3) lid = 0;
      blink = Math.max(blink, fixing);
      const typing = age - visitor.typed < 0.6;
      const scrolling = age - visitor.scrolled < 0.6;
      const settling = awake < 2;
      const reading = host === last && age >= disk.landed && age < disk.landed + 1.1;
      const flying = host === last && disk.flying;
      const text = host === last ? draft.text : age - visitor.wrote < kept ? visitor.words : "";
      const writing = !!text || (host === last && draft.writing);
      let mood: Mood = "smile";
      if (visitor.held === host || flying) mood = "wow";
      else if (writing) mood = "write";
      else if (host === door && settling && !slip && (right || awake > 0.9)) mood = right ? "happy" : "wink";
      else if (host === door && age - visitor.cheered < 1.2) mood = "happy";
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
      // With its mouth missing, it looks for it.
      if (slip === slips) [x.target, y.target] = [Math.sin(awake * 11), 0.6];
      x.step(dt);
      y.step(dt);

      pc.look({
        power: host === door ? power : 1,
        mood,
        blink,
        lid,
        slip: host === door ? slip : 0,
        text,
        busy: clamp((age - disk.landed) / 0.9),
        lookX: x.value,
        lookY: y.value,
      });
      // The wave always runs to its end, even when nobody was looking, or some keys would stay down.
      const wave = age - started < 1.6;
      if (wave || waving) pc.keyboard.ripple(wave ? beat(age - started, 0.5, 1.25) * 1.3 : 1.3);
      waving = wave;
      const watching = !x.resting || !y.resting;
      const busy = falling || power < 1 || settling || (host === door && writing) || age - visitor.cheered < 1.3;
      return pc.step(dt) || watching || blink > 0 || typing || scrolling || reading || busy;
    },
  };
}
