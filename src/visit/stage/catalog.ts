import {
  BoxGeometry,
  type BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  type IUniform,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Object3D,
  Path,
  Plane,
  PlaneGeometry,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { bake, beat, box, clamp, type Cut, easeInOut, easeOut, floor, hue, mix, paint, place, sight, Spring, texture, tint } from "./kit";
import type { Cue, Prop, Spot } from "./prop";

const violet = { frost: 0xe6e0ff, mist: 0xd2c7ff, lilac: 0xb8a3fa, grape: 0x7049ce, plum: 0x4c35a6, dusk: 0x2c1a66, night: 0x190f33, pit: 0x140b2a };
const [columns, rows, wide, high] = [5, 4, 0.816, 0.55];
/** Where the drawer fronts stand when shut, and how high the sides of a drawer reach. */
const [face, brim] = [1.25, 0.17];
/** The shaft in the console that the new block comes out of. */
const hatch = -0.3;

const plan = [
  ["half", "ring", "bars", "plus", "disc"],
  ["wave", "square", "blank", "diamond", "half"],
  ["plus", "quarter", "pill", "dots", "triangle"],
  ["disc", "half", "wave", "square", "ring"],
];

/** Steel among so much lilac takes some of it on, and the studio is dimmest where a cabinet's front looks, hence the extra brightness. */
const metal = new MeshPhysicalMaterial({ color: tint(0xd2cfe8, 1.24), metalness: 1, roughness: 0.22 });
/** Deep colours go milky under a full clear coat, so the base has a thin one and tinted reflections. */
const lacquer = new MeshPhysicalMaterial({ color: violet.plum, roughness: 0.3, specularColor: 0xa78bff, clearcoat: 0.35, clearcoatRoughness: 0.12 });
/** Casts the shadows of everything around it, and is never seen: the detail is not worth drawing twice. */
const ghost = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });

type Corner = [x: number, y: number, r: number];

/** A polygon with rounded corners. */
function trace<T extends Path>(path: T, corners: Corner[]) {
  const [from, to] = [new Vector2(), new Vector2()];
  corners.forEach(([x, y, r], i) => {
    const [before, after] = [corners.at(i - 1)!, corners[(i + 1) % corners.length]];
    from.set(before[0] - x, before[1] - y).setLength(r);
    to.set(after[0] - x, after[1] - y).setLength(r);
    if (i) path.lineTo(x + from.x, y + from.y);
    else path.moveTo(x + from.x, y + from.y);
    path.quadraticCurveTo(x, y, x + to.x, y + to.y);
  });
  path.closePath();
  return path;
}

/** Extrudes along Z, centred, with the bevel inside the outline. Flat faces get exact normals, or lacquer looks smeared. */
function solid(shape: Shape, depth: number, bevel: number, smooth: number, curveSegments: number) {
  const block = new ExtrudeGeometry(shape, { depth: depth - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: smooth, curveSegments });
  const geometry = toCreasedNormals(block.translate(0, 0, bevel - depth / 2), 0.7);
  const { position, normal } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const z = position.getZ(i);
    if (Math.abs(z) > depth / 2 - 1e-4) normal.setXYZ(i, 0, 0, Math.sign(z));
  }
  return geometry;
}

function sheet(outer: Cut, holes: Cut[], depth: number, bevel: number, smooth = 3, curve = 5) {
  const corners = ({ w, h, r, x = 0, y = 0 }: Cut): Corner[] => [[x - w / 2, y - h / 2, r], [x + w / 2, y - h / 2, r], [x + w / 2, y + h / 2, r], [x - w / 2, y + h / 2, r]];
  const shape = trace(new Shape(), corners(outer));
  for (const hole of holes) shape.holes.push(trace(new Path(), corners(hole)));
  return solid(shape, depth, bevel, smooth, curve);
}

/** A side view (z, y) pulled out along X. */
const profile = (corners: Corner[], width: number, bevel: number, smooth = 4) => solid(trace(new Shape(), corners), width, bevel, smooth, 8).rotateY(-Math.PI / 2);

/** The shape the search is after: half a disc. Its foot reaches down into the drawer. */
function arch(radius: number, foot: number, depth: number, bevel: number) {
  const shape = new Shape();
  shape.moveTo(-radius, -foot);
  shape.lineTo(radius, -foot);
  shape.absarc(0, 0, radius, 0, Math.PI, false);
  shape.closePath();
  return solid(shape, depth, bevel, 3, 16);
}

/** The other signs that more than one drawer has, as blocks that stand on their foot. */
const shapes: Record<string, (shape: Shape) => void> = {
  disc: (shape) => shape.absarc(0, 0.23, 0.23, 0, Math.PI * 2),
  ring: (shape) => {
    shape.absarc(0, 0.23, 0.23, 0, Math.PI * 2);
    const hole = new Path();
    hole.absarc(0, 0.23, 0.105, 0, Math.PI * 2);
    shape.holes.push(hole);
  },
  plus: (shape) => {
    const [a, b, r] = [0.08, 0.23, 0.02];
    trace(shape, [[-a, 0, r], [a, 0, r], [a, b - a, r], [b, b - a, r], [b, b + a, r], [a, b + a, r], [a, 2 * b, r], [-a, 2 * b, r], [-a, b + a, r], [-b, b + a, r], [-b, b - a, r], [-a, b - a, r]]);
  },
  wave: (shape) => {
    const edge = (side: number) => Array.from({ length: 41 }, (_, i) => new Vector2(i * 0.014 - 0.28, 0.2 + side * 0.085 + 0.09 * Math.sin(i * 0.314)));
    shape.setFromPoints([...edge(-1), ...edge(1).reverse()]);
  },
  square: (shape) => trace(shape, [[-0.2, 0, 0.03], [0.2, 0, 0.03], [0.2, 0.4, 0.03], [-0.2, 0.4, 0.03]]),
};

const lathe = (points: [number, number][], sides = 32, from = 0, sweep = Math.PI * 2) =>
  new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), sides, from, sweep);

/** One geometry out of several painted parts, for instances. */
function fuse(parts: [geometry: BufferGeometry, color?: number][]) {
  return mergeGeometries(
    parts.map(([part, color = 0xffffff]) => {
      const geometry = part.index ? part.toNonIndexed() : part;
      const rgb = new Color(color).toArray();
      const colors = Float32Array.from({ length: geometry.attributes.position.count * 3 }, (_, i) => rgb[i % 3]);
      return geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    }),
  );
}

