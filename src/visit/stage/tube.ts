import { BufferAttribute, BufferGeometry, DynamicDrawUsage, type Material, Mesh, Vector3 } from "three";

const tangent = new Vector3();
const last = new Vector3();
const normal = new Vector3();
const binormal = new Vector3();
const axis = new Vector3();

/** A tube whose centre line can be rewritten every frame. Frames are carried along, so it never twists. */
export class Tube {
  readonly mesh: Mesh<BufferGeometry, Material>;
  private readonly rings: number;
  private readonly sides: number;

  constructor(rings: number, sides: number, material: Material) {
    this.rings = rings;
    this.sides = sides;
    const vertices = rings * (sides + 1);
    const geometry = new BufferGeometry();
    for (const [name, size] of [["position", 3], ["normal", 3], ["along", 1]] as const) {
      const attribute = new BufferAttribute(new Float32Array(vertices * size), size);
      geometry.setAttribute(name, attribute.setUsage(DynamicDrawUsage));
    }
    const index: number[] = [];
    for (let i = 0; i < rings - 1; i++) {
      for (let j = 0; j < sides; j++) {
        const a = i * (sides + 1) + j;
        const b = a + sides + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    geometry.setIndex(index);
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
  }

  /** `line` holds one point per ring. */
  set(line: Vector3[], radius: number | ((ring: number) => number), start = 0) {
    const { position, normal: normals, along } = this.mesh.geometry.attributes as Record<string, BufferAttribute>;
    const p = position.array;
    const n = normals.array;
    const a = along.array;
    let travelled = start;
    for (let i = 0; i < this.rings; i++) {
      tangent.subVectors(line[Math.min(i + 1, this.rings - 1)], line[Math.max(i - 1, 0)]).normalize();
      if (i === 0) {
        normal.set(0, 0, 1).addScaledVector(tangent, -tangent.z);
        if (normal.lengthSq() < 1e-4) normal.set(1, 0, 0);
        normal.normalize();
      } else {
        travelled += line[i].distanceTo(line[i - 1]);
        axis.crossVectors(last, tangent);
        const sin = axis.length();
        if (sin > 1e-6) normal.applyAxisAngle(axis.divideScalar(sin), Math.asin(Math.min(1, sin)));
        normal.addScaledVector(tangent, -normal.dot(tangent)).normalize();
      }
      last.copy(tangent);
      binormal.crossVectors(tangent, normal);
      const r = typeof radius === "number" ? radius : radius(i);
      for (let j = 0; j <= this.sides; j++) {
        const angle = (j / this.sides) * Math.PI * 2;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const k = i * (this.sides + 1) + j;
        const nx = cos * normal.x + sin * binormal.x;
        const ny = cos * normal.y + sin * binormal.y;
        const nz = cos * normal.z + sin * binormal.z;
        n[k * 3] = nx;
        n[k * 3 + 1] = ny;
        n[k * 3 + 2] = nz;
        p[k * 3] = line[i].x + nx * r;
        p[k * 3 + 1] = line[i].y + ny * r;
        p[k * 3 + 2] = line[i].z + nz * r;
        a[k] = travelled;
      }
    }
    position.needsUpdate = normals.needsUpdate = along.needsUpdate = true;
  }
}
