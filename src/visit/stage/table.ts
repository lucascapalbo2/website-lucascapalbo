import {
  BufferGeometry,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  type MeshPhysicalMaterialParameters,
  Object3D,
  OctahedronGeometry,
  Path,
  PlaneGeometry,
  Quaternion,
  Raycaster,
  RepeatWrapping,
  Shape,
  SphereGeometry,
  SplineCurve,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { bake, beat, clamp, easeInOut, floor, hue, mix, paint, place, Spring, texture } from "./kit";
import type { Cue, Prop } from "./prop";

const TAU = Math.PI * 2;
/** Undoes the stage's yaw, so everything below is laid out as the visitor sees it: +X right, +Z towards them. */
const front = -0.49;
const lean = 0.18;

const deck = 0.44;
const pitch = 0.2;
const well = 0.19;
const rim = 2.06;
const portion = 1.1;

type Point = [x: number, y: number, z: number];
type Corner = [x: number, y: number, round?: number];

/** Same dice every time, so every visitor gets the same grain, crumbs and chives. */
function dice(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Turned on the lathe. A third number rounds that corner. */
function turn(corners: Corner[], segments = 80, smooth = 3) {
  const path = new Path();
  corners.forEach(([x, y, round], i) => {
    if (!round) return void (i ? path.lineTo(x, y) : path.moveTo(x, y));
    const toward = ([tx, ty]: Corner) => {
      const share = round / Math.hypot(tx - x, ty - y);
      return [mix(x, tx, share), mix(y, ty, share)] as const;
    };
    path.lineTo(...toward(corners[i - 1])).quadraticCurveTo(x, y, ...toward(corners[i + 1]));
  });
  return new LatheGeometry(path.getPoints(smooth), segments);
}

/** A closed skin over equal rings, from the first pole to the last. */
function skin(rings: number, sides: number, at: (u: number, angle: number) => Point) {
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= rings; i++) {
    for (let j = 0; j < sides; j++) {
      position.push(...at(i / rings, (j / sides) * TAU));
      if (i === rings) continue;
      const [a, b] = [i * sides + j, i * sides + ((j + 1) % sides)];
      index.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  const geometry = new BufferGeometry().setIndex(index);
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function each(geometry: BufferGeometry, name: "color" | "uv", at: (point: Vector3, i: number) => number[]) {
  const { position } = geometry.attributes;
  const point = new Vector3();
  const values = Array.from({ length: position.count }, (_, i) => at(point.fromBufferAttribute(position, i), i));
  return geometry.setAttribute(name, new Float32BufferAttribute(values.flat(), values[0].length));
}

const hill = (value: number, centre: number, width: number) => Math.exp(-(((value - centre) / width) ** 2));

/** Outline of a slice from a sandwich loaf. */
function loaf(angle: number) {
  const [c, s] = [Math.abs(Math.cos(angle)), Math.sin(angle)];
  const slope = Math.atan2(s, c);
  const square = 0.93 / (c ** 5 + Math.abs(s) ** 5) ** 0.2;
  return square * (1 + 0.07 * hill(slope, 0.62, 0.26) - 0.035 * hill(slope, 0.12, 0.2) + 0.04 * hill(slope, 1.57, 0.6) - 0.05 * hill(slope, -0.78, 0.25));
}

const arm = TAU / 5;
/** Five fat points; averaging neighbours rounds tips and valleys alike. */
function starry(angle: number) {
  let sum = 0;
  for (let k = -5; k <= 5; k++) {
    const turned = (((angle + k * 0.034) % arm) + arm * 1.5) % arm;
    const off = Math.abs(turned - arm / 2);
    sum += (0.5 * Math.sin(arm / 2)) / (Math.sin(off) + 0.5 * Math.sin(arm / 2 - off));
  }
  return (sum / 11) * 0.42;
}

function walnut() {
  const random = dice(7);
  const eyes = [[250, 300, 34], [700, 640, 46], [120, 830, 26], [880, 180, 22]];
  const map = texture(1024, 1024, (ctx) => {
    ctx.fillStyle = "#68432b";
    ctx.fillRect(0, 0, 1024, 1024);
    const grain = (y: number) => {
      ctx.beginPath();
      for (let x = -16; x <= 1040; x += 16) {
        const a = (x / 1024) * TAU;
        let flow = y + 16 * Math.sin(a + y * 0.004) + 7 * Math.sin(a * 2 + y * 0.013);
        for (const [cx, cy, r] of eyes) flow += Math.sign(y - cy) * r * hill(x, cx, r * 4.2) * Math.exp(-Math.abs(y - cy) / (r * 2.4));
        ctx.lineTo(x, flow);
      }
      ctx.stroke();
    };
    for (let i = 0; i < 26; i++) {
      ctx.lineWidth = 30 + random() * 50;
      ctx.strokeStyle = i % 2 ? "rgba(44,23,11,.13)" : "rgba(170,116,74,.1)";
      grain(random() * 1024);
    }
    for (let i = 0; i < 330; i++) {
      ctx.lineWidth = 0.7 + random() ** 3 * 6;
      ctx.strokeStyle = random() < 0.72 ? `rgba(36,18,8,${0.06 + random() * 0.24})` : `rgba(184,130,86,${0.05 + random() * 0.14})`;
      grain(random() * 1100 - 40);
    }
    ctx.fillStyle = "rgba(28,13,6,.34)";
    for (let i = 0; i < 2600; i++) ctx.fillRect(random() * 1024, random() * 1024, 5 + random() * 16, 1.1);
  });
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.setScalar(1 / 5);
  return map;
}

const collection = ["#cf3105", "#23805f", "#2456b8", "#6a35cc"];

/** One sheet for everything printed or baked: four rim patterns above, crumb and crust below. */
function prints() {
  const random = dice(3);
  const map = texture(1024, 1024, (ctx) => {
    ctx.fillStyle = "#f1eee6";
    ctx.fillRect(0, 0, 1024, 1024);
    const dot = (x: number, y: number, rx: number, ry: number, tilt = 0) => {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, tilt, 0, 7);
      ctx.fill();
    };
    const bands: ((y: number) => void)[] = [
      (y) => {
        ctx.fillRect(0, y + 30, 1024, 14);
        ctx.fillRect(0, y + 58, 1024, 34);
      },
      (y) => {
        ctx.fillRect(0, y + 96, 1024, 10);
        for (let x = 32; x < 1024; x += 64) dot(x, y + 56, 11, 31, 0.5);
      },
      (y) => {
        for (let x = 0; x < 1024; x += 64) for (let n = 0; n < 2; n++) ctx.fillRect(x + n * 32, y + 28 + n * 32, 32, 32);
      },
      (y) => {
        ctx.fillRect(0, y + 94, 1024, 8);
        for (let x = 32; x < 1024; x += 64) dot(x, y + 54, 20, 20);
      },
    ];
    bands.forEach((draw, i) => {
      ctx.fillStyle = collection[i];
      ctx.fillRect(0, i * 128, 1024, 10);
      draw(i * 128);
    });
    for (const [x0, base] of [[0, "#d8a261"], [512, "#bb7f46"]] as const) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, 512, 512, 512);
      ctx.clip();
      ctx.fillStyle = base;
      ctx.fillRect(x0, 512, 512, 512);
      const spot = () => [x0 + random() * 512, 512 + random() * 512] as const;
      for (let i = 0; i < 70; i++) {
        ctx.fillStyle = i % 3 ? `rgba(140,70,22,${random() * 0.14})` : `rgba(240,190,120,${random() * 0.12})`;
        dot(...spot(), 20 + random() * 50, 16 + random() * 30, random() * 3);
      }
      for (let i = 0; i < 9000; i++) {
        ctx.fillStyle = i % 2 ? "rgba(110,56,16,.16)" : "rgba(255,226,170,.15)";
        dot(...spot(), 1 + random(), 1 + random());
      }
      for (let i = 0; i < 1100; i++) {
        const [x, y] = spot();
        const r = x0 ? 0.8 + random() ** 4 * 2 : 1.3 + random() ** 6 * 8;
        const [flat, tilt] = [r * (0.45 + random() * 0.4), random() * 3];
        ctx.fillStyle = `rgba(255,231,178,${x0 ? 0.25 : 0.55})`;
        dot(x + 1.4, y + 1.6, r + 0.8, flat + 0.8, tilt);
        ctx.fillStyle = `rgba(124,62,18,${0.4 + random() * 0.4})`;
        dot(x, y, r, flat, tilt);
      }
      ctx.restore();
    }
  });
  map.wrapS = RepeatWrapping;
  return map;
}

/** A plate whose rim carries band `k` of the print sheet, repeated round. */
function china(k: number, radius: number) {
  const [inner, outer] = [1.63, radius - 0.02];
  const under: Corner[] = [[0, 0.13], [1.1, 0.13], [1.12, 0, 0.012], [1.22, 0, 0.012], [1.27, 0.13], [1.6, 0.17, 0.06], [radius - 0.046, 0.309], [radius - 0.044, 0.31], [radius - 0.03, 0.315, 0.012]];
  const over: Corner[] = [[radius, 0.352, 0.022], [outer - 0.02, 0.372, 0.018], [inner, 0.236, 0.05], [1.5, well, 0.05], [0, well]];
  const geometry = turn([...under, ...over], 92, 2);
  const { position, uv } = geometry.attributes;
  const points = uv.count / 93;
  let lip = 0;
  for (let j = 0; j < points; j++) if (position.getZ(j) > position.getZ(lip)) lip = j;
  each(geometry, "uv", ({ x, z }, i) => {
    const r = Math.hypot(x, z);
    const row = i % points < lip ? (r > radius - 0.045 ? 5 : 120) : mix(120, 2, beat(r, inner, outer));
    return [uv.getX(i) * 4, 1 - (k * 128 + row) / 1024];
  });
  // Shaded underneath, and in the corner between well and rim, which is all of a plate that shows in a pile.
  return each(geometry, "color", ({ x, z }, i) => {
    const r = Math.hypot(x, z);
    return Array(3).fill(i % points < lip - 1 ? mix(0.42, 0.95, beat(r, 1, radius)) : 0.98 - (k ? 0.26 : 0.03) * hill(r, 1.64, 0.2));
  });
}

/** Walnut with a bent hoop round it, a brass bead in the joint and five star-shaped beds sunk into the top. */
function stand(parent: Object3D, wood: MeshPhysicalMaterial, brass: MeshPhysicalMaterial, seats: Vector2[]) {
  const disc = new Shape().absarc(0, 0, 2.88, 0, TAU, false);
  for (const seat of seats) {
    const turned = Math.atan2(seat.x, seat.y);
    const hole = Array.from({ length: 60 }, (_, i) => {
      const a = -(i / 60) * TAU;
      return new Vector2(seat.x + Math.sin(a + turned) * (starry(a) + 0.035), seat.y + Math.cos(a + turned) * (starry(a) + 0.035));
    });
    disc.holes.push(new Path(hole));
  }
  const slab = new ExtrudeGeometry(disc, { depth: 0.08, bevelThickness: 0.016, bevelSize: 0.016, bevelOffset: -0.016, bevelSegments: 2, curveSegments: 60 });
  slab.rotateX(-Math.PI / 2).translate(0, deck - 0.096, 0);
  place(parent, each(toCreasedNormals(slab, 0.7), "uv", ({ x, z }) => [x + z * 0.16, x * 0.16 - z]), wood).castShadow = false;

  const hoop = turn([[2.5, 0.02], [2.95, 0.02, 0.05], [3.04, 0.19, 0.14], [3.0, deck, 0.09], [2.9, deck, 0.012], [2.9, deck - 0.05]], 112, 5);
  const { position, uv } = hoop.attributes;
  const points = uv.count / 113;
  let along = 0;
  each(hoop, "uv", (_, i) => {
    const j = i % points;
    along = j ? along + Math.hypot(position.getZ(j) - position.getZ(j - 1), position.getY(j) - position.getY(j - 1)) : 1.3;
    return [uv.getX(i) * 15, along];
  });
  place(parent, hoop, wood);
  place(parent, turn([[2.907, deck - 0.03], [2.907, deck + 0.016, 0.03], [2.838, deck + 0.016, 0.03], [2.838, deck - 0.03]], 128), brass).castShadow = false;
  place(parent, turn([[2.88, deck - 0.1], [1.7, deck - 0.1]]), paint(0x2a1b13, "matte")).castShadow = false;
  place(parent, turn([[2.7, -0.06], [2.75, -0.06, 0.01], [2.75, 0.05]]), paint(hue.ink, "rubber")).castShadow = false;
}

/** Contact shade, for places a soft shadow map is too coarse for. `at` gives the outline that is fully dark. */
function shade(parent: Object3D, y: number, fade: number, strength: number, at: (angle: number) => number) {
  const geometry = skin(5, 64, (u, angle) => {
    const r = u < 0.1 ? 0 : at(angle) + fade * (u - 0.2) * 1.25;
    return [Math.cos(angle) * r, y, Math.sin(angle) * r];
  });
  const alpha = Array.from({ length: geometry.attributes.position.count }, (_, i) => [0.05, 0.02, 0.006, strength * (1 - beat(Math.floor(i / 64), 1, 5)) ** 2]);
  geometry.setAttribute("color", new Float32BufferAttribute(alpha.flat(), 4));
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  parent.add(mesh);
  return mesh;
}

type Station = [z: number, y: number, w: number, t: number, x?: number];

const oval = (a: number) => [Math.cos(a), Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.8];
/** Section of a table knife: thick spine, flat sides, one long bevel down to the edge. */
const ground = (a: number) => [[1, 0.5], [0.86, 1], [-0.36, 1], [-1, 0], [-0.36, -1], [0.86, -1], [1, -0.5]][Math.round((a / TAU) * 7)];

/** Forged from a bar: rings along Z, each with its height, half width, half thickness and shift to the side. */
function forge(stations: Station[], sides = 16, section = oval) {
  const last = stations.length - 1;
  return skin(last * 3, sides, (u, angle) => {
    const i = Math.min(Math.floor(u * last), last - 1);
    const t = u * last - i;
    const spline = (k: number) => {
      const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((n) => stations[clamp(n, 0, last)][k] ?? 0);
      return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
    };
    const [across, up] = section(angle);
    return [spline(4) + spline(2) * across, spline(1) + spline(3) * up, spline(0)];
  });
}

function cutlery(parent: Object3D, steel: MeshPhysicalMaterial) {
  const lay = (x: number, yaw: number, parts: BufferGeometry[]) => {
    for (const part of parts) place(parent, part.scale(1, 1, 0.94).rotateY(yaw).translate(x, deck, -0.02), steel);
  };
  lay(-2.46, 0.04, [
    forge([[-0.9, 0.05, 0.17, 0.012], [-0.84, 0.05, 0.195, 0.022], [-0.64, 0.055, 0.19, 0.028], [-0.44, 0.09, 0.105, 0.036], [-0.24, 0.125, 0.052, 0.04], [0.1, 0.125, 0.048, 0.04], [0.6, 0.08, 0.076, 0.042], [1.1, 0.05, 0.11, 0.04], [1.3, 0.045, 0.1, 0.036], [1.38, 0.045, 0.05, 0.02], [1.39, 0.045, 0.001, 0.001]]),
    ...[-1.5, -0.5, 0.5, 1.5].map((n) => forge([[-1.42, 0.14, 0.001, 0.001, n * 0.099], [-1.4, 0.135, 0.015, 0.012, n * 0.099], [-1.2, 0.085, 0.026, 0.018, n * 0.103], [-1, 0.055, 0.033, 0.022, n * 0.104], [-0.8, 0.05, 0.037, 0.022, n * 0.104]], 8)),
  ]);
  lay(2.46, -0.04, [
    toCreasedNormals(forge([[-1.42, 0.05, 0.004, 0.002, 0.11], [-1.39, 0.05, 0.034, 0.014, 0.08], [-1.28, 0.05, 0.074, 0.02, 0.04], [-1.1, 0.05, 0.1, 0.022, 0.014], [-0.8, 0.05, 0.113, 0.023, 0.001], [-0.3, 0.05, 0.114, 0.024, 0], [-0.02, 0.05, 0.11, 0.025, 0.004], [0.03, 0.05, 0.08, 0.025, 0.02], [0.05, 0.05, 0.03, 0.02, 0.02]], 7, ground), 0.2),
    forge([[-0.02, 0.055, 0.03, 0.03, 0.02], [0.04, 0.056, 0.056, 0.048, 0.015], [0.1, 0.058, 0.066, 0.054, 0.01], [0.18, 0.058, 0.05, 0.046, 0.01], [0.4, 0.06, 0.06, 0.05, 0.01], [0.85, 0.06, 0.09, 0.056, 0.01], [1.24, 0.058, 0.104, 0.054, 0.01], [1.36, 0.056, 0.07, 0.042, 0.01], [1.39, 0.056, 0.001, 0.001, 0.01]]),
  ]);
}

/**
 * Mirror polish. The studio environment has no table in it, so its surroundings are worked out here, in the frame
 * `home` turns world space into: plate, walnut and paper below; behind, a lit backdrop with dark flags on both sides
 * and one tall window that slides over knife and fork as the table turns. Only the softboxes are taken from the
 * environment. Where a curve is too tight for a pixel it fades to the average, and towards its outline it darkens, as
 * if cards stood round it: metal that mirrors pale paper right up to its edge is taken for glass.
 * `fill` softens all of it, for brass.
 */
function mirror(home: { value: Matrix4 }, tabletop: { value: number }, fill: number, look: MeshPhysicalMaterialParameters) {
  const material = new MeshPhysicalMaterial({ metalness: 1, ...look });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { home, tabletop, fill: { value: fill } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform mat4 home;\nvarying vec3 spot;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nspot = (home * modelMatrix * vec4(transformed, 1.)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform mat4 home;
        uniform float tabletop;
        uniform float fill;
        varying vec3 spot;
        float past(float edge, float r) {
          float soft = max(.015, fwidth(r));
          return smoothstep(edge - soft, edge + soft, r);
        }
        float band(float r, float from, float to) {
          return past(from, r) * (1. - past(to, r));
        }
        vec3 surroundings(vec3 ray, vec3 studio) {
          vec3 paper = vec3(.85, .77, .69);
          float tight = smoothstep(.1, .5, length(fwidth(ray)));
          vec2 at = spot.xy + ray.xy * (spot.z + 7.) / max(-ray.z, .001);
          float flag = smoothstep(1.2, 3.6, abs(at.x)) * max(smoothstep(.6, .8, -ray.z), smoothstep(.15, .55, abs(ray.x)));
          vec3 wall = mix(vec3(.4, .385, .37), paper, exp(-max(at.y - 2.4, 0.) * .34)) * mix(1., .4, flag);
          float window = at.y + length(vec2(at.x, 1.));
          wall += (band(window, 6.95, 7.4) + .6 * band(window, 7.53, 7.62)) * .8;
          vec3 sky = mix(vec3(.27, .26, .25), vec3(.84, .82, .79), smoothstep(.05, .9, ray.y));
          sky = mix(sky, wall, smoothstep(0., .6, -ray.z)) * mix(1., .24, smoothstep(.35, .85, abs(ray.x)));
          float down = max(-ray.y, .001);
          float lift = max(spot.y - tabletop, .02);
          float far = length(spot.xz + ray.xz * (spot.y - ${deck}) / down);
          float near = length(spot.xz + ray.xz * lift / down);
          vec3 below = mix(vec3(.15, .066, .03), paper, past(3., far));
          float print = max(band(near, 1.74, 1.86), band(near, 1.92, 1.97)) * smoothstep(-1.6, -.9, -lift);
          vec3 plate = mix(vec3(.88, .82, .72), vec3(.7, .05, .006), print) * (1. - .7 * exp(-lift * 4.) * smoothstep(-1.74, -1.5, -near));
          below = mix(plate, below, max(past(2.06, near), step(spot.y, tabletop - .1)));
          below = mix(below, sky, smoothstep(5., 14., far));
          vec3 seen = mix(sky, below, smoothstep(-.004, .012, -ray.y));
          return mix(mix(seen, vec3(.46, .42, .39), tight), vec3(.85, .8, .74), fill) + max(studio - .85, 0.) * smoothstep(-.02, .02, ray.y) * (1. - .8 * tight);
        }`,
      )
      .replace(
        "#include <lights_fragment_maps>",
        `#include <lights_fragment_maps>
        vec3 bounce = transformDirectionByInverseViewMatrix(reflect(-geometryViewDir, geometryNormal), viewMatrix);
        float outline = pow2(1. - saturate(dot(geometryNormal, geometryViewDir)));
        radiance = surroundings(normalize((home * vec4(bounce, 0.)).xyz), radiance) * (1. - .72 * outline * (1. - fill));`,
      );
  };
  return material;
}

/**
 * Wet gloss. The coat sees the softboxes only, brighter, instead of a grey veil of studio wall, and the window food
 * is always photographed against: behind the table, a little to the left, as bright as `daylight`. At a grazing angle,
 * where the coat hides what is under it, it sees something warm instead of nothing.
 */
function wet(daylight: number, look: MeshPhysicalMaterialParameters) {
  const material = new MeshPhysicalMaterial({ vertexColors: true, clearcoat: 1, ...look });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.daylight = { value: daylight };
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float daylight;")
      .replace(
        "#include <lights_fragment_maps>",
        `#include <lights_fragment_maps>
        vec3 glance = reflect(-geometryViewDir, geometryClearcoatNormal);
        float window = smoothstep(-.16, .1, .7 * (glance.y - .86) - glance.x) * smoothstep(-.62, -.34, glance.x) * smoothstep(.62, .8, glance.y) * smoothstep(-.1, .3, -glance.z);
        float graze = 1. - smoothstep(0., .28, dot(geometryClearcoatNormal, geometryViewDir));
        clearcoatRadiance = max(clearcoatRadiance - .8, 0.) * 3. + window * daylight + graze * vec3(.74, .58, .44);`,
      );
  };
  return material;
}

/** Steel flange, rubber lining and a real hole. The flange starts at `foot`, inside its part; the hole ends at `end`. */
function port(parent: Object3D, radius: number, foot: number, end: number) {
  place(parent, turn([[radius, foot], [radius - 0.01, 0.02, 0.015], [0.13, 0.025, 0.01], [0.13, -0.03]], 40), paint(hue.steel, "metal")).castShadow = false;
  place(parent, turn([[0.14, -0.01], [0.13, 0.045, 0.02], [0.082, 0.045, 0.02], [0.075, end], [0, end]], 32), paint(hue.coal, "rubber")).castShadow = false;
}

function dome(parent: Object3D, polished: MeshPhysicalMaterial) {
  const cloche = new Group();
  parent.add(cloche);
  const [radius, height] = [1.5, 1.14];
  const half = (gap: number, steps: number) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const a = (i / steps) * (Math.PI / 2);
      return new Vector2((radius - gap) * Math.cos(a) ** 0.8, 0.06 + (height - gap) * Math.sin(a) ** 0.92);
    });
  place(cloche, new LatheGeometry(half(0, 26), 96), polished);
  const inside = each(new LatheGeometry(half(0.035, 18).reverse(), 72), "color", ({ y }) => Array(3).fill(mix(0.8, 0.42, beat(y, 0, height) ** 0.8)));
  inside.computeTangents();
  place(cloche, inside, new MeshPhysicalMaterial({ color: 0xd9dadd, metalness: 1, roughness: 0.4, anisotropy: 0.85, vertexColors: true })).castShadow = false;
  place(cloche, new TorusGeometry(radius - 0.005, 0.045, 10, 96), polished, 0, 0.05, 0).rotation.x = Math.PI / 2;
  place(cloche, new TorusGeometry(1.482, 0.028, 8, 96), polished, 0, 0.25, 0).rotation.x = Math.PI / 2;
  const top = height + 0.06;
  place(cloche, turn([[0.42, top - 0.07], [0.38, top + 0.025, 0.02], [0.15, top + 0.055, 0.04], [0.12, top + 0.16]], 48), polished);
  place(cloche, turn([[0.1, top + 0.12], [0.22, top + 0.13, 0.05], [0.27, top + 0.27, 0.07], [0.235, top + 0.4, 0.04], [0.1, top + 0.4]], 48), paint(0x4d2f1d, "gloss"));
  const socket = new Object3D();
  socket.position.y = top + 0.41;
  cloche.add(socket);
  port(socket, 0.215, -0.04, -0.3);
  return { cloche, socket };
}

const flat = (r: number, angle: number, y: number): Point => [Math.cos(angle) * r, y, Math.sin(angle) * r];
const slice = 0.42;

function toast(parent: Object3D, map: MeshPhysicalMaterial["map"]) {
  const edge = (angle: number) => loaf(-angle);
  const crumb = skin(8, 104, (u, angle) => flat((edge(angle) - 0.075) * u, angle, slice - 0.03 * u ** 6 + 0.006 * Math.sin(u * 13 + angle * 3) * u));
  each(crumb, "uv", ({ x, z }) => [0.25 + x * 0.21, 0.25 - z * 0.21]);
  each(crumb, "color", ({ x, z }) => {
    const pale = beat(edge(Math.atan2(z, x)) - Math.hypot(x, z), 0.1, 0.4);
    return [mix(0.7, 1, pale), mix(0.6, 1, pale), mix(0.46, 1, pale)];
  });

  const profile: [inset: number, y: number][] = [[0.1, 0.386], [0.075, 0.402], [0.045, 0.406], [0.02, 0.39], [0.004, 0.35], [0, 0.28], [0.014, 0.2], [0.002, 0.11], [0.006, 0.05], [0.03, 0.01], [0.08, 0]];
  const crust = skin(profile.length - 1, 104, (u, angle) => {
    const [inset, y] = profile[Math.round(u * (profile.length - 1))];
    return flat(edge(angle) - inset + 0.006 * Math.sin(angle * 9 + y * 14) + 0.005 * Math.sin(angle * 23 - y * 9), angle, y);
  });
  let length = 0;
  const along = profile.map(([inset, y], i) => (length += i ? Math.hypot(inset - profile[i - 1][0], y - profile[i - 1][1]) : 0));
  each(crust, "uv", ({ x, z }, i) => {
    // The print runs to and fro and turns back at the corners, where nobody sees it mirrored.
    const round = ((Math.atan2(z, x) / TAU + 0.5) * 4 + 0.5) % 2;
    return [0.52 + 0.46 * Math.abs(1 - round), 0.05 + along[Math.floor(i / 104)] * 0.3];
  });
  each(crust, "color", ({ x, y, z }) => {
    const pale = hill(y, 0.17, 0.13) * (0.86 + 0.14 * Math.sin(Math.atan2(z, x) * 3 + 1));
    return [mix(0.66, 1.2, pale), mix(0.52, 1.16, pale), mix(0.4, 1.1, pale)];
  });
  place(parent, mergeGeometries([crumb, crust]), new MeshPhysicalMaterial({ map, bumpMap: map, bumpScale: 3, vertexColors: true, roughness: 0.8 })).name = "bread";
}

function fried(parent: Object3D) {
  const [egg, yolk] = [new Group(), new Group()];
  egg.position.set(-0.02, 0, 0.04);
  yolk.position.set(0.08, slice + 0.08, 0);
  parent.add(egg);
  egg.add(yolk);

  const lobe = (a: number) => 0.82 + 0.055 * Math.sin(a * 2 + 0.6) + 0.06 * Math.sin(a * 3 + 2.4) + 0.03 * Math.sin(a * 5 + 1) + 0.012 * Math.sin(a * 11);
  const film: [reach: number, thickness: number][] = [[0, 0.1], [0.3, 0.1], [0.42, 0.108], [0.5, 0.098], [0.56, 0.078], [0.62, 0.062], [0.68, 0.053], [0.74, 0.05], [0.8, 0.05], [0.86, 0.054], [0.91, 0.057], [0.955, 0.052], [0.985, 0.034], [1, 0], [0.985, -0.06], [0.9, -0.08]];
  const blisters: [x: number, z: number, r: number][] = [[-0.52, 0.3, 0.1], [-0.6, -0.12, 0.08], [0.3, 0.58, 0.09], [0.66, 0.2, 0.08], [-0.2, 0.62, 0.07], [0.1, -0.6, 0.09]];
  const white = skin(film.length - 1, 112, (u, angle) => {
    const [share, thickness] = film[Math.round(u * (film.length - 1))];
    const r = lobe(angle) * share;
    const [x, , z] = flat(r, angle, 0);
    const fold = beat(share, 0.5, 0.9) * (0.02 * Math.sin(angle * 7 + 1) + 0.012 * Math.sin(angle * 12 + 2));
    const swell = blisters.reduce((sum, [bx, bz, size]) => sum + size * 0.36 * hill(Math.hypot(x - bx, z - bz), 0, size), 0);
    const over = Math.max(0, r - loaf(-angle) + 0.1);
    return flat(r, angle, slice + thickness + fold + swell * beat(share, 1, 0.96) - over * over * 5);
  });
  const mixed = new Color();
  const [pale, crisp, glow, sun, amber] = [0xecece8, 0xd9b27a, 0xffc04d, 0xe39412, 0xcf5f02].map((hex) => new Color(hex));
  each(white, "color", ({ x, z }) =>
    mixed
      .lerpColors(pale, crisp, 0.8 * beat(Math.hypot(x, z) / lobe(Math.atan2(z, x)), 0.88, 1) ** 2)
      .lerp(glow, 0.55 * beat(Math.hypot(x - 0.08, z), 0.52, 0.4))
      .toArray(),
  );
  place(egg, white, wet(5, { roughness: 0.4, clearcoatRoughness: 0.08, emissive: 0xfff4e6, emissiveIntensity: 0.05 })).name = "white";

  const drop = skin(14, 48, (u, angle) => flat(0.42 * Math.sin(u * 1.88) ** 0.86, angle, 0.29 * Math.cos(u * 1.88)));
  each(drop, "color", ({ y }) => mixed.lerpColors(amber, sun, beat(y, 0, 0.27)).toArray());
  place(yolk, drop, wet(4, { roughness: 0.5, clearcoatRoughness: 0.03, emissive: 0xff7a00, emissiveIntensity: 0.08 })).name = "yolk";
  return { egg, yolk };
}

const up = new Vector3(0, 1, 0);

/** Where something let go above `x`, `z` of the dish lands, and which way the surface faces there. */
function land(dish: Object3D, x: number, z: number) {
  dish.updateWorldMatrix(true, true);
  const [{ point, face }] = new Raycaster(dish.localToWorld(new Vector3(x, 3, z)), new Vector3(0, -1, 0)).intersectObject(dish);
  return { point, normal: face!.normal };
}

/** Pepper and chives fall from above, and each stays lying on what it hits. */
function season(dish: Object3D, egg: Object3D, yolk: Object3D) {
  const random = dice(12);
  const side = new Vector3(1, 0, 0);
  const [matrix, turned, spin, size, color] = [new Matrix4(), new Quaternion(), new Quaternion(), new Vector3(), new Color()];
  const fleck = new IcosahedronGeometry(0.013);
  const ring = new LatheGeometry([[0.02, -0.5], [0.028, -0.5], [0.028, 0.5], [0.02, 0.5], [0.02, -0.5]].map(([x, y]) => new Vector2(x, y)), 10);
  const [pepper, chive] = [new MeshPhysicalMaterial({ roughness: 0.8 }), new MeshPhysicalMaterial({ roughness: 0.46 })];
  const layers = ([
    [egg, 0.43, 0.84, 54, false],
    [egg, 0.45, 0.76, 20, true],
    [yolk, 0, 0.34, 12, false],
    [yolk, 0.1, 0.3, 4, true],
  ] as const).map(([onto, near, far, count, green]) => {
    const mesh = new InstancedMesh(green ? ring : fleck, green ? chive : pepper, count);
    for (let i = 0; i < count; i++) {
      const [a, r] = [random() * TAU, Math.sqrt(mix(near ** 2, far ** 2, random()))];
      const { point, normal } = land(dish, 0.06 + Math.cos(a) * r, 0.04 + Math.sin(a) * r);
      const lying = green && i % 3 > 0;
      turned.setFromUnitVectors(up, normal).multiply(spin.setFromAxisAngle(up, random() * TAU));
      if (lying) turned.multiply(spin.setFromAxisAngle(side, Math.PI / 2));
      if (green) size.set(1, lying ? 0.035 + random() * 0.06 : 0.026, 1);
      else size.set(1, 0.6, 1.3).multiplyScalar(0.4 + random() * 0.8);
      onto.worldToLocal(point).addScaledVector(normal, green ? (lying ? 0.024 : 0.012) : 0.002);
      mesh.setMatrixAt(i, matrix.compose(point, turned, size));
      mesh.setColorAt(i, color.setHex(green ? [0x35632a, 0x4d7f2f, 0x5f8c3a][i % 3] : 0x33261d));
    }
    mesh.castShadow = green;
    mesh.receiveShadow = true;
    return [onto, mesh] as const;
  });
  // Only now, or the chives would land on the pepper.
  for (const [onto, mesh] of layers) onto.add(mesh);
}

/** What falls off when food is set down, from where its outline ends. */
function crumbs(parent: Object3D, y: number, mesh: InstancedMesh, seed: number, edge: (angle: number) => number, tumble = 1) {
  const random = dice(seed);
  const [matrix, at, spin, size] = [new Matrix4(), new Vector3(), new Quaternion(), new Vector3()];
  for (let i = 0; i < mesh.count; i++) {
    const a = random() * TAU;
    const r = edge(a) + 0.05 + random() ** 2 * 0.3;
    at.set(Math.cos(a) * r, y, Math.sin(a) * r);
    spin.set(random() * tumble, random(), random() * tumble, 1).normalize();
    mesh.setMatrixAt(i, matrix.compose(at, spin, size.set(1, 0.7, 1.4).multiplyScalar(0.5 + random())));
  }
  mesh.receiveShadow = true;
  parent.add(mesh);
}

/** What one lift of the lid shows. */
type Course = {
  food: Group;
  /** What comes off its bed when the table is taken apart, and how far. */
  loose: Group;
  rise: number;
  /** Its shade on the plate: how dark, and the outline that is fully dark. */
  dark: number;
  edge: (angle: number) => number;
  /** Where the pin goes in. Nobody pins a bill. */
  spot?: [x: number, z: number];
  /** Shade it throws on its own paper. */
  bed?: ReturnType<typeof shade>;
};

/** Outline of a rectangle that is turned a little. */
const oblong = (w: number, d: number, turned: number) => (angle: number) =>
  1 / Math.max(Math.abs(Math.cos(angle + turned)) / w, Math.abs(Math.sin(angle + turned)) / d);

/** The spot above `x`, `z` of the food where the pin goes in, dark on whatever it goes into. */
function prick(food: Object3D, into: Object3D, x: number, z: number) {
  const { point, normal } = land(food, x, z);
  const dark = shade(into, 0.004, 0.08, 0.7, () => 0.012);
  dark.quaternion.setFromUnitVectors(up, normal);
  dark.position.copy(into.worldToLocal(point.clone()));
  return { at: food.worldToLocal(point), dark };
}

const [golden, scorched] = [0xf2a045, 0x9a430d].map((hex) => new Color(hex));

/** Two sheets off the same block, side by side: a napkin that chicken has been sitting on, and the bill. */
function stationery() {
  const random = dice(9);
  return texture(1024, 512, (ctx) => {
    ctx.fillStyle = "#fdfbf5";
    ctx.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = i % 2 ? "rgba(120,96,60,.05)" : "rgba(255,255,255,.5)";
      ctx.fillRect(random() * 1024, random() * 512, 1 + random() * 9, 1);
    }
    // Fat makes paper see-through, with a hard edge where it stopped.
    const stain = (x: number, y: number, r: number) => {
      ctx.beginPath();
      for (let a = 0; a < TAU; a += 0.1) {
        const reach = r * (1 + 0.07 * Math.sin(a * 3 + r) + 0.05 * Math.sin(a * 5 + 2) + 0.03 * Math.sin(a * 11));
        ctx.lineTo(x + Math.cos(a) * reach, y + Math.sin(a) * reach);
      }
      ctx.closePath();
      ctx.fillStyle = "rgba(206,160,92,.3)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(170,116,52,.22)";
      ctx.stroke();
    };
    ctx.strokeStyle = "#2456b8";
    for (const [inset, width] of [[26, 7], [40, 2.5]]) {
      ctx.lineWidth = width;
      ctx.strokeRect(inset, inset, 512 - inset * 2, 512 - inset * 2);
    }
    stain(262, 266, 168);
    stain(262, 266, 146);
    for (let i = 0; i < 9; i++) stain(70 + random() * 372, 70 + random() * 372, 3 + random() * 9);

    ctx.save();
    ctx.beginPath();
    ctx.rect(512, 0, 512, 512);
    ctx.clip();
    // Everything else on it is there to be skimmed: only one line is meant to be read.
    ctx.fillStyle = "rgba(38,39,46,.34)";
    for (const [y, long] of [[196, 176], [228, 128]]) {
      ctx.fillRect(560, y, long, 11);
      ctx.fillRect(918, y, 58, 11);
    }
    ctx.fillStyle = "#26272e";
    ctx.textAlign = "center";
    ctx.font = '640 126px "Fraunces Variable"';
    ctx.fillText("couvert", 768, 362);
    for (let x = 560; x < 976; x += 13) ctx.fillRect(x, 402, 6, 4);
    ctx.fillRect(560, 438, 96, 15);
    ctx.fillRect(884, 438, 92, 15);
    ctx.restore();
  });
}

/** A paper napkin with its corners up, in the left half of the print. */
function napkin(parent: Object3D, paper: MeshPhysicalMaterial) {
  const sheet = new PlaneGeometry(1.86, 1.86, 30, 30).rotateX(-Math.PI / 2);
  const { position, uv } = sheet.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, z] = [position.getX(i), position.getZ(i)];
    const corner = Math.max(0, (Math.abs(x) + Math.abs(z)) / 0.93 - 1.1);
    const wave = 0.014 * Math.sin(x * 4 + z * 2 + 1) * beat(Math.hypot(x, z), 0.4, 0.9);
    position.setY(i, 0.018 + Math.max(0, wave) + corner ** 2 * (0.2 + 0.08 * Math.sin(Math.atan2(z, x) + 2)));
    uv.setX(i, uv.getX(i) / 2);
  }
  sheet.computeVertexNormals();
  return place(parent, sheet, paper);
}

/** Dough round shredded chicken, pinched to a point between two fingers and rolled in breadcrumbs. */
function coxinha(map: MeshPhysicalMaterial["map"], paper: MeshPhysicalMaterial): Course {
  const [food, body] = [new Group(), new Group()];
  napkin(food, paper).rotation.y = 0.62;
  const bed = shade(food, 0.032, 0.2, 0.6, () => 0.38);
  body.position.y = 0.02;
  food.add(body);
  const height = 1.3;
  const [rings, sides] = [84, 150];
  const outline = new SplineCurve(
    [[0, 1.3], [0.05, 1.285], [0.09, 1.22], [0.145, 1.1], [0.23, 0.95], [0.33, 0.79], [0.43, 0.62], [0.515, 0.44], [0.545, 0.27], [0.5, 0.11], [0.36, 0.015], [0, 0]].map(([r, y]) => new Vector2(r, y)),
  ).getSpacedPoints(rings);
  const shape = skin(rings, sides, (u, angle) => {
    const { x: r, y } = outline[Math.round(u * rings)];
    const pinch = (y / height) ** 4;
    const uneven = 1 + 0.03 * Math.sin(angle * 2 + 1 + y * 3) + 0.02 * Math.sin(angle * 3 - y * 6) + 0.014 * Math.sin(angle * 7 + y * 13) + 0.012 * Math.sin(angle * 12 - y * 21) * Math.sin(angle * 5 + y * 17);
    return [Math.cos(angle) * r * uneven * (1 - 0.3 * pinch) + 0.13 * pinch, y + 0.012 * Math.sin(angle * 2) * pinch, Math.sin(angle) * r * uneven * (1 + 0.5 * pinch)];
  });
  const mixed = new Color();
  /** Darker in patches, at the tip and where it lay in the pan. */
  const fry = ({ x, y, z }: Vector3) =>
    clamp(0.4 + 0.16 * Math.sin(x * 5 + y * 4 + 1) * Math.sin(z * 4 - y * 3) + 0.3 * hill(y, height, 0.22) + 0.34 * hill(y, 0.02, 0.16));
  const { position, normal: facing } = shape.attributes;
  /** Crumbs are lit one by one, so the shade that gives the whole its roundness is painted on. */
  const round = (i: number) => mix(0.5, 1.08, beat(facing.getY(i), -0.75, 0.55));
  each(shape, "color", (point, i) => mixed.lerpColors(golden, scorched, fry(point)).multiplyScalar(0.62 * round(i)).toArray());
  each(shape, "uv", ({ x, y, z }) => [0.52 + 0.46 * Math.abs(1 - ((Math.atan2(z, x) / TAU + 0.5) * 2 + 0.5) % 2), 0.05 + y * 0.32]);
  place(body, shape, new MeshPhysicalMaterial({ bumpMap: map, bumpScale: 5, vertexColors: true, roughness: 0.75 })).name = "dough";

  const random = dice(33);
  const grain = new OctahedronGeometry(1);
  // Round to the light, whatever its outline: at this size corners only glitter.
  grain.setAttribute("normal", grain.attributes.position.clone());
  const crumb = new InstancedMesh(grain, new MeshPhysicalMaterial({ roughness: 0.6 }), 7000);
  const [matrix, point, normal, spin, size] = [new Matrix4(), new Vector3(), new Vector3(), new Quaternion(), new Vector3()];
  for (let i = 0; i < crumb.count; i++) {
    let j: number;
    // Rings hold as many points at the tip as at the waist, so a thin ring is picked less often.
    do point.fromBufferAttribute(position, (j = Math.floor(random() * position.count)));
    while (random() * 0.56 > Math.hypot(point.x, point.z));
    normal.fromBufferAttribute(facing, j);
    const big = 0.009 + random() ** 6 * 0.015;
    point.addScaledVector(normal, big * 0.2).add(size.set(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(0.02));
    spin.set(random() - 0.5, random() - 0.5, random() - 0.5, random() - 0.5).normalize();
    crumb.setColorAt(i, mixed.lerpColors(golden, scorched, clamp(fry(point) + (random() - 0.6) * 0.5)).multiplyScalar(round(j)));
    crumb.setMatrixAt(i, matrix.compose(point, spin, size.set(big, big * (0.6 + random() * 0.6), big * (0.9 + random() * 0.9))));
  }
  crumb.receiveShadow = true;
  body.add(crumb);
  crumbs(food, 0.034, new InstancedMesh(new IcosahedronGeometry(0.014), paint(0xc98032, "matte"), 26), 5, () => 0.46);
  return { food, loose: body, rise: 0.26, dark: 0.3, edge: oblong(0.8, 0.8, -0.28), spot: [0.44, -0.1], bed };
}

/** Condensed milk and cocoa, rolled in chocolate sprinkles, in the pleated cup it is always served in. */
function brigadeiro(): Course {
  const [food, ball] = [new Group(), new Group()];
  const radius = 0.52;
  ball.position.y = 0.58;
  food.add(ball);
  place(ball, new SphereGeometry(radius, 40, 28), new MeshPhysicalMaterial({ color: 0x1f0c06, roughness: 0.6 }));

  const random = dice(14);
  const strand = wet(2.4, { vertexColors: false, roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const sprinkles = new InstancedMesh(new CapsuleGeometry(0.024, 0.085, 3, 8), strand, 780);
  const [matrix, turned, spin, side, size, normal, color] = [new Matrix4(), new Quaternion(), new Quaternion(), new Vector3(1, 0, 0), new Vector3(), new Vector3(), new Color()];
  for (let i = 0; i < sprinkles.count; i++) {
    // Evenly spread first, shaken after.
    const y = 1 - ((i + random()) / sprinkles.count) * 1.96;
    const a = i * 2.39996 + random() * 0.3;
    normal.set(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y));
    turned.setFromUnitVectors(up, normal).multiply(spin.setFromAxisAngle(up, random() * TAU)).multiply(spin.setFromAxisAngle(side, Math.PI / 2 + (random() - 0.5) * 0.5));
    sprinkles.setMatrixAt(i, matrix.compose(normal.multiplyScalar(radius + 0.004 + random() * 0.022), turned, size.set(1, 0.7 + random() * 0.6, 1)));
    sprinkles.setColorAt(i, color.setHex([0x3b190c, 0x4a2110, 0x2c1209, 0x5b2c16][i % 4]));
  }
  sprinkles.receiveShadow = true;
  ball.add(sprinkles);

  const pleats = 30;
  const wall: [r: number, y: number, fold: number][] = [[0, 0.03, 0], [0.38, 0.03, 0.2], [0.44, 0.1, 0.5], [0.51, 0.27, 0.8], [0.6, 0.47, 1], [0.606, 0.465, 1], [0.518, 0.26, 0.8], [0.447, 0.09, 0.5], [0.4, 0, 0.2], [0, 0, 0]];
  const cup = skin(wall.length - 1, pleats * 4, (u, angle) => {
    const [r, y, fold] = wall[Math.round(u * (wall.length - 1))];
    const zigzag = Math.abs((((angle / TAU) * pleats) % 1) * 4 - 2) - 1;
    return flat(r + 0.036 * fold * zigzag, angle, y + 0.012 * fold * fold * Math.sin(angle * 5));
  });
  const [bright, deep] = [new Color(0xf9420c), new Color(0x8f1f03)];
  each(cup, "color", ({ x, z }, i) => {
    const ring = Math.floor(i / (pleats * 4));
    const [r, y, fold] = wall[ring];
    const valley = fold ? clamp(0.5 - (Math.hypot(x, z) - r) / (0.072 * fold)) : 1;
    return color.lerpColors(bright, deep, clamp(valley * 0.55 + (ring < 4 ? 0.6 : 0.35) * (1 - y / 0.47))).toArray();
  });
  place(food, toCreasedNormals(cup, 0.3), new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, clearcoat: 0.2, clearcoatRoughness: 0.5 })).name = "cup";
  return { food, loose: ball, rise: 0.34, dark: 0.62, edge: () => 0.4, spot: [0.25, -0.14] };
}

/** The bill, folded once so that it stands. */
function bill(paper: MeshPhysicalMaterial): Course {
  const [food, leaf] = [new Group(), new Group()];
  food.add(leaf);
  const sheet = new PlaneGeometry(1.42, 1, 12, 40);
  const { position, uv } = sheet.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    // -1 at the front foot, 0 in the fold, 1 at the back foot.
    const s = position.getY(i) * 2;
    const away = Math.sqrt(s * s + 0.0016) - 0.04;
    const bow = 0.03 * Math.sin(Math.min(1, Math.abs(s)) * Math.PI) + 0.012 * Math.sin(x * 3 + 1) * Math.abs(s);
    position.setXYZ(i, x, 0.98 * (1 - away) + 0.004, -s * 0.46 - Math.sign(s) * bow);
    uv.setXY(i, 0.5 + uv.getX(i) / 2, 1 - (s < 0 ? 150 - s * 360 : 150 - s * 148) / 512);
  }
  sheet.computeVertexNormals();
  place(leaf, sheet, paper);
  return { food, loose: leaf, rise: 0.12, dark: 0.4, edge: oblong(0.72, 0.4, -0.34) };
}

/** The place, pinned down: a map marker on a needle. */
function marker(dish: Object3D) {
  const pin = new Group();
  pin.rotation.set(0.08, 0, -0.06, "XZY");
  dish.add(pin);
  place(pin, new CylinderGeometry(0.018, 0.01, 0.8, 10), paint(hue.steel, "metal"), 0, 0.24, 0);
  const head = Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * Math.PI;
    const taper = 1 - 0.52 * Math.max(0, Math.cos(a)) ** 1.4;
    return new Vector2(0.27 * Math.sin(a) * taper, 0.94 - Math.cos(a) * (Math.cos(a) > 0 ? 0.5 : 0.27));
  });
  place(pin, new LatheGeometry(head, 40), paint(hue.tangerine, "gloss"));
  place(pin, turn([[0, -0.288], [0.108, -0.288, 0.02], [0.108, 0.288, 0.02], [0, 0.288]], 32), paint(hue.porcelain, "gloss"), 0, 0.95, 0).rotation.x = Math.PI / 2 - 0.5;
  return pin;
}

const ridge: [share: number, z: number][] = [[0, 0.15], [0.45, 0.115], [0.78, 0.083], [0.9, 0.065], [0.97, 0.036], [1, 0], [0.97, -0.036], [0.9, -0.065], [0.45, -0.1], [0, -0.12]];

/** Five stars, each with a finish of its own, lying in their beds until they rise on a rod. */
function rating(parent: Object3D, seats: Vector2[], polish: () => MeshPhysicalMaterial) {
  const shape = skin(ridge.length - 1, 80, (u, angle) => {
    const [share, z] = ridge[Math.round(u * (ridge.length - 1))];
    return [Math.sin(angle) * starry(angle) * share, Math.cos(angle) * starry(angle) * share + 0.13, z];
  });
  return seats.map((seat) => {
    const material = polish();
    const star = place(parent, shape, material);
    star.name = "star";
    star.castShadow = false;
    star.rotation.order = "YXZ";
    const turned = Math.atan2(seat.x, seat.y);
    const root = new Vector3(seat.x - Math.sin(turned) * 0.13, deck - 0.1, Math.cos(turned) * 0.13 - seat.y);
    return { star, material, turned, root, lit: new Spring(1, 0.26, 0.6) };
  });
}

/** The paper with its edge faded out: on the page the cable throws a shadow here too, which would stop dead at the end of it. */
function vignette(paper: ReturnType<typeof floor>) {
  paper.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 ground;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nground = position.xy;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 ground;")
      .replace("getShadowMask() )", "getShadowMask() ) * ( 1. - smoothstep( 3.05, 3.65, length( ground ) ) )");
  };
  return paper;
}

/** Shoots a little past 1 and comes back. */
const backOut = (t: number) => (t ? 1 + 2.6 * (t - 1) ** 3 + 1.6 * (t - 1) ** 2 : 0);

/** Up and down again within one beat, like anything thrown. */
function toss(t: number, from: number, to: number, height: number) {
  const s = beat(t, from, to);
  return 4 * height * s * (1 - s);
}

export function table(): Prop {
  const group = new Group();
  const setting = new Group();
  /** Keeps facing the visitor while the table turns under it, as anything hanging from a cable would. */
  const hanger = new Group();
  group.add(setting);
  setting.add(hanger);

  const home = { value: new Matrix4() };
  const tabletop = { value: 0 };
  const sheet = prints();
  const steel = mirror(home, tabletop, 0, { color: 0xe9eaec, roughness: 0.06 });
  const brass = mirror(home, tabletop, 0.35, { color: hue.brass, roughness: 0.16 });
  const wood = wet(0.9, { map: walnut(), vertexColors: false, roughness: 0.52, clearcoat: 0.5, clearcoatRoughness: 0.32 });
  const glaze = wet(1.5, { map: sheet, roughness: 0.3, clearcoatRoughness: 0.1, emissive: 0xfff0dc, emissiveMap: sheet, emissiveIntensity: 0 });

  const seats = [-0.88, -0.44, 0, 0.44, 0.88].map((a) => new Vector2(Math.sin(a) * 2.44, Math.cos(a) * 2.44));
  stand(setting, wood, brass, seats);
  cutlery(setting, steel);
  const outlet = new Object3D();
  outlet.position.set(-3.03 * Math.cos(front), 0.22, -3.03 * Math.sin(front));
  outlet.rotation.set(0, -front, Math.PI / 2);
  setting.add(outlet);
  port(outlet, 0.175, -0.14, 0.015);

  const plates = [rim, rim + 0.03, rim - 0.02, rim + 0.02].map((radius, k) => {
    const plate = place(setting, china(k, radius), glaze);
    plate.name = "plate";
    plate.rotation.order = "ZYX";
    return plate;
  });
  const under = shade(setting, deck + 0.004, 0.9, 0.5, () => 1.5);
  const dish = new Group();
  dish.rotation.set(0, -0.34, 0, "ZYX");
  dish.scale.setScalar(portion);
  setting.add(dish);
  const pin = marker(dish);

  const paper = new MeshPhysicalMaterial({ map: stationery(), roughness: 0.92, side: DoubleSide });
  const brunch = new Group();
  toast(brunch, sheet);
  const { egg, yolk } = fried(brunch);
  season(brunch, egg, yolk);
  const starter: Course = { food: brunch, loose: egg, rise: 0.2, dark: 0.42, edge: (angle) => loaf(0.34 - angle) * portion - 0.05, spot: [0.4, -0.49] };
  /** In the order they come. The story serves the first. */
  const courses = [starter, coxinha(sheet, paper), brigadeiro(), bill(paper)].map((course) => {
    const { food, loose, spot, dark, edge } = course;
    /** What stays on the plate. */
    const trace = new Group();
    dish.add(food);
    plates[0].add(trace);
    return { ...course, trace, rest: loose.position.y, shadow: shade(trace, well + 0.004, 0.3, dark, edge), hole: spot && prick(food, loose, ...spot) };
  });
  crumbs(courses[0].trace, well + 0.012, new InstancedMesh(new IcosahedronGeometry(0.02), paint(0xb9783a, "matte"), 18), 21, (angle) => loaf(0.34 - angle) * portion);
  crumbs(courses[2].trace, well + 0.02, new InstancedMesh(new CapsuleGeometry(0.022, 0.05, 3, 8).rotateX(Math.PI / 2), paint(0x3b190c, "gloss"), 11), 8, () => 0.46, 0);
  const around = shade(plates[0], well + 0.008, 0.2, 0.5, () => 1.5);
  const { cloche, socket } = dome(hanger, steel);

  const stars = rating(setting, seats, () => mirror(home, tabletop, 0.4, { color: hue.brass }));
  const rods = new InstancedMesh(new CylinderGeometry(0.02, 0.02, 1, 8).translate(0, 0.5, 0), paint(hue.brass, "metal"), 5);
  // Its bounds are measured once, while the stars still lie in their beds.
  rods.frustumCulled = false;
  setting.add(rods);

  const ground = vignette(floor(setting, 3.7, -0.06, [[7.2, 7.2, 0, 0]]));
  /** How far to one side of the lens the table stands, as an angle. */
  let aside = 0;
  ground.onBeforeRender = (_renderer, _scene, camera) => {
    const from = group.matrixWorld.elements;
    const to = camera.matrixWorld.elements;
    aside = Math.atan2(to[12] - from[12], to[14] - from[14]);
  };
  bake(group);

  const yaw = new Quaternion().setFromAxisAngle(up, front);
  const axis = new Vector3();
  const click = new Spring(0, 0.34, 0.5);
  const sway = Array.from({ length: 5 }, () => new Spring(0, 0.36, 0.42));
  const [nudge, nod] = [new Spring(0, 0.3, 0.2), new Spring(0, 0.3, 0.2)];
  const [matt, gold] = [new Color(hue.porcelain), new Color(hue.brass)];
  const [reach, stretch] = [new Vector3(), new Vector3(1, 1, 1)];
  const [rod, swing] = [new Matrix4(), new Quaternion()];
  const grown = new Vector2(-1, 0);

  function follow(spring: Spring, target: number, dt: number) {
    spring.target = target;
    spring.step(dt);
    return !spring.resting;
  }

  /** 1 is the lid on the plate. Its spring aims past it, so the lid lands at speed and stays a moment. */
  const cover = new Spring(0, 0.6);
  const jolt = new Spring(0, 0.3, 0.16);
  /** Where the pointer was when a course came. It has no say until it moves. */
  let held = Infinity;
  let course = 0;
  /** The lid has been high enough to see what is on the plate. */
  let seen = true;
  let ready = false;

  function bring(next: number) {
    course = next;
    courses.forEach(({ food, trace }, i) => (food.visible = trace.visible = i === next));
  }
  bring(0);

  /** The lid comes down on the plate, and the next course is under it when it goes up again. */
  function swap(x: number, dt: number) {
    const busy = follow(cover, cover.target, dt);
    if (cover.target && cover.value >= 1) {
      cover.target = 0;
      click.velocity = 8;
      jolt.velocity = 24;
      if (seen) {
        bring((course + 1) % courses.length);
        held = x;
      }
      seen = false;
    }
    if (cover.value < 0.5) seen = true;
    if (Math.abs(x - held) > 0.12) held = Infinity;
    return follow(jolt, 0, dt) || busy;
  }

  /** Squares the table to the lens, leans it towards the visitor and tells how far they have turned it. */
  function lay(told: number, apart: number) {
    const e = group.matrixWorld.elements;
    setting.quaternion.setFromAxisAngle(axis.set(e[1], e[5], e[9]).normalize(), aside);
    setting.quaternion.multiply(swing.setFromAxisAngle(axis.set(e[0], 0, e[8]).normalize(), mix(lean, -0.19, apart))).multiply(yaw);
    setting.position.y = mix(mix(-0.62, -1.62, easeInOut(beat(told, 0.08, 0.42))), -2.78, apart);
    const spin = Math.atan2(e[8], e[0]) + front;
    hanger.rotation.y = -spin;
    return spin;
  }

  /** Every visit slips one more plate under the pile. Returns the thud of the landings. */
  function pile(told: number, apart: number) {
    let level = 0;
    let thud = 0;
    // Taken apart, white porcelain fills the gaps with bounced light.
    glaze.emissiveIntensity = apart * 0.2;
    for (let k = 3; k >= 0; k--) {
      const t = k ? beat(told, 0.12 + k * 0.18, 0.31 + k * 0.18) : 1;
      const slip = sway[3 - k].value;
      const plate = plates[k];
      plate.visible = t > 0;
      // In a closed pile the top plate's shadow is everyone's.
      plate.castShadow = !k || t < 1 || apart > 0;
      plate.position.set(slip * (4 - k) * 0.6, deck + level + toss(t, 0.04, 0.58, 0.2) + toss(t, 0.58, 0.76, 0.03) + apart * (0.24 + (3 - k) * 0.22), 0);
      plate.rotation.set(0, k * 1.3 + (1 - easeInOut(t)) * 1.4, 0.05 * Math.sin(t * 9) * (1 - t) - slip * 0.4);
      plate.scale.setScalar(mix(0.96, 1, beat(t, 0, 0.3)));
      if (!k) continue;
      level += pitch * easeInOut(beat(t, 0, 0.5)) + toss(t, 0, 0.84, 0.36) + toss(t, 0.84, 1, 0.03);
      thud += toss(t, 0.84, 1, 1);
    }
    return thud;
  }

  function serve(told: number, closed: number, apart: number, thud: number, spin: number) {
    const { position, rotation } = plates[0];
    tabletop.value = position.y + well;
    // Under the lid there is no room to come apart.
    apart *= 1 - closed;
    dish.position.set(position.x, position.y + well + thud * 0.05 + apart * 0.26, 0);
    dish.rotation.z = rotation.z;
    const { food, loose, rest, rise, shadow, bed, hole } = courses[course];
    const [wide, low] = [1 + thud * 0.03, 1 - thud * 0.09];
    // It has to fit under the lid, and there is more of it once the lid is gone.
    food.scale.setScalar(1 - closed * 0.2);
    loose.position.y = rest + apart * rise;
    if (course) loose.scale.set(wide, low, wide);
    yolk.position.y = slice + 0.08 + apart * 0.1;
    yolk.scale.set(wide, low, wide);
    shadow.material.opacity = 1 - apart * 0.7;
    if (bed) bed.material.opacity = 1 - apart * 0.7;

    // Before the lid comes down the pin has to be out, and it goes in last.
    const stuck = Math.min(told, mix(0.8, 0.62, beat(cover.value, 0, 0.3)));
    const drop = hole ? beat(stuck, 0.62, 0.72) : 0;
    const above = 1 - drop ** 2;
    pin.visible = drop > 0;
    if (hole) {
      const { x, y, z } = hole.at;
      pin.position.set(x - 0.01 + above * 0.2, y - 0.1144 + above * 2.4 + toss(stuck, 0.72, 0.78, 0.12) + apart * (rise + 0.12), z - 0.01 + above);
      hole.dark.material.opacity = beat(stuck, 0.71, 0.72);
    }
    pin.rotation.y = 0.34 - spin;
    pin.scale.setScalar(clamp(drop * 5) / portion);
  }

  function lift(told: number, closed: number, apart: number) {
    const rise = easeInOut(beat(told, 0.08, 0.38)) * (1 - closed ** 1.6);
    const drift = easeInOut(beat(told, 0.18, 0.42)) * (1 - easeInOut(beat(closed, 0, 0.75)));
    const high = deck + well + mix(2.08, 3.72, apart);
    cloche.position.set(0.1 * drift, mix(tabletop.value, high, rise) + Math.abs(click.velocity) * 0.018, mix(-1.76, -1.3, apart) * drift);
    cloche.rotation.set(-mix(0.8, 0.35, apart) * drift, 0, -0.06 * drift + click.velocity * 0.004 - sway[4].value * 0.5);
    around.material.opacity = 1 - clamp(rise * 12);
    under.material.opacity = 1 - apart * 0.7;
  }

  function raise(told: number, apart: number, spin: number) {
    for (let i = 0; i < stars.length; i++) {
      const { star, root, turned } = stars[i];
      const t = beat(told, 0.5 + i * 0.045, 0.62 + i * 0.045);
      const out = backOut(t);
      const flip = easeInOut(clamp(t * 1.5));
      const crown = Math.cos((i - 2) * 0.8);
      star.position.set(root.x * mix(1, mix(1.38, 1.5, apart), out), mix(deck - 0.05, 1.45 + 0.1 * crown + apart * (1.62 + 0.4 * crown ** 2), out), root.z);
      star.rotation.set(mix(-Math.PI / 2, -0.62, flip), mix(-turned, -spin, flip), 0);
      reach.copy(star.position).sub(root);
      stretch.y = reach.length();
      rods.setMatrixAt(i, rod.compose(root, swing.setFromUnitVectors(up, reach.normalize()), stretch));
    }
    if (grown.x === told && grown.y === apart) return;
    grown.set(told, apart);
    rods.instanceMatrix.needsUpdate = true;
  }

  /** Lights the stars left of `x` as the visitor sees them, wherever the table is turned. One is the least. */
  function rate(x: number, spin: number, dt: number) {
    let busy = false;
    let least = Infinity;
    const c = Math.cos(spin);
    const s = Math.sin(spin);
    for (const { star } of stars) least = Math.min(least, star.position.x * c + star.position.z * s);
    for (const { star, material, lit } of stars) {
      const seen = star.position.x * c + star.position.z * s;
      busy = follow(lit, seen < Math.max(x, least + 0.01) ? 1 : 0, dt) || busy;
      const shine = clamp(lit.value);
      star.scale.setScalar(1 + clamp(Math.abs(lit.velocity) * 0.018, 0, 0.2));
      material.color.lerpColors(matt, gold, shine);
      material.metalness = shine;
      material.roughness = mix(0.7, 0.16, shine);
    }
    return busy;
  }

  return {
    group,
    socket,
    outlet,
    tap() {
      // A story cut short is finished first.
      if (ready) cover.target = 1.3;
      return true;
    },
    update({ p, done, live, open, x, y, hover, rush, dt }: Cue) {
      const apart = clamp(open);
      const told = mix(p * clamp(live), 1, apart);
      ready = told > 0.72;
      if (!done) {
        cover.jump(0);
        held = Infinity;
        seen = true;
        if (course) bring(0);
      }

      let busy = follow(click, live > 0.5 ? 1 : 0, dt);
      for (let i = 0; i < sway.length; i++) busy = follow(sway[i], i ? sway[i - 1].value : clamp(rush, -4, 4) * 0.025, dt) || busy;
      busy = follow(nudge, x * hover * 0.14, dt) || busy;
      busy = follow(nod, -y * hover * 0.08, dt) || busy;
      busy = swap(x, dt) || busy;
      const closed = beat(cover.value, 0.12, 1);
      yolk.rotation.set(nod.value, 0, -nudge.value);
      if (course) courses[course].loose.rotation.set(nod.value * 0.3, 0, -nudge.value * 0.3);

      group.updateWorldMatrix(true, false);
      const spin = lay(told, apart);
      serve(told, closed, apart, pile(told, apart) + jolt.value, spin);
      lift(told, closed, apart);
      raise(told, apart, spin);
      busy = rate(hover < 0.5 || held < Infinity ? Infinity : x * 3.48 + 0.36, spin, dt) || busy;

      setting.updateWorldMatrix(false, false);
      hanger.updateWorldMatrix(false, false);
      home.value.copy(hanger.matrixWorld).invert();
      return busy;
    },
  };
}
