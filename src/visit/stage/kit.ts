import {
  type BufferGeometry,
  CanvasTexture,
  Color,
  type Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  type MeshPhysicalMaterialParameters,
  type Object3D,
  Path,
  type Plane,
  PlaneGeometry,
  Ray,
  Shape,
  ExtrudeGeometry,
  ShadowMaterial,
  CircleGeometry,
  SRGBColorSpace,
  type Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

export const hue = {
  shell: 0xe5ddca,
  shade: 0xc2b8a2,
  ink: 0x26272e,
  coal: 0x15161b,
  tangerine: 0xf9420c,
  porcelain: 0xfdf8ec,
  steel: 0xd9dadd,
  brass: 0xe2ab4f,
};

export type Finish = "plastic" | "gloss" | "matte" | "paper" | "rubber" | "metal";

const finishes: Record<Finish, MeshPhysicalMaterialParameters> = {
  plastic: { roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 },
  gloss: { roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.14 },
  matte: { roughness: 0.82 },
  paper: { roughness: 0.96, envMapIntensity: 0.92 },
  rubber: { roughness: 0.46, clearcoat: 0.35, clearcoatRoughness: 0.38 },
  metal: { roughness: 0.2, metalness: 1 },
};

const paints = new Map<string, MeshPhysicalMaterial>();

/** Same colour and finish, same material, so static parts can be merged. */
export function paint(color: number, finish: Finish = "plastic") {
  const key = `${finish}${color}`;
  let material = paints.get(key);
  if (!material) {
    material = new MeshPhysicalMaterial({ color, ...finishes[finish] });
    paints.set(key, material);
  }
  return material;
}

export function place(
  parent: Object3D,
  geometry: BufferGeometry,
  material: Mesh["material"],
  x = 0,
  y = 0,
  z = 0,
) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function box(
  parent: Object3D,
  material: Mesh["material"],
  [w, h, d]: [number, number, number],
  [x, y, z]: [number, number, number],
  radius = 0.04,
  smooth = 3,
) {
  const r = Math.min(radius, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
  return place(parent, new RoundedBoxGeometry(w, h, d, smooth, r), material, x, y, z);
}

function trace<T extends Path>(path: T, w: number, h: number, r: number, x: number, y: number) {
  const [l, b] = [x - w / 2, y - h / 2];
  path.moveTo(l + r, b);
  path.lineTo(l + w - r, b).absarc(l + w - r, b + r, r, -Math.PI / 2, 0, false);
  path.lineTo(l + w, b + h - r).absarc(l + w - r, b + h - r, r, 0, Math.PI / 2, false);
  path.lineTo(l + r, b + h).absarc(l + r, b + h - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(l, b + r).absarc(l + r, b + r, r, Math.PI, Math.PI * 1.5, false);
  return path;
}

export type Cut = { w: number; h: number; r: number; x?: number; y?: number };

/** A rounded plate with real holes, so recesses catch light and shadow. */
export function plate(outer: Cut, holes: Cut[], depth: number, bevel: number, smooth = 4) {
  const grow = (c: Cut, by: number) =>
    [c.w + by, c.h + by, Math.max(0.01, c.r + by / 2), c.x ?? 0, c.y ?? 0] as const;
  const shape = trace(new Shape(), ...grow(outer, -2 * bevel));
  for (const hole of holes) shape.holes.push(trace(new Path(), ...grow(hole, 2 * bevel)));
  const geometry = new ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: smooth,
    curveSegments: 10,
  });
  geometry.translate(0, 0, bevel - depth);
  return toCreasedNormals(geometry, 0.7);
}

export function texture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

export function decal(
  parent: Object3D,
  map: CanvasTexture,
  [w, h]: [number, number],
  [x, y, z]: [number, number, number],
  roughness = 0.6,
) {
  const mesh = place(
    parent,
    new PlaneGeometry(w, h),
    new MeshPhysicalMaterial({
      map,
      transparent: true,
      roughness,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    x,
    y,
    z,
  );
  mesh.castShadow = false;
  return mesh;
}

/** Catches the real cast shadow plus a soft contact shade where the object meets the paper. */
export function floor(parent: Object3D, radius: number, y: number, contact: [number, number, number, number][]) {
  const catcher = new Mesh(
    new CircleGeometry(radius, 48),
    new ShadowMaterial({ color: 0x3a2716, opacity: 0.26 }),
  );
  catcher.rotation.x = -Math.PI / 2;
  catcher.position.y = y;
  catcher.receiveShadow = true;
  parent.add(catcher);
  const map = texture(128, 128, (ctx) => {
    const shade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      shade.addColorStop(t, `rgba(52,34,18,${(1 - t) ** 2 * (1 + 2 * t)})`);
    }
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 128, 128);
  });
  contact.forEach(([w, d, x, z], i) => {
    const blob = new Mesh(
      new PlaneGeometry(w, d),
      new MeshBasicMaterial({ map, transparent: true, opacity: 0.5, depthWrite: false }),
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.set(x, y + 0.004 * (i + 1), z);
    blob.renderOrder = -1;
    parent.add(blob);
  });
  return catcher;
}

/** Merges the plain static meshes of every group by material. Groups that move, named meshes, textured meshes and instances stay separate. */
export function bake(root: Group) {
  const groups: Object3D[] = [];
  root.traverse((node) => {
    if (!(node instanceof Mesh)) groups.push(node);
  });
  for (const group of groups) {
    const batches = new Map<Mesh["material"], Mesh[]>();
    for (const child of group.children) {
      if (!(child instanceof Mesh) || child instanceof InstancedMesh) continue;
      if (child.children.length || child.name || child.material.map || !child.castShadow) continue;
      const batch = batches.get(child.material);
      if (batch) batch.push(child);
      else batches.set(child.material, [child]);
    }
    for (const [material, meshes] of batches) {
      if (meshes.length < 2) continue;
      const parts = meshes.map((mesh) => {
        mesh.updateMatrix();
        const part = (mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry).clone();
        for (const name of Object.keys(part.attributes))
          if (name !== "position" && name !== "normal") part.deleteAttribute(name);
        part.applyMatrix4(mesh.matrix);
        mesh.geometry.dispose();
        return part;
      });
      const merged = new Mesh(mergeGeometries(parts), material);
      merged.castShadow = merged.receiveShadow = true;
      group.remove(...meshes);
      group.add(merged);
      parts.forEach((part) => part.dispose());
    }
  }
  return root;
}

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (from: number, to: number, t: number) => from + (to - from) * t;
/** Progress of one beat inside a longer one. */
export const beat = (p: number, from: number, to: number) => clamp((p - from) / (to - from));
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export const easeOut = (t: number) => 1 - (1 - t) ** 4;

/** Apple's two spring parameters: damping ratio and response in seconds. */
export class Spring {
  velocity = 0;
  value: number;
  target: number;
  private omega: number;
  private zeta: number;

  constructor(value = 0, response = 0.4, damping = 1) {
    this.value = this.target = value;
    this.omega = (2 * Math.PI) / response;
    this.zeta = damping;
  }

  step(dt: number) {
    const steps = Math.max(1, Math.ceil(dt / 0.004));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.velocity +=
        (this.omega ** 2 * (this.target - this.value) - 2 * this.zeta * this.omega * this.velocity) * h;
      this.value += this.velocity * h;
    }
    if (this.resting) {
      this.value = this.target;
      this.velocity = 0;
    }
    return this.value;
  }

  get resting() {
    return Math.abs(this.target - this.value) < 5e-4 && Math.abs(this.velocity) < 5e-3;
  }

  jump(value: number) {
    this.value = this.target = value;
    this.velocity = 0;
  }
}

export const tint = (hex: number, times = 1) => new Color(hex).multiplyScalar(times);

const ray = new Ray();
const inverse = new Matrix4();

/** Where the pointer's line of sight (`cue.x`, `cue.y`) crosses a plane given in the object's own space. */
export function sight(group: Object3D, x: number, y: number, plane: Plane, out: Vector3) {
  const scale = group.matrixWorld.getMaxScaleOnAxis();
  ray.origin.setFromMatrixPosition(group.matrixWorld);
  ray.origin.x += x * 3.48 * scale;
  ray.origin.y += y * 3.48 * scale;
  ray.origin.z += 20 * scale;
  ray.direction.set(0, 0, -1);
  return ray.applyMatrix4(inverse.copy(group.matrixWorld).invert()).intersectPlane(plane, out);
}
