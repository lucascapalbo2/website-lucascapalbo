import { BufferAttribute, type BufferGeometry, CylinderGeometry, ExtrudeGeometry, Group, MeshPhysicalMaterial, Object3D, Path, Shape, TorusGeometry } from "three";
import { bake, box, decal, hue, mix, paint, place, texture } from "./kit";
import type { Prop } from "./prop";

export type Corner = [x: number, y: number, round: number];

function trace<T extends Path>(path: T, corners: Corner[]) {
  corners.forEach(([x, y, r], i) => {
    const [ax, ay] = corners.at(i - 1)!;
    const [bx, by] = corners[(i + 1) % corners.length];
    const a = Math.min(0.5, r / Math.hypot(ax - x, ay - y));
    const b = Math.min(0.5, r / Math.hypot(bx - x, by - y));
    if (i) path.lineTo(mix(x, ax, a), mix(y, ay, a));
    else path.moveTo(mix(x, ax, a), mix(y, ay, a));
    path.quadraticCurveTo(x, y, mix(x, bx, b), mix(y, by, b));
  });
  path.closePath();
  return path;
}

/** Faces that meet at a sharper angle than this keep a hard edge between them. */
const crease = Math.cos(1);

/** Normals weighted by face area: flats stay flat and only the bevels turn the light. */
function soften(geometry: BufferGeometry) {
  const p = geometry.attributes.position.array;
  const count = p.length / 3;
  const face = new Float32Array(count);
  const size = new Float32Array(count / 3);
  for (let f = 0; f < count; f += 3) {
    const a = f * 3;
    const [ux, uy, uz] = [p[a + 3] - p[a], p[a + 4] - p[a + 1], p[a + 5] - p[a + 2]];
    const [vx, vy, vz] = [p[a + 6] - p[a], p[a + 7] - p[a + 1], p[a + 8] - p[a + 2]];
    face[f] = uy * vz - uz * vy;
    face[f + 1] = uz * vx - ux * vz;
    face[f + 2] = ux * vy - uy * vx;
    size[f / 3] = Math.hypot(face[f], face[f + 1], face[f + 2]);
  }

  // Corners that share a point form a chain: `tail` holds its newest corner, `before` leads from each to the one added earlier.
  // The point becomes one number, 17 bits for each axis, which is enough within 6.5 units of the origin.
  const chains = new Map<number, number>();
  const tail: number[] = [];
  const chain = new Int32Array(count);
  const before = new Int32Array(count);
  const step = (value: number) => Math.round(value * 1e4) + 65536;
  for (let i = 0; i < count; i++) {
    const spot = (step(p[i * 3]) * 131072 + step(p[i * 3 + 1])) * 131072 + step(p[i * 3 + 2]);
    let c = chains.get(spot);
    if (c === undefined) chains.set(spot, (c = tail.push(-1) - 1));
    chain[i] = c;
    before[i] = tail[c];
    tail[c] = i;
  }

  const normal = new Float32Array(p.length);
  for (let i = 0; i < count; i++) {
    const own = i - (i % 3);
    const flat = Math.abs(face[own + 2]) > 0.9999 * size[own / 3];
    let [x, y, z] = [0, 0, 0];
    for (let j = flat ? i : tail[chain[i]]; j >= 0; j = flat ? -1 : before[j]) {
      const f = j - (j % 3);
      const turn = face[f] * face[own] + face[f + 1] * face[own + 1] + face[f + 2] * face[own + 2];
      if (turn < crease * size[f / 3] * size[own / 3]) continue;
      x += face[f];
      y += face[f + 1];
      z += face[f + 2];
    }
    const length = Math.hypot(x, y, z) || 1;
    normal.set([x / length, y / length, z / length], i * 3);
  }
  geometry.setAttribute("normal", new BufferAttribute(normal, 3));
  return geometry;
}

/** A moulding of any outline: rounded corners, real holes, a bevel on both faces, centred on z = 0. */
export function moulding(outline: Corner[], holes: Corner[][], depth: number, bevel: number, smooth = 3, curveSegments = 5) {
  const shape = trace(new Shape(), outline);
  shape.holes = holes.map((hole) => trace(new Path(), hole));
  const geometry = new ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: smooth,
    curveSegments,
  });
  return soften(geometry.translate(0, 0, bevel - depth / 2));
}

/** Bends the reflections across a flat face, as brushing does; without it sheet metal looks like card. */
export function brush(geometry: BufferGeometry, x: number, y: number) {
  const { position, normal } = geometry.attributes;
  for (let i = 0; i < normal.count; i++) {
    const z = normal.getZ(i);
    if (Math.abs(z) > 0.999) normal.setXYZ(i, x * position.getX(i), y * position.getY(i), z);
  }
  geometry.normalizeNormals();
  return geometry;
}

export const cut = (x: number, y: number, w: number, h: number, r = 0.012): Corner[] =>
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => [x + (sx * w) / 2, y + (sy * h) / 2, r]);

export const disc = (x: number, y: number, r: number): Corner[] =>
  Array.from({ length: 8 }, (_, i) => {
    const [angle, far] = [((i + 0.5) * Math.PI) / 4, r / Math.cos(Math.PI / 8)];
    return [x + Math.cos(angle) * far, y + Math.sin(angle) * far, r];
  });

