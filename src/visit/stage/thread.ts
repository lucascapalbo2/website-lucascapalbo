import {
  BufferAttribute,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  type MeshPhysicalMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { beat, easeInOut, hue, paint, place } from "./kit";
import { Tube } from "./tube";

const rings = 132;
const samples = 180;
const up = new Vector3(0, 1, 0);
const turn = new Quaternion();
const direction = new Vector3();

/** Patch-cable jack, modelled along +Y with the tip at the origin. One unit is the sleeve's width. */
export function plug() {
  const head = new Group();
  const brass = paint(hue.brass, "metal");
  const profile = (points: [number, number][]) =>
    new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), 40);
  place(head, profile([[0, 0], [0.1, 0.03], [0.17, 0.14], [0.19, 0.25], [0.14, 0.37], [0.13, 0.42], [0.19, 0.48], [0.19, 0.62]]), brass);
  place(head, new CylinderGeometry(0.19, 0.19, 0.06, 40), paint(hue.coal, "rubber"), 0, 0.65, 0);
  place(head, new CylinderGeometry(0.19, 0.19, 0.62, 40), brass, 0, 0.99, 0);
  place(head, profile([[0.19, 1.28], [0.47, 1.3], [0.5, 1.34], [0.5, 1.42], [0.44, 1.46], [0.44, 1.5]]), paint(hue.steel, "metal"));
  place(head, profile([[0.42, 1.48], [0.5, 1.52], [0.52, 1.6], [0.52, 2.5], [0.48, 2.7], [0.36, 2.86], [0.3, 2.92]]), paint(hue.ink, "gloss"));
  for (const y of [1.74, 1.88, 2.02, 2.16]) place(head, new TorusGeometry(0.515, 0.026, 10, 40), paint(hue.ink, "gloss"), 0, y, 0).rotation.x = Math.PI / 2;
  place(head, new CylinderGeometry(0.535, 0.535, 0.09, 40), paint(hue.tangerine, "gloss"), 0, 2.36, 0);
  for (let i = 0; i < 5; i++) place(head, new CylinderGeometry(0.31 - i * 0.022, 0.31 - i * 0.022, 0.1, 24), paint(hue.tangerine, "rubber"), 0, 2.98 + i * 0.15, 0);
  place(head, new CylinderGeometry(0.2, 0.23, 0.78, 24), paint(hue.tangerine, "rubber"), 0, 3.26, 0);
  return head;
}
/** Where the cable enters the plug, in plug units. */
export const tail = 3.5;

const shade = new ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: DoubleSide,
  vertexShader: `attribute float near; varying vec2 vUv; varying float vNear; void main(){ vUv = uv; vNear = near; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `varying vec2 vUv; varying float vNear;
    void main(){
      float across = 1. - abs(vUv.x * 2. - 1.);
      gl_FragColor = vec4(.2, .13, .07, .3 * vNear * across * across * (3. - 2. * across));
    }`,
});

/** One orange cable with a plug on its end, lying on the page and dropping a soft shadow on it. */
export function strand() {
  const group = new Group();
  const cable = new Tube(rings, 12, (paint(hue.tangerine, "rubber") as MeshPhysicalMaterial));
  cable.mesh.castShadow = cable.mesh.receiveShadow = true;
  const head = plug();
  const ribbon = new Mesh(new PlaneGeometry(1, 1, 1, rings - 1), shade);
  ribbon.geometry.setAttribute("near", new BufferAttribute(new Float32Array(rings * 2).fill(1), 1));
  ribbon.frustumCulled = false;
  ribbon.renderOrder = -2;
  group.add(ribbon, cable.mesh, head);
  const line = Array.from({ length: rings }, () => new Vector3());
  const dense = Array.from({ length: samples }, () => new Vector3());
  const lengths = new Float32Array(samples);
  const tip = new Vector3();

  function at(distance: number, out: Vector3) {
    let i = 1;
    while (i < samples - 1 && lengths[i] < distance) i++;
    const from = lengths[i - 1];
    const span = lengths[i] - from || 1;
    return out.lerpVectors(dense[i - 1], dense[i], (distance - from) / span);
  }

  let total = 1;
  return {
    group,
    head,
    trace(points: Vector3[]) {
      const curve = new CatmullRomCurve3(points, false, "centripetal");
      dense.forEach((point, i) => {
        curve.getPoint(i / (samples - 1), point);
        lengths[i] = i ? lengths[i - 1] + point.distanceTo(dense[i - 1]) : 0;
      });
      total = lengths[samples - 1];
    },
    length: () => total,
    /** How far along the path, 0 to 1, it passes closest to a point. */
    near(point: Vector3) {
      let best = 0;
      for (let i = 1; i < samples; i++)
        if (dense[i].distanceToSquared(point) < dense[best].distanceToSquared(point)) best = i;
      return lengths[best] / total;
    },
    grow(grown: number, radius: number, scale: number) {
      const reach = total * grown;
      const end = Math.max(1, reach - tail * scale);
      for (let i = 0; i < rings; i++) at((i / (rings - 1)) * end, line[i]);
      cable.set(line, radius);
      at(reach, tip);
      direction.subVectors(line[rings - 1], tip).normalize();
      head.position.copy(tip);
      head.quaternion.copy(turn.setFromUnitVectors(up, direction));
      head.scale.setScalar(scale);
      // A cable that has barely left hangs in the air, off the page.
      const long = easeInOut(beat(end, radius * 12, radius * 40));
      const { position: spot, near } = ribbon.geometry.attributes;
      for (let i = 0; i < rings; i++) {
        const here = line[i];
        const a = line[Math.max(0, i - 1)];
        const b = line[Math.min(rings - 1, i + 1)];
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const length = Math.hypot(dx, dy) || 1;
        // On the inside of a bend the shadow is never wider than the bend itself, or it would fold over.
        const [inX, inY, outX, outY] = [here.x - a.x, here.y - a.y, b.x - here.x, b.y - here.y];
        const steps = Math.hypot(inX, inY) * Math.hypot(outX, outY);
        const bend = steps ? (2 * (inX * outY - inY * outX)) / (steps * length) : 0;
        // The higher the cable, the softer and fainter its shadow on the page.
        const rise = Math.max(0, here.z) * 0.012;
        const half = radius * 2.7 * (1 + rise);
        const [left, right] = [Math.min(half, bend > 0 ? 0.8 / bend : half), Math.min(half, bend < 0 ? -0.8 / bend : half)];
        const lift = 0.35 + rise * 1.6;
        const [ox, oy] = [here.x + radius * (0.9 + lift), here.y - radius * (1.1 + lift)];
        const z = -radius * 1.5;
        spot.setXYZ(i * 2, ox - (dy / length) * left, oy + (dx / length) * left, z);
        spot.setXYZ(i * 2 + 1, ox + (dy / length) * right, oy - (dx / length) * right, z);
        const along = (i / (rings - 1)) * end;
        const dark = (long * easeInOut(beat(along, 0, radius * 9)) * easeInOut(beat(end - along, 0, radius * 5))) / (1 + rise * 1.4);
        near.setX(i * 2, dark);
        near.setX(i * 2 + 1, dark);
      }
      spot.needsUpdate = near.needsUpdate = true;
      return tip;
    },
  };
}