/** Leans the normals outwards and up towards the light, so a flat front shades like a crowned one. */
function crown(geometry: BufferGeometry, w: number, h: number, amount: number, lift: number) {
  const { position, normal } = geometry.attributes;
  const n = new Vector3();
  for (let i = 0; i < position.count; i++) {
    n.fromBufferAttribute(normal, i);
    const front = Math.max(0, n.z);
    n.x += (position.getX(i) / w) * 2 * amount * front;
    n.y += ((position.getY(i) / h) * 2 * amount + lift) * front;
    n.normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  return geometry;
}

function many(parent: Object3D, geometry: BufferGeometry, material: Mesh["material"], count: number, shadow = false) {
  const mesh = new InstancedMesh(geometry, material, count);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  parent.add(mesh);
  return mesh;
}

/** Adds a few lines to a material. Unless `vertex` says otherwise, `vAt` is the place on the part and `vMood` one instance's state: x warm light, y tangerine, z glyph. */
function patch(material: MeshPhysicalMaterial, fragment: string, vertex = "", pars = "", uniforms: Record<string, IUniform> = {}) {
  const head = `#include <common>\n${pars}\nvarying vec3 vAt;\nvarying vec3 vMood;`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `${head}\nattribute vec3 mood;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvMood = mood;\nvAt = position;\n${vertex}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", head)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${fragment}`);
  };
  material.customProgramCacheKey = () => vertex + fragment;
  return material;
}

const glyphs: Record<string, (ctx: CanvasRenderingContext2D) => void> = {
  half: (c) => c.arc(0, 28, 62, Math.PI, 0),
  disc: (c) => c.arc(0, 0, 46, 0, 7),
  ring: (c) => {
    c.arc(0, 0, 48, 0, 7);
    c.arc(0, 0, 24, 7, 0, true);
  },
  bars: (c) => [-42, -9, 24].forEach((y) => c.roundRect(-54, y, 108, 18, 4)),
  plus: (c) => {
    c.rect(-16, -48, 32, 96);
    c.rect(-48, -16, 32, 32);
    c.rect(16, -16, 32, 32);
  },
  wave: (c) => {
    for (let i = 0; i <= 40; i++) c.lineTo(-68 + i * 3.4, -13 - 21 * Math.sin(i * 0.314));
    for (let i = 40; i >= 0; i--) c.lineTo(-68 + i * 3.4, 13 - 21 * Math.sin(i * 0.314));
  },
  square: (c) => c.rect(-42, -42, 84, 84),
  diamond: (c) => [[0, -50], [50, 0], [0, 50], [-50, 0]].forEach(([x, y]) => c.lineTo(x, y)),
  quarter: (c) => {
    c.moveTo(-42, 44);
    c.arc(-42, 44, 88, -Math.PI / 2, 0);
  },
  pill: (c) => c.roundRect(-64, -26, 128, 52, 26),
  dots: (c) => {
    for (const x of [-34, 34]) {
      c.moveTo(x, 0);
      c.arc(x, 0, 26, 0, 7);
    }
  },
  triangle: (c) => [[0, -50], [58, 46], [-58, 46]].forEach(([x, y]) => c.lineTo(x, y)),
  blank: (c) => c.roundRect(-24, -5, 48, 10, 5),
};
const names = Object.keys(glyphs);

const atlas = () =>
  texture(960, 480, (ctx) => {
    ctx.fillRect(0, 0, 960, 480);
    ctx.fillStyle = "#fff";
    names.forEach((name, i) => {
      ctx.setTransform(0.84, 0, 0, 0.84, (i % 4) * 240 + 120, Math.floor(i / 4) * 120 + 60);
      ctx.beginPath();
      glyphs[name](ctx);
      ctx.fill();
    });
  });

const noise = (n: number) => Math.abs(Math.sin(n * 78.233) * 43758.5453) % 1;

/** The strip on the console, in the same fat pixels as the computer's face: the sign it looks for, the run history, a map of the drawers. */
function display() {
  const cell = 9;
  const map = texture(64 * cell, 16 * cell, () => {});
  const ctx = (map.image as HTMLCanvasElement).getContext("2d")!;
  const signs = plan.flat();
  /** Each sign as runs of pixels: x, y, width. The half disc is drawn by hand, because it is the one on show. */
  const runs = names.map((name) => {
    if (name === "half") return [5, 9, 11, 13, 13, 13].map((w, i) => [9.5 - w / 2, 5 + i, w]);
    const found: number[][] = [];
    ctx.beginPath();
    glyphs[name](ctx);
    for (let y = -5; y <= 5; y++)
      for (let x = -6, w = 0; x <= 7; x++) {
        if (x < 7 && ctx.isPointInPath(x * 9.9, y * 9.9)) w++;
        else if (w) {
          found.push([x + 9 - w, y + 7.5, w]);
          w = 0;
        }
      }
    return found;
  });
  let shown = "";
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = ctx.shadowColor = color;
    ctx.fillRect(x * cell, y * cell, w * cell, h * cell);
  };
  return {
    map,
    /** `step` counts the drawers searched so far for a `sign`. */
    draw(step: number, sign: string) {
      if (sign + step === shown) return;
      shown = sign + step;
      ctx.shadowBlur = 0;
      px(0, 0, 64, 16, "#06040d");
      ctx.shadowBlur = 12;
      for (const [x, y, w] of runs[names.indexOf(sign)]) px(x, y, w, 1, "#fff1d2");
      for (let line = 0; line < 3; line++) {
        const current = line === 2;
        const run = Math.floor(step / columns) + line;
        const end = !current || (step && step % columns === 0) ? 43 : 23 + 4 * (step % columns);
        px(20, 3.5 + line * 4, 1, 1, current ? "#fff1d2" : "#8f73ea");
        for (let x = 23, k = 0; x < end; k++) {
          const w = Math.min(1 + Math.floor(7 * noise(run * 9 + k)), end - x);
          px(x, 3.5 + line * 4, w, 1, current ? "#fff1d2" : "#8f73ea");
          x += w + 1;
        }
      }
      // The story ends with the light still on the last drawer. A search leaves only what it found.
      const light = step < signs.length || sign === "half" ? step - 1 : -1;
      for (let i = 0; i < signs.length; i++) {
        const lit = i === light || (i < step && signs[i] === sign);
        px(47 + (i % columns) * 3, 2.5 + Math.floor(i / columns) * 3, 2, 2, lit ? "#fff1d2" : i < step ? "#8f73ea" : "#33266a");
      }
      ctx.shadowBlur = 0;
      for (let y = 0; y < 16; y++) px(0, y, 64, 0.28, "rgba(4,3,9,.3)");
      map.needsUpdate = true;
    },
  };
}

function port(parent: Object3D, x: number, y: number, z: number) {
  const mouth = new Object3D();
  mouth.position.set(x, y, z);
  parent.add(mouth);
  place(mouth, new CylinderGeometry(0.2, 0.22, 0.1, 32), metal);
  place(mouth, new TorusGeometry(0.12, 0.035, 10, 28), paint(hue.coal, "rubber"), 0, 0.05, 0).rotation.x = Math.PI / 2;
  place(mouth, new CylinderGeometry(0.1, 0.1, 0.01, 24), paint(hue.coal, "rubber"), 0, 0.05, 0);
  return mouth;
}