/** Brushed aluminium: softer and brighter than the kit's polished steel. */
export const satin = new MeshPhysicalMaterial({ color: 0xe2e5ea, metalness: 0.9, roughness: 0.34, envMapIntensity: 1.3 });

/** A 3.5 inch disk, 1.36 by 1.40 by 0.12. +Y is the shutter end, which goes into a drive first; +Z is the label side. */
export function floppy(): Prop {
  const group = new Group();
  const blue = paint(0x2c63c9);
  const dark = paint(hue.coal, "gloss");

  const notches = [cut(-0.587, -0.585, 0.068, 0.09), cut(0.587, -0.585, 0.068, 0.09)];
  const edge: Corner[] = [[-0.68, -0.7, 0.06], [0.68, -0.7, 0.06], [0.68, 0.57, 0.03], [0.55, 0.7, 0.03], [0.385, 0.7, 0.01], [0.385, 0.682, 0.01], [-0.575, 0.682, 0.01], [-0.575, 0.7, 0.01], [-0.68, 0.7, 0.06]];
  const half = moulding(edge, [...notches, cut(0, 0.42, 0.17, 0.34)], 0.05, 0.011);
  for (const z of [-0.026, 0.026]) place(group, half, blue, 0, 0, z);
  place(group, new CylinderGeometry(0.56, 0.56, 0.014, 48), dark, 0, 0.02, 0).rotation.x = Math.PI / 2;

  const top: Corner[] = [[0.65, 0.56, 0.03], [0.54, 0.67, 0.03], [0.385, 0.67, 0.02], [0.385, 0.195, 0.03], [-0.575, 0.195, 0.03], [-0.575, 0.67, 0.02], [-0.65, 0.67, 0.03]];
  const front: Corner[] = [[-0.65, -0.67, 0.03], [-0.525, -0.67, 0.02], [-0.525, 0.085, 0.04], [0.525, 0.085, 0.04], [0.525, -0.67, 0.02], [0.65, -0.67, 0.03], ...top];
  const back: Corner[] = [[-0.65, -0.67, 0.03], [0.65, -0.67, 0.03], ...top];
  place(group, moulding(front, notches, 0.024, 0.007, 2), blue, 0, 0, 0.048);
  place(group, moulding(back, [...notches, disc(0, -0.12, 0.235)], 0.024, 0.007, 2), blue, 0, 0, -0.048);
  place(group, new TorusGeometry(0.29, 0.006, 5, 40), blue, 0, -0.12, -0.059);
  for (const side of [-1, 1]) for (let i = 0; i < 9; i++) box(group, blue, [0.07, 0.014, 0.014], [side * 0.587, -0.46 + i * 0.042, 0.06], 0.006, 1);
  place(group, moulding([[-0.055, -0.045, 0.012], [0.055, -0.045, 0.012], [0, 0.055, 0.012]], [], 0.02, 0.006, 1), blue, 0.515, 0.47, 0.058);
  for (let i = 0; i < 4; i++) box(group, blue, [0.12, 0.014, 0.014], [0.515, 0.24 + i * 0.042, 0.06], 0.006, 1);

  place(group, brush(moulding(disc(0, 0, 0.2), [], 0.03, 0.008), 1.6, 1.6), satin, 0, -0.12, -0.047);
  place(group, new TorusGeometry(0.175, 0.01, 6, 40), satin, 0, -0.12, -0.06);
  box(group, dark, [0.085, 0.085, 0.01], [0, -0.12, -0.06], 0.004, 1);
  box(group, dark, [0.05, 0.12, 0.01], [0.115, -0.15, -0.06], 0.004, 1).rotation.z = -0.3;

  const shutter = new Group();
  group.add(shutter);
  const door = brush(moulding(cut(0, 0, 0.7, 0.47, 0.018), [cut(0.2, -0.015, 0.17, 0.34)], 0.014, 0.004, 2), 0.9, 0.9);
  for (const z of [-0.053, 0.053]) place(shutter, door, satin, 0, 0.452, z);
  box(shutter, satin, [0.7, 0.016, 0.116], [0, 0.692, 0], 0.006, 2);
  for (const y of [0.28, 0.32, 0.36]) box(shutter, satin, [0.36, 0.012, 0.01], [-0.1, y, 0.06], 0.004, 1);

  decal(
    group,
    texture(416, 288, (ctx) => {
      ctx.beginPath();
      ctx.roundRect(0, 0, 416, 288, 14);
      ctx.clip();
      ctx.fillStyle = "#fdf8ec";
      ctx.fillRect(0, 0, 416, 288);
      ctx.fillStyle = "#f9420c";
      ctx.fillRect(0, 212, 416, 76);
      ctx.fillStyle = "#9db3d8";
      for (const y of [76, 146]) ctx.fillRect(30, y, 356, 5);
    }),
    [1.03, 0.715],
    [0, -0.294, 0.052],
    0.82,
  );
  bake(group);

  const [socket, outlet] = [new Object3D(), new Object3D()];
  group.add(socket, outlet);
  let slid = -1;
  return {
    group,
    socket,
    outlet,
    /** The shutter slides aside when the disk is taken apart. */
    update({ open }) {
      if (open !== slid) shutter.position.x = -0.2 * (slid = open);
      return false;
    },
  };
}
