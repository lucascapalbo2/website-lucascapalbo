import { Object3D, Quaternion, Vector3 } from "three";
import type { Actor, View } from "./actor";
import { floppy } from "./floppy";
import { beat, easeInOut, mix } from "./kit";

const up = new Vector3(0, 1, 0);

/** The disk leaves the last chapter's object, crosses to the closing sheet and goes into the computer's drive. */
export function courier(from: Actor, to: Actor, drive: Object3D) {
  const { group } = floppy();
  group.visible = false;
  const [start, end] = [new Object3D(), new Object3D()];
  const [pose, inwards] = [new Vector3(), new Vector3()];
  const roll = new Quaternion();
  let landed = Infinity;

  return {
    group,
    /** When the disk went in, on the stage's clock. */
    get landed() {
      return landed;
    },
    get flying() {
      return group.visible && landed === Infinity;
    },
    /** `home` is true while the computer is on the closing sheet. */
    step(view: View, age: number, home: boolean) {
      const source = from.prop?.disk;
      const t = source ? beat(view.y, to.from - view.room * 0.92, to.from - view.room * 0.03) : 0;
      group.visible = t > 0 && to.holder.visible && home;
      if (source) source.visible = !group.visible;
      if (!source || !group.visible || t < 1) landed = Infinity;
      if (!source || !group.visible) return;
      source.updateWorldMatrix(true, false);
      source.matrixWorld.decompose(start.position, start.quaternion, start.scale);
      drive.updateWorldMatrix(true, false);
      drive.matrixWorld.decompose(end.position, end.quaternion, end.scale);
      if (t === 1 && landed === Infinity) {
        landed = age;
        to.knock(inwards.copy(up).applyQuaternion(end.quaternion), 1.1);
      }
      const flown = easeInOut(beat(t, 0, 0.74));
      drive.localToWorld(pose.set(0, mix(-0.86, 0.64, easeInOut(beat(t, 0.76, 1))), 0));
      group.position.lerpVectors(start.position, pose, flown);
      const away = Math.sin(flown * Math.PI);
      group.position.z += away * view.width * 0.15;
      group.position.x -= away * view.width * 0.06;
      group.quaternion.slerpQuaternions(start.quaternion, end.quaternion, flown);
      group.quaternion.multiply(roll.setFromAxisAngle(up, flown * 2 * Math.PI));
      group.scale.lerpVectors(start.scale, end.scale, flown);
      group.updateMatrixWorld();
    },
  };
}