/** Fluted knob body, turned towards +Z. */
function grip() {
  const shape = new Shape();
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const r = 0.146 + 0.005 * Math.cos(a * 24);
    shape[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  return solid(shape, 0.17, 0.016, 2, 1);
}

/** `turn` is the axis the head faces along. */
function screw(parent: Object3D, x: number, y: number, z: number, turn: "x" | "z") {
  const head = place(parent, lathe([[0.042, -0.02], [0.042, 0.004], [0.034, 0.014], [0, 0.016]], 14), metal, x, y, z);
  head.rotation[turn === "x" ? "z" : "x"] = Math.PI / 2;
}

function cast(parent: Object3D, size: [number, number, number], at: [number, number, number]) {
  place(parent, new BoxGeometry(...size), ghost, ...at);
}

const switches = [0.34, 0.6, 0.86];
const dials = [1.235, 1.695];
const lampX = (i: number) => -1.755 + i * 0.25;

/** Access rules and run history: display, lamps, switches, knobs. */
function deck(parent: Object3D, map: MeshPhysicalMaterial["map"]) {
  const tier = new Group();
  parent.add(tier);
  const body = paint(violet.mist);
  const cheek = paint(violet.lilac);
  const dark = paint(violet.night, "matte");
  place(tier, profile([[0.3, 0, 0.01], [1.18, 0, 0.05], [1.18, 0.2, 0.06], [0.37, 0.88, 0.01], [0.3, 0.86, 0.01]], 3.96, 0.02), body);
  const slots = Array.from({ length: 9 }, (_, i) => 0.62 + i * 0.13);
  const openings: Cut[] = [{ w: 0.62, h: 0.62, r: 0.13, x: hatch, y: 0.015 }, ...slots.map((x) => ({ w: 0.055, h: 0.62, r: 0.026, x, y: 0.015 }))];
  place(tier, sheet({ w: 3.96, h: 1.55, r: 0.06 }, openings, 0.89, 0.02, 2, 4), body, 0, 0.445, -0.405).rotation.x = -Math.PI / 2;
  for (const x of slots) place(tier, new BoxGeometry(0.056, 0.8, 0.63), dark, x, 0.472, -0.42);
  place(tier, sheet({ w: 0.64, h: 0.64, r: 0.13 }, [{ w: 0.6, h: 0.6, r: 0.125 }], 0.8, 0.004, 1), dark, hatch, 0.475, -0.42).rotation.x = -Math.PI / 2;
  place(tier, sheet({ w: 0.8, h: 0.8, r: 0.2 }, [{ w: 0.6, h: 0.6, r: 0.125 }], 0.07, 0.03, 4, 7), cheek, hatch, 0.9, -0.42).rotation.x = -Math.PI / 2;
  box(tier, paint(violet.pit, "matte"), [0.64, 0.02, 0.64], [hatch, 0.02, -0.42], 0.005, 1);
  for (const side of [-1, 1]) {
    place(tier, profile([[-1.22, 0, 0.1], [1.22, 0, 0.1], [1.22, 0.28, 0.16], [0.4, 0.98, 0.22], [-1.22, 0.98, 0.22]], 0.26, 0.07, 5), cheek, side * 2.1);
    for (const [y, z] of [[0.24, 0.86], [0.24, -0.9], [0.7, -0.9]]) screw(tier, side * 2.23, y, z, "x");
    place(tier, profile([[-1.2, 0, 0.02], [1.2, 0, 0.02], [1.2, 0.28, 0.02], [0.4, 0.95, 0.02], [-1.2, 0.95, 0.02]], 0.2, 0.01, 1), ghost, side * 2.1);
  }
  cast(tier, [4, 0.86, 1.5], [0, 0.43, -0.42]);

  box(tier, dark, [3.5, 0.085, 0.02], [0, 0.1, 1.176], 0.008, 1);
  const tube = new MeshPhysicalMaterial({ color: hue.porcelain, roughness: 0.3, clearcoat: 1, emissive: 0xffb45e });
  place(tier, new RoundedBoxGeometry(3.36, 0.05, 0.05, 2, 0.022), tube, 0, 0.1, 1.185);
  for (const side of [-1, 1]) box(tier, metal, [0.12, 0.062, 0.062], [side * 1.68, 0.1, 1.185], 0.026, 2);

  const panel = new Group();
  panel.position.set(0, 0.545, 0.77);
  panel.rotation.x = -Math.atan2(0.82, 0.69);
  tier.add(panel);
  const recesses: Cut[] = [{ w: 1.92, h: 0.48, r: 0.09, x: -0.88, y: 0.17 }, { w: 1.92, h: 0.17, r: 0.084, x: -0.88, y: -0.27 }];
  for (const x of switches) recesses.push({ w: 0.2, h: 0.54, r: 0.098, x, y: 0.02 });
  const plate = place(panel, sheet({ w: 3.88, h: 1.0, r: 0.1 }, recesses, 0.1, 0.022, 3, 6), paint(violet.frost), 0, 0, 0.05);
  const lit = { value: new Float32Array(8) };
  const strip = place(panel, new PlaneGeometry(1.96, 0.2), patch(
    paint(violet.night, "matte").clone(),
    `for (int i = 0; i < 8; i++) {
      vec2 far = vAt.xy - vec2(-.875 + float(i) * .25, 0.);
      totalEmissiveRadiance += vec3(.62, .3, .3) * lit[i] * exp(-230. * dot(far, far));
    }`,
    "", "uniform float lit[8];", { lit },
  ), -0.88, -0.27, 0.022);
  strip.name = "strip";
  box(panel, paint(violet.dusk), [0.84, 0.66, 0.02], [0.6, 0.02, 0.012], 0.005, 1);
  const glass = new MeshPhysicalMaterial({ color: 0x0b0716, roughness: 0.12, specularColor: 0xb8a3fa, clearcoat: 0.3, clearcoatRoughness: 0.05, emissive: 0xffffff, emissiveMap: map });
  const screen = place(panel, crown(new PlaneGeometry(1.94, 0.485, 24, 10), 1.94, 0.485, 0.36, 0), glass, -0.88, 0.17, 0.022);
  screen.name = "screen";

  const lamps = many(panel, new SphereGeometry(0.05, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.75), patch(
    new MeshPhysicalMaterial({ color: 0x2a2140, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }),
    "totalEmissiveRadiance += vMood.x * mix(vec3(1.05, .5, .1), vec3(2.2, 1.75, .95), smoothstep(.046, .012, length(vAt.xy)));",
    "vMood.x = lit[gl_InstanceID];", "uniform float lit[8];", { lit },
  ), 8);
  for (let i = 0; i < 8; i++) {
    lamps.setMatrixAt(i, new Matrix4().makeTranslation(lampX(i), -0.27, 0.03));
    place(panel, new TorusGeometry(0.055, 0.013, 8, 22), metal, lampX(i), -0.27, 0.032);
  }

  const levers = many(panel, lathe([[0.028, 0], [0.031, 0.1], [0.041, 0.2], [0.049, 0.275], [0.046, 0.3], [0.036, 0.318], [0.02, 0.328], [0, 0.331]], 18).rotateX(Math.PI / 2), metal, 3, true);
  for (const x of switches) {
    place(panel, new CylinderGeometry(0.075, 0.085, 0.06, 6), metal, x, 0.02, 0.045).rotation.x = Math.PI / 2;
    place(panel, new CylinderGeometry(0.05, 0.055, 0.03, 18), metal, x, 0.02, 0.088).rotation.x = Math.PI / 2;
  }
  const knobs = many(panel, fuse([
    [grip().translate(0, 0, 0.205), violet.dusk],
    [new RoundedBoxGeometry(0.024, 0.11, 0.016, 1, 0.006).translate(0, 0.08, 0.302), violet.night],
  ]), new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.14 }), 2, true);
  for (const x of dials) {
    place(panel, new CylinderGeometry(0.172, 0.178, 0.03, 36), metal, x, 0.02, 0.112).rotation.x = Math.PI / 2;
    place(panel, lathe([[0.118, 0.28], [0.118, 0.292], [0.11, 0.3], [0.098, 0.298], [0, 0.29]], 32), metal, x, 0.02, 0).rotation.x = Math.PI / 2;
    for (let i = -4; i <= 4; i++) {
      const tick = place(panel, new BoxGeometry(0.012, 0.024, 0.004), paint(violet.plum), x + 0.204 * Math.sin(i * 0.6), 0.02 + 0.204 * Math.cos(i * 0.6), 0.101);
      tick.rotation.z = -i * 0.6;
    }
  }
  for (const x of [-1.86, 1.86]) for (const y of [-0.42, 0.42]) screw(panel, x, y, 0.1, "z");

  const socket = port(tier, -1.45, 0.94, -0.42);
  place(tier, lathe([[0.312, 0], [0.31, 0.02], [0.302, 0.04], [0.286, 0.054], [0.264, 0.06], [0, 0.06]], 44), cheek, -1.45, 0.88, -0.42);
  flutes(tier, body, [3.5, 0.6, 20], [0, 0.44, -1.17], Math.PI);
  return { tier, plate, socket, lit, tube, levers, knobs, glass };
}

/** What the two lower tiers share: rear housing, seam, and the joint on top with its gasket, contacts and guide pins. */
function housing(parent: Object3D, shell: MeshPhysicalMaterial, h: number) {
  const tier = new Group();
  parent.add(tier);
  const ink = paint(hue.ink, "rubber");
  box(tier, shell, [4.44, h, 1.64], [0, 0, -0.4], 0.18, 5);
  place(tier, sheet({ w: 4.36, h: h - 0.08, r: 0.16 }, [], 0.1, 0.01, 1), ink, 0, 0, 0.42);
  place(tier, sheet({ w: 4.1, h: 2.1, r: 0.12 }, [{ w: 3.94, h: 1.94, r: 0.06 }], 0.07, 0.015, 1), ink, 0, h / 2 + 0.01, 0).rotation.x = -Math.PI / 2;
  box(tier, ink, [1.1, 0.06, 0.3], [0.95, h / 2 + 0.005, -0.42], 0.02, 1);
  for (let i = 0; i < 9; i++) box(tier, metal, [0.05, 0.02, 0.2], [0.51 + i * 0.11, h / 2 + 0.033, -0.42], 0.006, 1);
  for (const side of [-1, 1]) for (const end of [-1, 1]) screw(tier, side * 2.22, end * (h / 2 - 0.24), 0.8, "x");
  for (const x of [-1.7, 1.7])
    for (const z of [-0.78, 0.3]) place(tier, lathe([[0.1, 0], [0.1, 0.02], [0.055, 0.03], [0.055, 0.7], [0.03, 0.78], [0, 0.78]], 20), metal, x, h / 2, z);
  cast(tier, [4.38, h - 0.06, 1.58], [0, 0, -0.4]);
  return tier;
}

/** A framed bay of vertical flutes. */
function flutes(parent: Object3D, shell: MeshPhysicalMaterial, [w, h, count]: [number, number, number], [x, y, z]: [number, number, number], turn: number) {
  const bay = place(parent, sheet({ w, h, r: 0.16 }, [{ w: w - 0.2, h: h - 0.2, r: 0.09 }], 0.07, 0.03, 3, 6), shell, x, y, z);
  bay.rotation.y = turn;
  const pitch = (w - 0.22) / count;
  for (let i = 0; i < count; i++) {
    const along = (i - (count - 1) / 2) * pitch;
    const rib = box(parent, paint(violet.dusk), [pitch - 0.05, h - 0.24, 0.06], [x + along * Math.cos(turn), y, z - along * Math.sin(turn)], 0.024, 1);
    rib.rotation.y = turn;
  }
}

function cabinet(parent: Object3D) {
  const shell = paint(violet.grape);
  const dark = paint(violet.night, "matte");
  const h = 2.52;
  const tier = housing(parent, shell, h);
  const opening = { w: wide * columns + 0.03, h: high * rows + 0.03, r: 0.05 };
  place(tier, crown(sheet({ w: 4.44, h, r: 0.2 }, [opening], 0.76, 0.06, 5, 7), 1, 1, 0, 0.1), shell, 0, 0, 0.82);
  place(tier, sheet({ w: 4.38, h: h - 0.06, r: 0.18 }, [opening], 0.7, 0.01, 1, 2), ghost, 0, 0, 0.82);
  box(tier, paint(violet.pit, "matte"), [4.2, 2.36, 0.1], [0, 0, 0.8], 0.01, 1);
  for (let c = 0; c <= columns; c++) box(tier, dark, [0.05, high * rows + 0.1, 0.24], [(c - columns / 2) * wide, 0, 0.99], 0.01, 1);
  for (let r = 0; r <= rows; r++) box(tier, dark, [wide * columns + 0.1, 0.05, 0.24], [0, (r - rows / 2) * high, 0.989], 0.01, 1);
  for (const side of [-1, 1]) flutes(tier, shell, [1.3, 2.1, 7], [side * 2.23, 0, -0.42], (side * Math.PI) / 2);
  for (const x of [-1.34, 0, 1.34]) flutes(tier, shell, [1.24, 2.1, 7], [x, 0, -1.23], Math.PI);
  return tier;
}

/** Heights on a drawer's front: the label, and the pull below it. */
const [label, pull] = [0.084, -0.178];

function drawerParts() {
  const [w, h] = [wide - 0.042, high - 0.042];
  const front = crown(new RoundedBoxGeometry(w, h, 0.17, 3, 0.055), w, h, 0.14, 0.12).translate(0, 0, -0.085);
  const dome = Array.from({ length: 8 }, (_, i): [number, number] => [Math.cos((i * Math.PI) / 14), 0.08 + 0.92 * Math.sin((i * Math.PI) / 14)]);
  const holder = fuse([
    [sheet({ w: 0.5, h: 0.262, r: 0.05 }, [{ w: 0.422, h: 0.184, r: 0.025 }], 0.05, 0.018, 2, 4).translate(0, label, 0.014)],
    [lathe([[0.96, -0.05], [1.07, -0.05], [1.07, 0.03], ...dome], 16, -Math.PI / 2, Math.PI).scale(0.14, 0.082, 0.09).translate(0, pull, -0.002)],
    ...[-1, 1].map((side): [BufferGeometry] => [new RoundedBoxGeometry(0.03, 0.05, 1.5, 1, 0.01).translate(side * 0.352, -0.02, -0.92)]),
  ]);
  const card = crown(new PlaneGeometry(0.43, 0.215), 1, 1, 0, 0.3).translate(0, label, 0.006);
  const tray = fuse([
    [new BoxGeometry(wide - 0.054, high - 0.054, 0.045).translate(0, 0, -0.1525), violet.dusk],
    [new BoxGeometry(0.7, 0.03, 1.6).translate(0, -0.205, -0.95), violet.lilac],
    [new BoxGeometry(0.64, 0.02, 1.56).translate(0, 0, -0.95), violet.night],
    ...[-1, 1].flatMap((side): [BufferGeometry, number][] => [
      [new RoundedBoxGeometry(0.036, 0.38, 1.6, 1, 0.014).translate(side * 0.334, brim - 0.19, -0.95), violet.mist],
      [new PlaneGeometry(1.56, 0.17).rotateY((-side * Math.PI) / 2).translate(side * 0.3155, 0.07, -0.95), violet.dusk],
    ]),
  ]);
  const files = fuse(
    Array.from({ length: 9 }, (_, i) => [
      new BoxGeometry(0.55, 0.33, 0.018).rotateX(-0.14 + 0.04 * Math.sin(i * 7)).translate(0.01 * Math.sin(i * 5), -0.035, -0.29 - i * 0.085),
      i % 4 === 2 ? violet.lilac : hue.porcelain,
    ]),
  );
  const shade = mergeGeometries([new BoxGeometry(w - 0.05, h - 0.05, 0.12).translate(0, 0, -0.085), new BoxGeometry(0.66, 0.33, 1.55).translate(0, -0.03, -0.95)]);
  return { front, holder, card, tray, files, shade };
}

/** Distance between two blocks on the belt, and where the gates stand: always halfway between two of them at rest. */
const [stride, gate] = [0.475, 0.7125];

/** Blocks ride a belt through two gates and come out painted. */
function engine(parent: Object3D) {
  const shell = lacquer;
  const rubber = paint(hue.coal, "rubber");
  const h = 1.08;
  const tier = housing(parent, shell, h);
  const view = { w: 3.66, h: 0.62, r: 0.24, y: 0.01 };
  place(tier, sheet({ w: 4.4, h: h - 0.04, r: 0.18 }, [{ w: 4.2, h: 0.86, r: 0.05 }], 0.64, 0.02, 1), shell, 0, 0, 0.76);
  place(tier, crown(sheet({ w: 4.44, h, r: 0.2 }, [view], 0.16, 0.06, 5, 9), 1, 1, 0, 0.1), shell, 0, 0, 1.12);
  place(tier, sheet({ w: 4.38, h: h - 0.06, r: 0.18 }, [view], 0.7, 0.01, 1, 3), ghost, 0, 0, 0.82);

  const light = new MeshBasicMaterial({ vertexColors: true });
  const wall = place(tier, new PlaneGeometry(4.2, 0.86), light, 0, 0, 0.48);
  wall.geometry.setAttribute("color", new Float32BufferAttribute([0x8a63e6, 0x8a63e6, 0x2a1562, 0x2a1562].flatMap((tone) => new Color(tone).toArray()), 3));
  wall.name = "wall";

  box(tier, paint(violet.night, "rubber"), [4.18, 0.1, 0.44], [0, -0.24, 0.8], 0.05, 3);
  box(tier, metal, [4.18, 0.05, 0.03], [0, -0.215, 1.035], 0.012, 1);
  const ribs = new Group();
  ribs.position.set(0, -0.187, 0.8);
  tier.add(ribs);
  for (let i = -18; i <= 18; i++) place(ribs, new BoxGeometry(0.03, 0.02, 0.4), paint(violet.dusk, "matte"), i * 0.11);
  const scan = new MeshBasicMaterial();
  const portal = (reach: number, top: number, thick: number): Corner[] => [
    [-reach, -0.28, 0.01], [-reach, top, 0.2], [reach, top, 0.2], [reach, -0.28, 0.01],
    [reach - thick, -0.28, 0.01], [reach - thick, top - thick, 0.14], [thick - reach, top - thick, 0.14], [thick - reach, -0.28, 0.01],
  ];
  for (const x of [-gate, gate]) {
    place(tier, solid(trace(new Shape(), portal(0.27, 0.13, 0.065)), 0.13, 0.024, 3, 7), paint(violet.mist), x, 0.03, 0.8).rotation.y = Math.PI / 2;
    place(tier, solid(trace(new Shape(), portal(0.215, 0.075, 0.018)), 0.05, 0.005, 1, 7), scan, x, 0.03, 0.8).rotation.y = Math.PI / 2;
  }
  // The blocks come out of one hood and leave through the other.
  for (const side of [-1, 1]) {
    place(tier, sheet({ w: 0.42, h: 0.44, r: 0.09 }, [{ w: 0.32, h: 0.34, r: 0.05 }], 0.4, 0.024, 3, 5), paint(violet.mist), side * 1.86, -0.05, 0.8).rotation.y = Math.PI / 2;
    box(tier, paint(violet.pit, "matte"), [0.34, 0.36, 0.36], [side * 1.87, -0.03, 0.8], 0.01, 1);
  }
  const inside = { value: 0 };
  const blocks = many(tier, new RoundedBoxGeometry(0.25, 0.25, 0.25, 3, 0.06), patch(
    new MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.2 }),
    `diffuseColor.rgb = vAt.x < -${gate} ? vec3(.95, .88, .74) : vAt.x < ${gate} ? vec3(.6, .45, .97) : vec3(.33, .14, .86);
    totalEmissiveRadiance += diffuseColor.rgb * (.1 + .4 * max(vMood.y, 0.)) * inside;`,
    "vAt = (instanceMatrix * vec4(position, 1.)).xyz;\nvMood = vec3(0., normal.y, 0.);", "uniform float inside;", { inside },
  ), 8);
  for (const x of [-1.88, 1.88]) for (const z of [-0.88, 0.92]) {
    place(tier, new CylinderGeometry(0.2, 0.17, 0.14, 28), rubber, x, -0.59, z);
    cast(tier, [0.28, 0.16, 0.28], [x, -0.58, z]);
  }
  flutes(tier, shell, [3.9, 0.66, 22], [0, 0, -1.22], Math.PI);
  const outlet = port(tier, -2.22, -0.14, -0.62);
  outlet.rotation.z = Math.PI / 2;
  return { tier, outlet, ribs, blocks, inside, light, scan };
}

const watched = ["p", "done", "live", "open", "x", "y", "hover", "rush"] as const;
/** When each of the four opening drawers starts to slide, and how far it goes. */
const story = [[0.36, 0.95], [0.42, 1.0], [0.48, 1.1], [0.55, 1.35]];
const flips = [0.03, 0.34, 0.84];
/** Where the light of a search starts, above the first drawer, and where it rests, under the last one. */
const [above, under] = [-0.7, rows + 0.3];
/** What the console asks for when nobody picks a drawer: every sign that is on more than one. */
const pairs = [...Object.keys(shapes), "half"];
/** The drawers are numbered in this order: signs without a twin, signs with one, the half discs, the empty one. */
const rank = (sign: string) => (sign === "blank" ? 3 : sign === "half" ? 2 : pairs.includes(sign) ? 1 : 0);

export function catalog(): Prop {
  const group = new Group();
  const rig = new Group();
  group.add(rig);

  const cells = plan
    .flatMap((line, r) => line.map((glyph, c) => ({ glyph, c, r, x: (c - (columns - 1) / 2) * wide, y: ((rows - 1) / 2 - r) * high, turn: r + 0.14 * c })))
    .sort((a, b) => rank(a.glyph) - rank(b.glyph));
  const paired = cells.findIndex(({ glyph }) => rank(glyph));
  const vacant = cells.length - 1;
  const first = vacant - 3;
  const monitor = display();
  /** The drawer that has a rack of blocks rising right under it, if any: it stays shut while the rack is out. */
  const below = cells.map(({ c, r }) => cells.findIndex((cell, i) => i >= paired && i < vacant && cell.c === c && cell.r === r + 1));
  /** How far a tap pulls a drawer out. The one over the orange block stops short of it. */
  const reach = cells.map(({ c, r }) => (c === cells[vacant].c && r === cells[vacant].r - 1 ? 0.38 : 0.95));

  const top = deck(rig, monitor.map);
  const middle = cabinet(rig);
  const base = engine(rig);
  middle.position.y = -0.02;

  const mood = new InstancedBufferAttribute(new Float32Array(cells.length * 3), 3);
  cells.forEach((cell, i) => mood.setZ(i, names.indexOf(cell.glyph)));
  const parts = drawerParts();
  const near = (y: number, w: number, h: number) => `smoothstep(.055, 0., length(max(abs(vAt.xy - vec2(.01, ${y})) - vec2(${w}, ${h}), 0.)))`;
  const fronts = many(middle, parts.front, patch(
    new MeshPhysicalMaterial({ roughness: 0.46, clearcoat: 0.4, clearcoatRoughness: 0.3 }),
    `diffuseColor.rgb *= 1. - .45 * max(${near(label - 0.02, 0.235, 0.118)}, ${near(pull + 0.02, 0.125, 0.04)});
    vec2 off = vAt.xy - vec2(0., .06);
    totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .88, .68) * .95 * max(vMood.x, 0.) * exp(-6. * dot(off, off));`,
  ), cells.length);
  const shades = [0xd2c2ff, 0xc3aeff, 0xb39afc, 0xa388f6].map((tone) => new Color(tone));
  cells.forEach((cell, i) => fronts.setColorAt(i, shades[cell.r]));
  /** No light gets past the fronts: what is inside the cabinet stays dark. Only what lies in front of `rim` on a drawer is spared. */
  const sunk = (material: MeshPhysicalMaterial, rim = 1) =>
    patch(
      material,
      `diffuseColor.rgb *= mix(.08, 1., max(step(${rim.toFixed(1)}, vAt.z), smoothstep(1.16, 1.62, vMood.z)));`,
      "vMood = (instanceMatrix * vec4(position, 1.)).xyz;",
    );
  const holders = many(middle, parts.holder, sunk(metal.clone(), -0.1), cells.length);
  const cards = many(middle, parts.card, patch(
    new MeshPhysicalMaterial({ map: atlas(), roughness: 0.9 }),
    // The first glyph of the atlas is the one everybody was looking for: it wipes in with the tangerine.
    `vec2 at = vec2(vAt.x / .43, (vAt.y - ${label}) / .215) + .5;
    float hot = step(at.x, vMood.y * 1.01);
    float ink = texture2D(map, mix(vMapUv, (at + vec2(0., 3.)) / 4., hot)).r;
    diffuseColor.rgb = mix(mix(vec3(.97, .93, .9), vec3(.95, .055, .004), hot), mix(vec3(.1, .04, .26), vec3(.98, .93, .82), hot), ink) * (1. + vec3(1.2, 1.25, .8) * min(vMood.x, 0.) * (1. - hot));
    totalEmissiveRadiance += diffuseColor.rgb * (vec3(1.1, .84, .44) * max(vMood.x, 0.) * (1. - .7 * ink) + .3 * hot);`,
    "vMapUv = (uv + vec2(mod(mood.z, 4.), 3. - floor(mood.z / 4.))) / 4.;",
  ), cells.length);
  const painted = sunk(new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, specularColor: violet.lilac }));
  const trays = many(middle, parts.tray, painted, cells.length);
  const files = many(middle, parts.files, painted, paired);
  const shadows = many(middle, parts.shade, ghost, cells.length, true);
  for (const mesh of [holders, cards, trays, files, shadows]) mesh.instanceMatrix = fronts.instanceMatrix;
  for (const mesh of [fronts, cards]) mesh.geometry.setAttribute("mood", mood);

  /** Drawers with the same sign hold the same row of blocks. The half discs are lower, so they stand closer. */
  const glossy = sunk(new MeshPhysicalMaterial({ roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.16 }));
  const tones = [0xf4edff, 0xd2bfff, 0xae90f8, 0x8a66ea].map((tone) => new Color(tone));
  const stacks = pairs.map((sign) => {
    const owners = cells.flatMap(({ glyph }, i) => (glyph === sign ? [i] : []));
    const row = shapes[sign] ? { long: 3, gap: 0.21, tall: 0.46, small: 0.8 } : { long: 4, gap: 0.14, tall: 0.3, small: 0.62 };
    const shape = new Shape();
    shapes[sign]?.(shape);
    const mesh = many(middle, shapes[sign] ? solid(shape, 0.105, 0.03, 3, 16) : arch(0.29, 0.02, 0.105, 0.035), glossy, owners.length * row.long, true);
    for (let i = 0; i < mesh.count; i++) mesh.setColorAt(i, tones[Math.round(((i % row.long) * 3) / (row.long - 1))]);
    return { mesh, owners, ...row };
  });

  const racks = many(middle, new RoundedBoxGeometry(0.6, 0.1, 0.66, 2, 0.02).translate(0, brim - 0.115, -0.49), paint(violet.dusk), vacant - paired);

  const nest = new Group();
  middle.add(nest);
  place(nest, sheet({ w: 0.625, h: 0.7, r: 0.12 }, [{ w: 0.47, h: 0.47, r: 0.2 }], 0.1, 0.03, 4, 8), paint(violet.lilac), 0, brim - 0.07, -0.58).rotation.x = -Math.PI / 2;
  const chip = new Group();
  middle.add(chip);
  box(chip, paint(hue.tangerine, "gloss"), [0.55, 0.55, 0.55], [0, 0, 0], 0.11, 5);
  place(chip, sheet({ w: 0.45, h: 0.45, r: 0.1 }, [{ w: 0.38, h: 0.38, r: 0.07 }], 0.05, 0.012, 3, 9), paint(hue.tangerine, "gloss"), 0, 0, 0.264);
  place(chip, arch(0.145, 0, 0.05, 0.018), paint(hue.porcelain), 0, -0.065, 0.276);

  floor(base.tier, 5.4, -0.66, [[5.6, 3.4, 0, 0]]);
  bake(group);
  group.traverse((node) => {
    if (node instanceof Mesh && !(node instanceof InstancedMesh)) node.castShadow = node.material === ghost || node === top.plate || node.parent === chip;
  });

  const wake = new Spring(0, 0.9);
  const springs = cells.map(() => new Spring(0, 0.38, 0.62));
  const matrix = new Matrix4();
  const spin = new Quaternion();
  const angle = new Euler();
  const spot = new Vector3();
  const size = new Vector3(1, 1, 1);
  const plane = new Plane(new Vector3(0, 0, -1), face);
  const last: Partial<Cue> = {};

  /** What the taps are after: a sign, and the drawer that asked for it. The story itself is after the half disc. */
  let [sought, tapped] = ["half", -1];
  let sweep = under;
  /** How far the story has been told. A tap runs it to its end, at a pace that can still be followed. */
  let told = 0;
  let restless = true;
  const asked = cells.map(() => new Spring(0, 0.42, 0.62));
  const tucked = story.map(() => new Spring(0, 0.36, 0.7));
  const flash = new Float32Array(cells.length);
  /** The cabinet goes dim during a search, and stays a little dim around the pair it found. */
  const [hush, away] = [new Spring(0, 0.25), new Spring(0, 0.25)];
  /** The right knob, the blocks on the belt, and the orange block when it is tapped. */
  const [knob, belt, hop] = [new Spring(0, 0.5, 0.6), new Spring(0, 0.8), new Spring(0, 0.62, 0.22)];
  const taps = [...asked, ...tucked, hush, away, knob, belt, hop];
  const found = (i: number) => cells[i].glyph === sought && (i === tapped || sweep > cells[i].turn);

  const eye = new Vector3();
  fronts.onBeforeRender = (_renderer, _scene, camera) => eye.setFromMatrixPosition(camera.matrixWorld);
  /** The first drawer on the way from the eye to a point on the object, or -1. */
  function struck(at: Spot) {
    const scale = group.matrixWorld.getMaxScaleOnAxis() * 3.48;
    const way = new Vector3().setFromMatrixPosition(group.matrixWorld).add(spot.set(at.x * scale, at.y * scale, 0));
    const from = eye.clone().applyMatrix4(matrix.copy(middle.matrixWorld).invert());
    way.applyMatrix4(matrix).sub(from);
    if (from.z < face) return -1;
    for (let z = face + 1.6; z > face - 0.1; z -= 0.02) {
      const t = (z - from.z) / way.z;
      const [x, y] = [from.x + way.x * t, from.y + way.y * t];
      const i = cells.findIndex((cell, k) => {
        const back = fronts.instanceMatrix.array[k * 16 + 14] - z;
        const aside = Math.abs(x - cell.x);
        // Behind the front, what the drawer holds stands out of it.
        const top = back < 0.2 ? high / 2 : aside > 0.31 || back > 0.88 || k < paired ? brim : 0.6;
        return back >= 0 && aside < wide / 2 && y > cell.y - high / 2 && y < cell.y + top;
      });
      if (i >= 0) return i;
    }
    return -1;
  }

  const landing = new Vector3(cells[vacant].x, cells[vacant].y + 0.37, face + story[3][1] - 0.58);
  const flight = new CatmullRomCurve3([
    new Vector3(hatch, 1.57, -0.42),
    new Vector3(hatch, 2.05, -0.42),
    new Vector3(hatch, 2.48, -0.42),
    new Vector3(hatch + 0.03, 2.7, -0.2),
    new Vector3(hatch + 0.1, 2.7, 0.45),
    new Vector3(-0.05, 2.35, 1.4),
    landing.clone().add(new Vector3(0, 0.7, 0.08)),
    landing,
  ]);

  function pose(mesh: InstancedMesh, i: number, x: number, y: number, z: number, rx: number, rz: number, scale = 1) {
    mesh.setMatrixAt(i, matrix.compose(spot.set(x, y, z), spin.setFromEuler(angle.set(rx, 0, rz)), size.set(scale, scale, 1)));
  }

  return {
    group,
    socket: top.socket,
    outlet: base.outlet,
    tap(at) {
      const i = at ? struck(at) : -1;
      if (i < 0) sought = pairs[(pairs.indexOf(sought) + 1) % pairs.length];
      else {
        springs[i].velocity = -2;
        if (i === vacant) hop.velocity = 5;
        // Tapped again, a drawer goes back in and the search is for the half disc once more.
        sought = i === vacant || (i < first && asked[i].target) ? "half" : cells[i].glyph;
      }
      tapped = i;
      sweep = above;
      restless = true;
      return true;
    },
    update(cue) {
      const { open, hover, rush, dt } = cue;
      // Shown for the first time already plugged in, it is simply awake: there is nothing to replay.
      if (last.live === undefined) wake.jump(cue.live > 0.5 ? 1 : 0);
      if (last.done && !cue.done) {
        [sought, tapped, sweep] = ["half", -1, under];
        for (const spring of taps) spring.jump(0);
        flash.fill(0);
      }
      let changed = false;
      for (let i = 0; i < watched.length; i++) {
        if (last[watched[i]] === cue[watched[i]]) continue;
        last[watched[i]] = cue[watched[i]];
        changed = true;
      }
      wake.target = cue.live > 0.5 ? 1 : 0;
      if (!changed && !restless && wake.resting) return false;
      let moving = !wake.resting;
      if (moving) wake.step(dt);
      told = cue.done ? Math.min(cue.p, told + dt / 1.2) : cue.p;
      const p = told;
      if (sweep < under) {
        sweep = Math.min(under, sweep + dt * 7.5);
        // Nobody has made one like it yet, so the belt makes it.
        if (sweep === under && cells.filter(({ glyph }) => glyph === sought).length === 1) belt.target++;
      }
      hush.target = sweep < under ? 1 : 0;
      away.target = sought === "half" ? 0 : 1;
      knob.target = names.indexOf(sought) * 0.33;
      for (const spring of taps) if (!spring.resting) spring.step(dt);
      const on = clamp(wake.value);
      // The plug may arrive late in the story: the drawers open first, and only then the block sets off.
      const ready = beat(on, 0, 0.6);
      const done = beat(on, 0.985, 1);

      rig.scale.setScalar(mix(1.12, 0.9, open));
      rig.position.set(-0.16 * (1 - open), mix(0.14, 0.1, open), 0);
      top.tier.position.y = 1.28 + 0.8 * open;
      base.tier.position.y = -1.86 - 0.8 * open;
      const aimed = hover > 0.001 && sight(group, cue.x, cue.y, plane, spot);
      const aimX = spot.x;
      const aimY = spot.y - middle.position.y;

      const scan = mix(above, under, beat(p, 0.05, 0.35));
      const beam = beat(p, 0.04, 0.07) * (1 - beat(p, 0.33, 0.37)) * on;
      const dim = mix(0.32 * beat(p, 0.34, 0.5) - 0.42 * beat(p, 0.02, 0.08), -0.42, Math.max(hush.value, 0.6 * away.value)) * on;
      const flown = Math.min(beat(p, 0.6, 0.84), beat(on, 0.6, 0.985));
      const settled = beat(p, 0.84, 0.93) * done;
      const placed = beat(p, 0.85, 0.9) * done;
      const jolt = 0.06 * Math.sin(settled * Math.PI * 2) * (1 - settled);

      const raised = (match: number) => ready * easeInOut(beat(p, story[match][0], story[match][0] + 0.13)) * Math.abs(1 - tucked[match].value);

      let searched = 0;
      for (let i = 0; i < cells.length; i++) {
        const { c, r, x, y, turn } = cells[i];
        const match = i - first;
        const spring = springs[i];
        const free = below[i] < 0 ? 1 : 1 - clamp(below[i] < first ? ready * asked[below[i]].value : raised(below[i] - first));
        if (match < 0) asked[i].target = found(i) ? 1 : 0;
        else if (i < vacant) tucked[match].target = found(i) ? 0 : 1;
        spring.target = (aimed ? 0.22 * hover * Math.exp(-((x - aimX) ** 2 + (y - aimY) ** 2) / 0.8) * free : 0) * (match < 0 ? 1 : 0.5) - (match < 0 ? 0 : rush * 0.012);
        if (!spring.resting) {
          spring.step(dt);
          moving = true;
        }
        if (Math.min(scan, sweep) > turn) searched++;
        flash[i] = Math.max(sweep < under ? Math.exp(-(((sweep - turn) / 0.42) ** 2)) : 0, flash[i] - dt * 5);
        if (flash[i]) moving = true;
        const glow = Math.max(beam * Math.exp(-(((scan - turn) / 0.42) ** 2)), flash[i] * on);
        const kept = match < 0 ? on * asked[i].value : i < vacant ? on * beat(scan, turn, turn + 0.3) * (1 - tucked[match].value) : 0;
        const shiver = r === 1 ? 0.12 * Math.sin(Math.PI * beat(on, 0.45 + c * 0.06, 0.75 + c * 0.06)) : 0;
        // A drawer shut too fast bounces off its stop.
        const pulled = match < 0 ? reach[i] * ready * free * Math.abs(asked[i].value) : story[match][1] * raised(match);
        const drawn = Math.max(pulled, open * (0.08 + 0.06 * (c + r)) * free);
        const z = face + drawn + spring.value + shiver + glow * 0.1 + (i === vacant ? jolt : 0);
        mood.setXY(i, mix(dim, 1, Math.max(glow, kept, 1.8 * spring.value * on)), i === vacant ? placed : 0);
        fronts.setMatrixAt(i, matrix.makeTranslation(x, y, z));
        if (i === vacant) nest.position.set(x, y, z);
        else if (i >= paired) racks.setMatrixAt(i - paired, matrix);
      }
      mood.needsUpdate = fronts.instanceMatrix.needsUpdate = racks.instanceMatrix.needsUpdate = true;
      for (const { mesh, owners, long, gap, tall, small } of stacks) {
        // Nothing to draw while their drawers are shut.
        mesh.count = 0;
        owners.forEach((i, n) => {
          const { x, y } = cells[i];
          const z = fronts.instanceMatrix.array[i * 16 + 14];
          // The other signs only show their blocks to whoever asked for them.
          const out = i < first ? Math.min(z - face, Math.abs(asked[i].value)) : z - face;
          if (out > 0.05) mesh.count = owners.length * long;
          for (let k = 0; k < long; k++) {
            const back = 0.27 + k * gap;
            const wider = mix(small, 1.04, k / (long - 1));
            const lift = tall * wider * (easeOut(beat(out, back + 0.05, back + 0.35)) - 1);
            pose(mesh, n * long + k, x, y + brim - 0.045 + lift, z - back, -0.16, 0, wider);
          }
        });
        mesh.instanceMatrix.needsUpdate = true;
      }

      chip.visible = flown > 0;
      flight.getPointAt(flown < 0.5 ? 0.5 - (1 - flown * 2) ** 1.6 / 2 : 0.5 + (flown * 2 - 1) ** 1.6 / 2, chip.position);
      const roll = easeInOut(beat(flown, 0.25, 0.95));
      // Straight up out of the shaft, from as high as the console has risen when it is taken apart, and down with the drawer.
      chip.position.y += 0.8 * open * (1 - easeInOut(beat(flown, 0.45, 0.95))) + 0.09 * Math.abs(Math.sin(settled * Math.PI * 2)) * (1 - settled) ** 1.5 + Math.abs(hop.value) * settled;
      chip.position.z = Math.max(-0.42, chip.position.z) + (nest.position.z - face - story[3][1]) * roll;
      chip.rotation.set(mix(-Math.PI / 2, -0.2, roll), -0.3 * roll, 0.3 * Math.sin(roll * Math.PI));

      monitor.draw(searched, sought);
      top.glass.emissiveIntensity = 1.15 * beat(on, 0.35, 0.8);
      top.tube.emissiveIntensity = 0.45 * beat(on, 0.2, 0.9) + 0.9 * Math.max(beam, hush.value * on);
      base.light.color.setScalar(mix(0.12, 1, beat(on, 0.2, 0.9)));
      base.inside.value = beat(on, 0.2, 0.9);
      for (let i = 0; i < 8; i++) {
        top.lit.value[i] = beat(on, i * 0.07, i * 0.07 + 0.2) * (Math.min(p, beat(sweep, above, under)) * 8 > i ? 1 : 0.55);
      }
      for (let i = 0; i < 3; i++) pose(top.levers, i, switches[i], 0.02, 0.055, mix(0.26, -0.46, easeInOut(beat(p, flips[i], flips[i] + 0.02))), 0);
      pose(top.knobs, 0, dials[0], 0.02, 0, 0, 2.2 - beat(p, 0.05, 0.35) * 4.4);
      pose(top.knobs, 1, dials[1], 0.02, 0, 0, 0.8 - p * 2.4 + knob.value);
      top.levers.instanceMatrix.needsUpdate = top.knobs.instanceMatrix.needsUpdate = true;

      const travel = (p * 7 + belt.value) * stride + rush * 0.02;
      base.ribs.position.x = travel % 0.11;
      // The gates light up while a block is inside.
      const warm = beat(on, 0.4, 0.9) * (0.8 + 0.8 * Math.sin((travel / stride) * Math.PI) ** 8);
      base.scan.color.setRGB(0.06 + 1.1 * warm, 0.04 + 0.86 * warm, 0.12 + 0.46 * warm);
      for (let i = 0; i < 8; i++) base.blocks.setMatrixAt(i, matrix.makeTranslation(((i * stride + travel + 8 * stride) % (8 * stride)) - 4 * stride, -0.052, 0.8));
      base.blocks.instanceMatrix.needsUpdate = true;
      restless = moving || told < cue.p || sweep < under || taps.some((spring) => !spring.resting);
      return restless;
    },
  };
}
