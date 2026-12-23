import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CustomBlending,
  CylinderGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  type Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  NoColorSpace,
  Object3D,
  OneFactor,
  OneMinusSrcAlphaFactor,
  Plane,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { brush, type Corner, cut, disc, floppy, moulding, satin } from "./floppy";
import { bake, beat, box, clamp, easeInOut, easeOut, floor, hue, mix, paint, place, sight, Spring, texture } from "./kit";
import type { Cue, Locale, Prop } from "./prop";

type Spot = [x: number, y: number, z: number];

/** Where the floor is once the sheet is out; every other height is measured from it. */
const foot = -2.52;
/** The sheet: its centre, half its width, and the distance between two folds. */
const middle = 0.74;
const half = 1.59;
const form = 1.28;
/** Blank paper showing before the first line, and how the rest is fed. Two lines make one band. */
const lip = 0.88;
const pitch = 0.16;
const lines = 28;
const full = lip + lines * pitch;
/** The sheet grows up to here. By then its torn end is out of sight behind the machine, and the print runs on over it. */
const longest = 8.9;
const platen = { y: 1.34, z: -0.08, r: 0.27 };
const pins = 8;
const holes = (2 * Math.PI * platen.r) / pins;

const shell = paint(0xb4c2da);
const blue = paint(0x4f78c6);
const deep = paint(0x26437f);
const navy = paint(0x223d78, "matte");
const jet = paint(0x1f2636);
const dark = paint(0x10172b, "matte");
const rubber = paint(0x161b2a, "rubber");
const steel = paint(hue.steel, "metal");
const cream = paint(hue.porcelain);
const sheets = paint(0xf6f6f4, "paper");

/** The report comes with three names. Each tap strikes out the last one and adds another, and then the days of the week go by on their own. */
const names: Record<Locale, string[]> = {
  pt: [
    ...["", "_v2", "_AGORA_VAI", "_ESSE_SIM", "_ESSE_SIM_2", "_corrigido", "_igual_v2", "_PODE_IR"].map((take) => `relatorio_final${take}.xls`),
    ...["segunda", "terca", "quarta", "quinta", "sexta"].map((day) => `relatorio_${day}.xls`),
  ],
  en: [
    ...["", "_v2", "_FOR_REAL", "_THIS_ONE", "_THIS_ONE_2", "_fixed", "_same_as_v2", "_GO"].map((take) => `report_final${take}.xls`),
    ...["monday", "tuesday", "wednesday", "thursday", "friday"].map((day) => `report_${day}.xls`),
  ],
};
/** The line each name starts on: always on a white band, and never across a fold. */
const starts = [4, 6, 8, 28, 30, 32, 36, 38, 44, 46, 48, 52, 54];
/** Taps until a version stands, and its place in the list. Nobody strikes that one out. */
const tries = 5;
const agreed = tries + 2;
/** Every tap after that prints a week. It takes two whole forms, so from this line on the same ink comes round again. */
const week = { from: 40, lines: 16 };
const down = (line: number) => lip + line * pitch;
/** The last line there is to print after so many taps. */
const stop = (taps: number) => (taps > tries ? week.from + (taps - tries) * week.lines : taps ? starts[taps + 2] + 2 : lines);

/** Dots across the printed part of the sheet, which is 2.8 units wide, and dots per unit down it. */
const [across, dense] = [228, 81.25];
const rows = Math.ceil((down(stop(tries + 1)) - form) * dense);
const row = (distance: number) => Math.round((distance - form) * dense);

type Dots = [x: number, y: number][];

/** Red holds black ink, green tangerine, blue the chart and the lines that strike names out; the shader mixes them onto the paper. */
function report(ctx: CanvasRenderingContext2D, locale: Locale) {
  const { width, height } = ctx.canvas;
  const [w, h] = [width / across, height / rows];
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = "lighter";
  const stamp = (color: string, dots: Dots, size = 0.62) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [x, y] of dots) {
      ctx.moveTo((x + 0.5 + size) * w, (y + 0.5) * h);
      ctx.ellipse((x + 0.5) * w, (y + 0.5) * h, size * w, size * h, 0, 0, 7);
    }
    ctx.fill();
  };
  const dash = (x: number, y: number, long: number, thick = 1): Dots =>
    Array.from({ length: long * thick }, (_, i) => [x + (i % long), y + Math.floor(i / long)]);

  // The names are set small once, and every pixel that took ink becomes a dot.
  const small = document.createElement("canvas");
  small.width = across;
  small.height = 22;
  const pen = small.getContext("2d", { willReadFrequently: true })!;
  pen.font = "600 14px 'DM Sans Variable', sans-serif";
  names[locale].forEach((name, n) => {
    pen.clearRect(0, 0, across, 22);
    let x = 3;
    for (const letter of name) {
      pen.fillText(letter, x, 15);
      x += Math.round(pen.measureText(letter).width) + (letter === "." ? 1 : 0);
    }
    const { data } = pen.getImageData(0, 0, across, 22);
    const top = row(down(starts[n])) - 3;
    const dots: Dots = [];
    for (let i = 0; i < across * 22; i++) if (data[i * 4 + 3] > 118) dots.push([i % across, top + Math.floor(i / across)]);
    stamp("#ff0000", dots);
    if (n < agreed) stamp("#0000ff", dash(1, top + 11, x + 1));
    if (n === 2 || n === agreed) for (const y of [21, 25]) stamp("#00ff00", dash(2, top + y, x - 2, 2));
  });

  [0.34, 0.5, 0.42, 0.63, 0.55, 0.78, 0.7, 1].forEach((level, bar) => {
    const [left, bottom] = [4 + bar * 28.6, row(3.64)];
    for (let y = 0; y < Math.round(level * 36); y++) stamp("#0000ff", Array.from({ length: 9 }, (_, i) => [left + i * 2, bottom - y * 2]), 0.95);
  });
  stamp("#ff0000", dash(3, row(3.64) + 4, across - 6));
  [30, 46, 24, 38].forEach((long, i) => {
    for (const [x, wide] of [[3, long], [96, 24], [146, 18], [197, 28]]) stamp("#c80000", dash(x, row(3.95 + i * 0.12), wide, 3));
  });
  stamp("#ff0000", [...dash(3, row(4.42), across - 6), ...dash(3, row(4.49), 44, 5), ...dash(179, row(4.49), 46, 5)]);
}

/** A grid of points that can be rewritten every frame; its normals follow from the neighbours. */
function weave(rows: number, cols: number) {
  const stride = cols + 1;
  const geometry = new BufferGeometry();
  for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]] as const)
    geometry.setAttribute(name, new BufferAttribute(new Float32Array((rows + 1) * stride * size), size).setUsage(DynamicDrawUsage));
  const index: number[] = [];
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const a = i * stride + j;
      index.push(a, a + 1, a + stride, a + stride, a + 1, a + stride + 1);
    }
  geometry.setIndex(index);
  const { position, normal } = geometry.attributes as Record<string, BufferAttribute>;
  const [p, n] = [position.array, normal.array];
  return {
    geometry,
    points: p,
    settle() {
      for (let i = 0; i <= rows; i++)
        for (let j = 0; j <= cols; j++) {
          const west = (i * stride + Math.max(0, j - 1)) * 3;
          const east = (i * stride + Math.min(cols, j + 1)) * 3;
          const south = (Math.max(0, i - 1) * stride + j) * 3;
          const north = (Math.min(rows, i + 1) * stride + j) * 3;
          const ux = p[east] - p[west];
          const uy = p[east + 1] - p[west + 1];
          const uz = p[east + 2] - p[west + 2];
          const vx = p[north] - p[south];
          const vy = p[north + 1] - p[south + 1];
          const vz = p[north + 2] - p[south + 2];
          const x = uy * vz - uz * vy;
          const y = uz * vx - ux * vz;
          const z = ux * vy - uy * vx;
          const length = Math.hypot(x, y, z) || 1;
          const k = (i * stride + j) * 3;
          n[k] = x / length;
          n[k + 1] = y / length;
          n[k + 2] = z / length;
        }
      position.needsUpdate = normal.needsUpdate = true;
    },
  };
}

/** Bands, folds, holes and ink all follow from two numbers: how far a point is from the centre line and from the torn edge. */
function stationery() {
  const print = texture(1024, Math.round(rows * 3.28), () => {});
  print.colorSpace = NoColorSpace;
  const uniforms = {
    ink: { value: print },
    /** Length of paper in front of the platen, and how much more has gone past its end. */
    reach: { value: 0 },
    slip: { value: 0 },
    /** The line being printed, how far across the head is, and which way it runs. */
    pass: { value: new Vector3() },
    /** Names above `x` are struck out, the one that ends there only as far across as `y`. */
    slash: { value: new Vector2() },
    /** Around `x` the bars of the chart grow by the share `y`. */
    tug: { value: new Vector2() },
    shades: { value: [0x7fb2ee, hue.ink, hue.tangerine, 0x2f5fb8].map((color) => new Color(color)) },
  };
  // The stage sends the textures it finds on a material to the graphics card ahead of time.
  const paper = Object.assign(new MeshPhysicalMaterial({ color: 0xf3f5f8, roughness: 0.96, envMapIntensity: 0.92, side: DoubleSide, alphaTest: 0.5, alphaToCoverage: true }), { print });
  paper.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float reach;\nuniform float slip;\nvarying vec2 spot;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nspot = vec2(position.x - ${middle}, slip + reach * uv.x + uv.y);`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D ink;\nuniform float reach;\nuniform float slip;\nuniform vec3 pass;\nuniform vec2 slash;\nuniform vec2 tug;\nuniform vec3 shades[4];\nvarying vec2 spot;")
      .replace(
        "#include <map_fragment>",
        `float side = abs(spot.x);
        float soft = fwidth(spot.y) + 1e-5;
        float page = smoothstep(1.4, 1.39, side);
        float band = abs(fract(spot.y / ${2 * pitch}) - .5) * ${2 * pitch} - ${pitch / 2};
        diffuseColor.rgb = mix(diffuseColor.rgb, shades[0], page * (.27 * smoothstep(soft, -soft, band) + .2 * smoothstep(.006 + soft, .006 - soft, abs(band))));
        float fold = (fract(spot.y / ${form} + .5) - .5) * ${form};
        float cuts = step(.35, fract(spot.x / .045)) * smoothstep(.006 + soft, .006 - soft, abs(fold));
        cuts = max(cuts, step(.35, fract(spot.y / .045)) * smoothstep(.012, .004, abs(side - 1.4)));
        diffuseColor.rgb *= 1. - .3 * cuts + .05 * sign(fold) * exp(-abs(fold) * 18.);
        float left = reach + slip - spot.y;
        diffuseColor.rgb *= 1. - .4 * exp(-abs(left - .55) * 9.);

        float bar = floor((spot.x + 1.4) / .351) * .351 - 1.22 - tug.x;
        float grown = spot.y > 2.6 && spot.y < 3.64 ? 1. + tug.y * exp(-bar * bar * 5.) : 1.;
        vec2 at = vec2(spot.x / 2.8 + .5, 1. - (3.64 - (3.64 - spot.y) / grown - ${form}) / ${rows / dense});
        float weeks = floor(max(0., spot.y - ${down(week.from)}) / ${week.lines * pitch});
        vec3 dots = page * textureGrad(ink, at + vec2(0., weeks * ${(week.lines * pitch * dense) / rows}), dFdx(at), dFdy(at)).rgb;
        float line = floor((spot.y - ${lip}) / ${pitch});
        dots *= line < pass.x ? 1. : line > pass.x ? 0. : step(0., (pass.y - spot.x) * pass.z);
        if (spot.y < 2.6 || spot.y > ${full}) {
          float struck = spot.y < slash.x - .3 ? 1. : spot.y < slash.x ? step(spot.x, slash.y) : 0.;
          dots = vec3(max(dots.r * (1. - .2 * struck), dots.b * struck), dots.g, 0.);
        }
        if (!gl_FrontFacing) dots *= .1;
        diffuseColor.rgb = mix(diffuseColor.rgb, shades[3], dots.b);
        diffuseColor.rgb = mix(diffuseColor.rgb, shades[1], dots.r * .96);
        diffuseColor.rgb = mix(diffuseColor.rgb, shades[2], dots.g);
        totalEmissiveRadiance += diffuseColor.rgb * .4 * step(0., left) * smoothstep(.5, .3, left);

        float hole = length(vec2(side - 1.5, (fract(spot.y / ${holes}) - .5) * ${holes}));
        diffuseColor.a = smoothstep(.042 - fwidth(hole), .042 + fwidth(hole), hole);`,
      );
  };
  return {
    paper,
    uniforms,
    write(locale: Locale) {
      report((print.image as HTMLCanvasElement).getContext("2d")!, locale);
      print.needsUpdate = true;
    },
  };
}

/** What bends the sheet: how much of it has come out, scroll speed, the pointer, and a pile that has sunk. */
type Air = { fed: number; whip: number; sway: number; twist: number; dent: number; x: number; y: number; sunk: number };

/** Continuous paper: off the pile, under the platen, up past the head and over in a curl. */
function sheet(parent: Object3D) {
  const [behind, ahead, cols] = [44, 84, 14];
  const cloth = weave(behind + ahead, cols);
  const feed = new CatmullRomCurve3(
    [[-1.7, 0.45], [-2.4, 0.46], [-2.78, 0.6], [-2.72, 0.98], [-2.2, 1.12], [-1.42, 1.08], [-0.6, 1.05], [-0.08, 1.06], [0.118, 1.142], [0.2, 1.34]].map(([z, y]) => new Vector3(0, y, z)),
    false,
    "centripetal",
  );
  const length = feed.getLength();
  const path = feed.getSpacedPoints(behind);
  /** Rows sit closer together towards the free end, where the curl is tight. */
  const share = (i: number) => 1 - (1 - (i - behind) / ahead) ** 1.35;
  const { uv } = cloth.geometry.attributes;
  for (let i = 0; i <= behind + ahead; i++)
    for (let j = 0; j <= cols; j++)
      uv.setXY(i * (cols + 1) + j, i < behind ? 1 : 1 - share(i), i < behind ? length * (1 - i / behind) : 0);

  const { paper, uniforms, write } = stationery();
  const mesh = place(parent, cloth.geometry, paper);
  mesh.name = "sheet";
  mesh.frustumCulled = false;

  const p = cloth.points;
  const [y, z] = [new Float32Array(cols + 1), new Float32Array(cols + 1)];
  return {
    pass: uniforms.pass.value,
    slash: uniforms.slash.value,
    tug: uniforms.tug.value,
    write,
    set(air: Air) {
      const reach = Math.min(air.fed, longest);
      uniforms.reach.value = reach;
      uniforms.slip.value = air.fed - reach;
      const curl = mix(0.35, 3.8, beat(reach, 0.4, full) ** 1.2) * (1 + 0.7 * air.whip);
      // A sheet that goes on growing no longer curls up at its end: it bends over at the top and falls down the back.
      const over = easeInOut(beat(reach, full, full + 0.9));
      let k = 0;
      let s = 0;
      for (let i = 0; i <= behind + ahead; i++) {
        const out = i > behind;
        const next = out ? reach * share(i) : 0;
        const at = (s + next) / 2;
        // Each form keeps a little of the zigzag it had in the pile.
        const fold = Math.sin((Math.PI * (air.fed - at)) / form);
        const lean = 0.13 * beat(at, 0, 0.9) - 0.08 * beat(at, 0.4, 1) * (fold / Math.hypot(fold, 0.12)) + (air.sway + air.whip) * beat(at, 0, full) ** 1.6;
        const end = Math.exp(-(((reach - at) / 0.86) ** 1.5));
        const roll = mix(curl * end, 2.6 * easeInOut(beat(at, 3.5, 5.2)) + 0.35 * end, over);
        const free = beat(next, 0.5, 1.6);
        const high = beat(next, 0, full) ** 1.5;
        const wave = 0.38 * air.whip * free * Math.cos((Math.PI * (air.fed - next)) / form);
        for (let j = 0; j <= cols; j++) {
          const u = (j / cols) * 2 - 1;
          const angle = out ? lean + roll * (1 + 0.05 * u) : 0;
          if (out) {
            y[j] += Math.cos(angle) * (next - s);
            z[j] -= Math.sin(angle) * (next - s);
          } else {
            y[j] = path[i].y - air.sunk * (1 - i / behind) ** 2;
            z[j] = path[i].z;
          }
          const x = middle + u * half;
          const near = Math.exp(-((x - air.x) ** 2 / 1.1 + (y[j] - air.y) ** 2 / 1.5));
          const push = wave + 0.09 * free * (u * u - 1) * (1 - high) + high * air.twist * u - free * air.dent * near;
          p[k++] = x;
          p[k++] = y[j] + Math.sin(angle) * push;
          // Past the bend the sheet faces the other way, and there it has to give the same way as the front.
          p[k++] = z[j] + Math.abs(Math.cos(angle)) * push;
        }
        s = next;
      }
      cloth.settle();
    },
  };
}

const quarter = Math.PI / 2;

const mirror = (corners: Corner[]) => corners.map(([z, y, r]): Corner => [-z, y, r]).reverse();

/** A side profile, z forward and y up, pushed out along X. */
const beam = (parent: Object3D, material: MeshPhysicalMaterial, corners: Corner[], width: number, x: number, bevel: number, holes: Corner[][] = []) =>
  place(parent, moulding(mirror(corners), holes.map(mirror), width, bevel).rotateY(quarter), material, x);

/** A cylinder lying along X. */
function rod(parent: Object3D, material: MeshPhysicalMaterial, r: number, long: number, at: Spot, sides = 24) {
  const mesh = place(parent, new CylinderGeometry(r, r, long, sides), material, ...at);
  mesh.rotation.z = quarter;
  return mesh;
}

const slots = (count: number, gap: number, w: number, h: number) =>
  Array.from({ length: count }, (_, i) => cut((i - (count - 1) / 2) * gap, 0, w, h, w / 2));

/** A thin panel with slots all the way through and shadow behind them. */
function grille(parent: Object3D, [w, h]: [number, number], openings: Corner[][], at: Spot, turn: [number, number]) {
  const panel = place(parent, moulding(cut(0, 0, w, h, 0.05), openings, 0.05, 0.012, 2, 3), blue, ...at);
  const shade = box(parent, dark, [w - 0.04, h - 0.04, 0.02], at, 0.005, 1);
  for (const mesh of [panel, shade]) mesh.rotation.set(turn[0], turn[1], 0);
}

/** `side` is the X direction the head faces, or 0 for the back. */
function screw(parent: Object3D, [x, y, z]: Spot, side: number) {
  const cap = place(parent, new CylinderGeometry(0.045, 0.055, 0.03, 20), satin, x, y, z);
  const groove = box(parent, dark, [0.07, 0.01, 0.014], [x + side * 0.016, y, side ? z : z - 0.016], 0.004, 1);
  for (const mesh of [cap, groove]) mesh.rotation.set(side ? 0 : -quarter, 0, -side * quarter);
}

/** The slope that carries the window and the buttons. */
const tilt = 0.609;
const slope = (z: number) => 1.9 - (z - 0.28) * Math.tan(tilt);
function onSlope(mesh: Mesh, z: number, lift: number, flat = false) {
  mesh.position.y = slope(z) + lift * Math.cos(tilt);
  mesh.position.z = z + lift * Math.sin(tilt);
  mesh.rotation.x = flat ? tilt - quarter : tilt;
  return mesh;
}

/** The slot the disk stands in. */
const berth = -1.68;

function chassis(base: Object3D, body: Object3D) {
  box(base, deep, [5.28, 0.34, 2.78], [0, 0.23, 0], 0.1, 4);
  for (const x of [-2.2, 2.2]) for (const z of [-1, 1]) place(base, new CylinderGeometry(0.17, 0.15, 0.08, 24), rubber, x, 0.04, z);
  for (let i = 0; i < 12; i++) box(base, sheets, [half * 2, 0.034, form], [middle + (i % 3) * 0.008, 0.02 + i * 0.036, -2.24 + (i % 2) * 0.012], 0.015, 1);

  const ribs = [0.52, 0.61, 0.7].flatMap((y): Corner[] => [[1.44, y - 0.018, 0.004], [1.38, y - 0.014, 0.004], [1.38, y + 0.014, 0.004], [1.44, y + 0.018, 0.004]]);
  beam(body, blue, [[1.44, 0.38, 0.12], ...ribs, [1.44, 0.88, 0.1], [-0.46, 0.88, 0.02], [-0.46, 1.9, 0.12], [-1.44, 1.88, 0.3], [-1.44, 0.38, 0.12]], 4.96, -0.035, 0.02);
  beam(body, blue, [[-0.7, 1.885, 0.01], [0.04, 1.885, 0.07], [0.04, 1.73, 0.05], [-0.7, 1.73, 0.01]], 3.28, middle, 0.02);
  grille(body, [3.0, 0.5], slots(24, 0.12, 0.05, 0.36), [middle, 1.892, -0.78], [-quarter, 0]);
  grille(body, [3.66, 0.3], [cut(0, 0, 3.4, 0.13, 0.05)], [0.6, 1.09, -1.435], [0, Math.PI]);

  // The two cheeks stand proud of everything between them; the right one holds the knob's well and the vents.
  const cheek: Corner[] = [[1.5, 0.38, 0.14], [1.5, slope(1.5) + 0.075, 0.2], [0.3, 1.965, 0.24], [-1.5, 1.965, 0.34], [-1.5, 0.38, 0.14]];
  const vent = (by: number): Corner[] => [[1.25 + by, 0.63 - by, 0.08], [1.25 + by, slope(1.25) - 0.25 + by, 0.08], [0.6 - by, slope(0.6) - 0.25 + by, 0.08], [0.6 - by, 0.63 - by, 0.08]];
  beam(body, blue, cheek, 0.28, -2.61, 0.09);
  beam(body, blue, cheek, 0.35, 2.575, 0.09, [vent(0), disc(platen.z, platen.y, 0.42)]);
  const louvres = Array.from({ length: 6 }, (_, i) => {
    const [z, foot, top] = [0.675 + i * 0.1, 0.69, slope(0.675 + i * 0.1) - 0.33];
    return cut(z, (foot + top) / 2, 0.046, top - foot, 0.022);
  });
  beam(body, blue, vent(0.03), 0.06, 2.63, 0.012, louvres);
  beam(body, dark, vent(0.03), 0.02, 2.58, 0.004);
  rod(body, deep, 0.44, 0.04, [2.62, platen.y, platen.z], 40);
  for (const side of [-1, 1]) for (const z of [-0.62, 1.2]) screw(body, [side * 2.755, 0.52, z], side);
}

/** Printer port, mains inlet and rating plate. */
function backside(body: Object3D) {
  const mount = (material: MeshPhysicalMaterial, outline: Corner[], hollow: Corner[][], x: number, y: number, thick: number) =>
    place(body, moulding(outline, hollow, thick, 0.012, 2, 3), material, x, y, -1.44);
  mount(steel, [[-0.56, 0.13, 0.05], [-0.5, -0.13, 0.05], [0.5, -0.13, 0.05], [0.56, 0.13, 0.05]], [cut(0, 0, 0.94, 0.17, 0.04)], -1.85, 1.32, 0.16);
  mount(jet, cut(0, 0, 0.96, 0.19, 0.03), [cut(0, 0, 0.8, 0.05, 0.02)], -1.85, 1.32, 0.12);
  mount(jet, [[-0.2, -0.16, 0.03], [0.2, -0.16, 0.03], [0.2, 0.1, 0.03], [0.13, 0.17, 0.02], [-0.13, 0.17, 0.02], [-0.2, 0.1, 0.03]], [cut(0, 0, 0.28, 0.2, 0.03)], -2.2, 0.82, 0.08);
  for (const [x, y, w] of [[-1.85, 1.32, 0.84], [-2.2, 0.82, 0.3]]) box(body, dark, [w, 0.22, 0.02], [x, y, -1.44], 0.005, 1);
  for (const x of [-2.27, -2.2, -2.13]) box(body, satin, [0.02, 0.06, 0.03], [x, 0.82, -1.45], 0.005, 1);
  mount(sheets, cut(0, 0, 0.62, 0.3, 0.03), [], -1.5, 0.82, 0.03);
  for (const [y, w] of [[0.89, 0.5], [0.82, 0.34], [0.75, 0.42]]) box(body, jet, [w, 0.018, 0.01], [-1.25 - w / 2, y, -1.456], 0.004, 1);
}

/** What shows through the window, and when the lid is off: circuit board and disk drive. */
function inside(body: Object3D) {
  box(body, dark, [3.1, 0.02, 1.62], [middle, 0.875, 0.42], 0.005, 1);
  place(body, moulding(cut(0, 0, 4.86, 1.78, 0.06), [cut(middle + 0.035, 0, 3.0, 1.52, 0.08)], 0.06, 0.014, 2), blue, -0.035, 0.875, 0.44).rotation.x = -quarter;
  box(body, dark, [3.28, 0.9, 0.03], [middle, 1.32, -0.455], 0.01, 1);

  brush(box(body, satin, [1.44, 0.62, 0.5], [berth, 1.19, -0.07], 0.03, 2).geometry, 0.35, 0.7);
  box(body, jet, [1.38, 0.03, 0.16], [berth, 1.495, -0.07], 0.01, 1);
  box(body, jet, [0.5, 0.16, 0.06], [berth, 1.12, 0.19], 0.02, 1);

  box(body, navy, [2.86, 0.04, 1.02], [middle, 0.915, 0.7], 0.015, 1);
  for (const [x, z, w, d] of [[-0.35, 0.8, 0.5, 0.2], [0.05, 0.42, 0.22, 0.22], [1.35, 0.82, 0.62, 0.22], [1.85, 0.42, 0.26, 0.26], [1.15, 0.42, 0.34, 0.14]]) {
    box(body, jet, [w, 0.07, d], [x, 0.97, z], 0.015, 1);
    box(body, satin, [w - 0.04, 0.02, d + 0.07], [x, 0.945, z], 0.005, 1);
  }
  for (const x of [0.72, 0.9]) place(body, new CylinderGeometry(0.065, 0.065, 0.14, 20), satin, x, 0.995, 1.02);
  box(body, cream, [0.14, 0.1, 0.34], [0.36, 0.965, 0.67], 0.02, 1);
  box(body, jet, [0.06, 0.5, 0.2], [-0.93, 1.13, platen.z], 0.02, 1);
}

/** The lid lies between the cheeks: disk column on the left, window on the right. */
function cover(lid: Object3D) {
  const column: Corner[] = [[1.42, 0.9, 0.1], [1.42, slope(1.42), 0.12], [0.28, 1.9, 0.18], [-0.42, 1.9, 0.1], [-0.42, 0.9, 0.1]];
  beam(lid, shell, column, 1.55, berth, 0.06);
  beam(lid, shell, [[1.4, 0.9, 0.06], [1.4, slope(1.4) - 0.02, 0.1], [1.27, slope(1.27) - 0.02, 0.02], [1.26, slope(1.26) - 0.1, 0.02], [1.16, slope(1.16) - 0.1, 0.02], [1.16, 0.9, 0.03]], 3.28, middle, 0.02);
  beam(lid, shell, [[0.33, slope(0.33) - 0.1, 0.01], [0.33, slope(0.33) - 0.02, 0.02], [0.29, 1.872, 0.03], [0.22, 1.872, 0.02], [0.22, slope(0.33) - 0.1, 0.01]], 3.28, middle, 0.012);
  beam(lid, dark, [[0.4, slope(0.4) - 0.09, 0.01], [0.24, slope(0.33) - 0.09, 0.01], [0.24, 1.68, 0.02], [0.32, 1.66, 0.02]], 3.26, middle, 0.005);
  beam(lid, shell, [[1.38, 0.92, 0.05], [1.38, slope(1.38) - 0.04, 0.08], [0.3, slope(0.3) - 0.04, 0.05], [0.24, 1.84, 0.03], [0.24, 1.64, 0.05], [1.1, 0.92, 0.05]], 0.05, 2.355, 0.01);
  const teeth = Array.from({ length: 109 }, (_, i): Corner => [1.62 - i * 0.03, i % 2 ? 0.05 : 0.028, 0.005]);
  onSlope(place(lid, brush(moulding([[-1.62, -0.06, 0.01], [1.62, -0.06, 0.01], ...teeth], [], 0.02, 0.005, 1, 1), 0.4, 0), satin, middle), 0.248, -0.022, true);

  place(lid, moulding(cut(0, 0, 1.5, 0.36, 0.1), [cut(0, 0, 1.41, 0.17, 0.04)], 0.08, 0.02), navy, berth, 1.92, -0.07).rotation.x = -quarter;
  box(lid, dark, [1.44, 0.02, 0.2], [berth, 1.9, -0.07], 0.005, 1);
}

/** Clear glass in a rubber gasket. */
function glaze(lid: Object3D) {
  onSlope(place(lid, moulding(cut(0, 0, 3.2, 1.12, 0.07), [cut(0, 0, 3.06, 1.0, 0.05)], 0.05, 0.015, 3, 7), rubber, middle - 0.01), 0.8, -0.04, true);
  const clear = new MeshPhysicalMaterial({
    color: 0x05070d,
    roughness: 0.04,
    transparent: true,
    opacity: 0.16,
    specularIntensity: 0.45,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
  // A flat pane mirrors the softbox from edge to edge. Bent normals sweep across it twice instead, which leaves a broad and a thin streak.
  clear.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 spot;\nvarying mat2x3 plane;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nspot = position.xy;\nplane = mat2x3(normalize(normalMatrix[0]), normalize(normalMatrix[1]));");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 spot;\nvarying mat2x3 plane;")
      .replace(
        "#include <normal_fragment_maps>",
        `float along = spot.x - .62 * spot.y;
        normal = normalize(normal + plane * vec2(smoothstep(-.1, 1.2, along) - smoothstep(1.12, 1.38, along) - .4, -.15));`,
      );
  };
  const pane = onSlope(place(lid, new PlaneGeometry(3.1, 1.04), clear, middle - 0.01), 0.8, -0.035, true);
  pane.castShadow = false;
  pane.renderOrder = 2;
}

const wells = [-0.4, 0, 0.4];

/** Three buttons under three lamps: pause, feed and eject. Returns the feed button, and each lamp with the light it throws on the panel. */
function controls(lid: Object3D) {
  const feed = new Group();
  lid.add(feed);
  const under = (x: number) => (x === wells[1] ? feed : lid);
  const panel = moulding(cut(0, 0, 1.36, 0.86, 0.14), wells.flatMap((x) => [cut(x, -0.14, 0.31, 0.27, 0.07), disc(x, 0.23, 0.068)]), 0.08, 0.02, 3, 8);
  onSlope(place(lid, panel, navy, berth), 0.84, 0, true);
  onSlope(box(lid, dark, [1.28, 0.02, 0.8], [berth, 0, 0], 0.005, 1), 0.84, 0.005);
  for (const x of wells) onSlope(box(under(x), cream, [0.27, 0.1, 0.23], [x + berth, 0, 0], 0.045, 3), 0.955, 0.03);
  const glyph = (outline: Corner[], x: number, along: number) => onSlope(place(under(x), moulding(outline, [], 0.016, 0.004, 1), navy, berth + x), 0.955 - along * Math.cos(tilt), 0.082, true);
  for (const side of [-1, 1]) glyph(cut(0, 0, 0.026, 0.09, 0.006), wells[0] + side * 0.026, 0);
  glyph([[-0.055, 0.03, 0.008], [0, -0.045, 0.008], [0.055, 0.03, 0.008]], wells[1], 0);
  glyph([[-0.055, -0.02, 0.008], [0.055, -0.02, 0.008], [0, 0.055, 0.008]], wells[2], 0);
  glyph(cut(0, 0, 0.1, 0.02, 0.006), wells[2], -0.045);

  const fall = new RingGeometry(0.05, 0.16, 32, 5);
  const spread = Array.from({ length: fall.attributes.position.count }, (_, i) => Array<number>(3).fill((1 - Math.floor(i / 33) / 5) ** 2));
  fall.setAttribute("color", new Float32BufferAttribute(spread.flat(), 3));
  const lamps = wells.map((x) => {
    const lens = new MeshPhysicalMaterial({ roughness: 0.25, specularIntensity: 0.6 });
    const halo = new MeshBasicMaterial({ vertexColors: true, blending: AdditiveBlending, transparent: true, depthWrite: false });
    const dome = place(lid, new SphereGeometry(0.066, 24, 8, 0, Math.PI * 2, 0, quarter).rotateX(quarter).scale(1, 1, 0.6), lens, x + berth);
    const pool = place(lid, fall, halo, x + berth);
    for (const [mesh, lift] of [[dome, 0.018], [pool, 0.043]] as const) {
      mesh.name = "lamp";
      mesh.castShadow = false;
      onSlope(mesh, 0.65, lift, true);
    }
    return { lens, halo };
  });
  return { feed, lamps };
}

/** The platen with the pins that pull the paper, on one shaft with the knob. */
function rollers(roll: Object3D) {
  roll.position.set(0, platen.y, platen.z);
  rod(roll, rubber, platen.r, 3.22, [middle, 0, 0], 40);
  rod(roll, steel, 0.05, 3.7, [0.8, 0, 0], 16);
  for (const x of [middle - 1.5, middle + 1.5])
    for (let i = 0; i < pins; i++) {
      const angle = (i / pins) * Math.PI * 2;
      place(roll, new CylinderGeometry(0.012, 0.03, 0.06, 10), steel, x, Math.sin(angle) * 0.29, Math.cos(angle) * 0.29).rotation.x = quarter - angle;
    }
  const flutes = Array.from({ length: 44 }, (_, i): Corner => {
    const [angle, r] = [(i / 44) * Math.PI * 2, i % 2 ? 0.37 : 0.34];
    return [Math.cos(angle) * r, Math.sin(angle) * r, 0.03];
  });
  place(roll, moulding(flutes, [], 0.3, 0.05, 4, 3).rotateY(quarter), rubber, 2.83);
  place(roll, brush(moulding(disc(0, 0, 0.21), [], 0.04, 0.012), 1.6, 1.6).rotateY(quarter), satin, 2.98);
  box(roll, dark, [0.012, 0.13, 0.026], [2.998, 0.11, 0], 0.005, 1);
}

/** Two rails, a motor and a belt, and the print head that runs on them. */
function carriage(mech: Object3D, head: Object3D) {
  for (const z of [0.44, 0.92]) rod(mech, steel, 0.042, 3.2, [middle, 1.12, z]);
  const { geometry: bracket } = beam(mech, satin, [[1.08, 0.96, 0.05], [1.08, 1.2, 0.06], [0.54, 1.56, 0.1], [0.26, 1.56, 0.06], [0.26, 0.96, 0.05]], 0.04, -0.86, 0.01);
  place(mech, bracket, satin, 2.32);
  rod(mech, jet, 0.17, 0.34, [-1.05, 1.2, 0.6], 32);
  for (const z of [0.3, 0.37]) box(mech, rubber, [3.1, 0.05, 0.014], [middle, 1.2, z], 0.005, 1);
  for (const x of [-0.8, 2.27]) place(mech, new CylinderGeometry(0.045, 0.045, 0.09, 20), steel, x, 1.2, 0.335);

  box(head, cream, [0.62, 0.17, 0.64], [0, 1.12, 0.68], 0.05);
  const [front, rear] = [slope(0.88) - 0.16, slope(0.46) - 0.16];
  const { geometry: fin } = beam(head, jet, [[0.88, 1.16, 0.02], [0.88, front, 0.05], [0.46, rear, 0.05], [0.36, rear, 0.03], [0.36, 1.16, 0.02]], 0.042, -0.2, 0.01);
  for (let i = 1; i < 6; i++) place(head, fin, jet, i * 0.08 - 0.2);
  beam(head, satin, [[0.82, 1.16, 0.02], [0.82, front - 0.06, 0.04], [0.42, rear - 0.1, 0.04], [0.42, 1.16, 0.02]], 0.42, 0, 0.01);
  box(head, jet, [0.2, 0.18, 0.2], [0, 1.34, 0.32], 0.05);
}

/** The flat cable to the head. It folds back under itself, so its bend follows at half the speed. */
function ribbon(mech: Object3D) {
  const [steps, wires, r] = [18, 18, 0.165];
  const strip = weave(steps, wires);
  const tints = Array.from({ length: (steps + 1) * (wires + 1) }, (_, i) => {
    const wire = i % (wires + 1);
    return wire < 2 ? [0.12, 0.25, 0.62] : Array<number>(3).fill(wire % 2 ? 1 : 0.58);
  });
  strip.geometry.setAttribute("color", new Float32BufferAttribute(tints.flat(), 3));
  const cable = place(mech, strip.geometry, new MeshPhysicalMaterial({ color: 0xe9edf3, roughness: 0.55, side: DoubleSide, vertexColors: true }));
  cable.name = "cable";
  cable.frustumCulled = false;
  return (x: number) => {
    const bend = (x + 2.155) / 2;
    let k = 0;
    for (let i = 0; i <= steps; i++) {
      const turn = beat(i, 1, steps - 1) * Math.PI;
      const along = i === 0 ? x - 0.05 : i === steps ? 0.4 : bend + Math.sin(turn) * r;
      for (let j = 0; j <= wires; j++) {
        strip.points[k++] = along;
        strip.points[k++] = 1.165 + Math.cos(turn) * r;
        strip.points[k++] = 0.8 - (j / wires) * 0.26;
      }
    }
    strip.settle();
  };
}

/** A steel flange with a rubber collar; the returned pose points out of the hole. */
function port(body: Object3D, [x, y, z]: Spot, size: number) {
  const mouth = new Object3D();
  mouth.position.set(x, y, z);
  mouth.rotation.z = -quarter;
  body.add(mouth);
  place(body, new CylinderGeometry(0.2 * size, 0.22 * size, 0.1, 32), steel, x, y, z).rotation.z = -quarter;
  place(body, new TorusGeometry(0.12 * size, 0.035 * size, 12, 32), rubber, x + 0.05, y, z).rotation.y = quarter;
  rod(body, rubber, 0.1 * size, 0.01, [x + 0.051, y, z]);
  return mouth;
}

export function printer(): Prop & { disk: Group } {
  const group = new Group();
  const machine = new Group();
  group.add(machine);
  const [base, body, roll, mech, lid, head] = Array.from({ length: 6 }, () => new Group());
  machine.add(base, body, roll, mech, lid);
  mech.add(head);

  chassis(base, body);
  backside(body);
  inside(body);
  cover(lid);
  glaze(lid);
  const { feed, lamps } = controls(lid);
  rollers(roll);
  carriage(mech, head);
  const trail = ribbon(mech);
  const paper = sheet(machine);
  paper.write("pt");
  // The plug's collar comes to rest on the rubber; the outgoing cable starts inside it.
  const socket = port(body, [2.75, 1.54, -0.98], 1).translateY(0.075);
  const outlet = port(body, [2.75, 0.72, -1.16], 0.68);

  const { group: disk, update: slide } = floppy();
  disk.rotation.z = Math.PI;
  disk.position.set(berth, 1.9, -0.07);
  lid.add(disk);

  // Room for its own shadow at any turn. Further left the floor would also catch the one of the previous object.
  const ground = floor(base, 5.5, 0, [[6.4, 4, 0, 0], [3.9, 1.9, middle, -2.2]]);
  ground.position.set(1.2, 0, 0.6);
  ground.material.color.set(0x0d2350);
  bake(group);

  const wake = new Spring(0, 1.3);
  const pop = new Spring(0, 0.42, 0.42);
  const breath = new Spring(0, 0.8, 0.45);
  const gust = new Spring(0, 0.9, 0.35);
  const whip = new Spring(0, 0.6, 0.32);
  /** The feed button goes down with a tap. */
  const press = new Spring(0, 0.3, 0.6);
  /** How many versions have been struck out by hand, and how far the paper has come forward to show the last line. */
  const slash = new Spring(0, 0.34);
  const show = new Spring(0, 0.24);
  const springs = [wake, pop, breath, gust, whip, press, slash, show];
  const facing = new Plane(new Vector3(0, 0.191, 0.981), 0.03);
  const hit = new Vector3();
  const air: Air = { fed: lip, whip: 0, sway: 0, twist: 0, dent: 0, x: 0, y: 0, sunk: 0 };
  const [off, lit, done] = [0x46506a, 0xffc873, hue.tangerine].map((color) => new Color(color));
  const [left, right] = [middle - 1.27, middle + 1.27];
  let shown = NaN;
  let bent = NaN;
  /** Lines of the report that are out, and lines printed after it. */
  let told = 0;
  let more = 0;
  /** Taps that printed something, and whether a tap has already sent for the rest of the report. */
  let taps = 0;
  let asked = false;

  return {
    group,
    socket,
    outlet,
    disk,
    update(cue: Cue) {
      const power = clamp(cue.live / 0.9);
      const p = cue.p * power;
      const apart = cue.open;
      wake.target = cue.live > 0.5 ? 1 : 0;
      pop.target = 0.66 * easeInOut(beat(p, 0.93, 0.965)) - 0.12 * easeOut(beat(wake.value, 0.62, 0.8));
      breath.target = cue.hover;
      gust.target = cue.hover * cue.x;
      whip.target = clamp(cue.rush * 0.09, -0.35, 0.35);
      if (!power || (asked && !cue.done)) {
        taps = more = 0;
        for (const spring of [press, slash, show]) spring.jump(0);
      }
      asked = cue.done > 0;
      told = beat(p, 0.03, 0.88) * lines;
      // First the old version goes, then the paper draws back to the head, and once the new one is printed it comes forward.
      const goal = stop(taps);
      slash.target = told < lines ? 0 : Math.min(taps, tries);
      const struck = Math.floor(slash.value + 0.15);
      const next = stop(struck < tries ? struck : taps) - lines;
      let owed = goal - lines - more;
      if (more < next) show.target = 0;
      else if (!owed) show.target = Math.min(taps, 1);
      let moving = owed > 0;
      for (const spring of springs) {
        if (spring.resting) continue;
        spring.step(cue.dt);
        moving = true;
      }

      if (more < next && told === lines && show.value < 0.05) {
        more = Math.min(next, more + cue.dt * Math.max(9, owed * 2.4));
        owed = goal - lines - more;
      }

      const t = told + more * power;
      const line = Math.min(goal - 1, Math.floor(t));
      const part = t - line;
      const forth = line % 2 === 0;
      const strike = mix(forth ? left : right, forth ? right : left, easeInOut(beat(part, 0, 0.72)));
      const homing = Math.sin(Math.PI * easeInOut(beat(wake.value, 0.25, 0.97))) * (1 - beat(p, 0.03, 0.08));
      const x = mix(mix(strike, right, homing), middle - 0.35, easeInOut(apart));
      if (x !== shown) {
        head.position.x = shown = x;
        trail(x);
      }

      // The shorter the sheet, the higher the machine stands, so the picture stays balanced from the first line to the last.
      machine.position.y = foot + 0.95 * (1 - easeInOut(beat(p, 0, 0.8))) * (1 - apart);
      lid.position.y = 1.6 * easeInOut(beat(apart, 0, 0.9));
      mech.position.y = 0.68 * easeInOut(beat(apart, 0.1, 1));
      base.position.y = -0.1 * apart;
      disk.position.y = 1.9 + pop.value + 0.72 * easeInOut(beat(apart, 0.2, 1));
      slide(cue);
      const sunk = Math.max(-0.055, press.value);
      feed.position.set(0, sunk * Math.cos(tilt), sunk * Math.sin(tilt));

      // The ink runs a little ahead of the head, or the ends of the line would stay blank until the next one.
      paper.pass.set(line, (strike - middle) * 1.12, forth ? 1 : -1);
      const version = Math.floor(slash.value);
      paper.slash.set(down(starts[version + 2]) + 0.27, (slash.value - version) * 2.8 - 1.4);
      air.fed = lip + (line + mix(part, easeInOut(beat(part, 0.5, 1)), 0.7) + 0.8 * apart + 4 * show.value) * pitch;
      if (sight(group, cue.x, cue.y, facing, hit)) {
        air.x = hit.x;
        air.y = hit.y - machine.position.y;
      }
      air.dent = 0.34 * breath.value;
      air.sway = 0.1 * breath.value;
      air.whip = whip.value;
      air.twist = -0.34 * gust.value;
      air.sunk = 0.1 * apart;
      paper.tug.set(air.x - middle, 0.22 * breath.value * Math.exp(-((air.y - 2.1) ** 2)));
      // One weighted sum is enough to know that the sheet has to be bent again.
      const state = air.fed + air.dent * 7 + air.whip * 31 + air.twist * 53 + air.sunk * 11 + air.dent * (air.x + air.y * 3);
      if (state !== bent) {
        bent = state;
        paper.set(air);
        roll.rotation.x = -(air.fed - holes / 2) / platen.r;
      }

      for (let i = 0; i < lamps.length; i++) {
        const { lens, halo } = lamps[i];
        const last = i === 2 && !owed ? beat(p, 0.9, 0.93) : 0;
        const on = beat(wake.value, 0.12 + i * 0.2, 0.2 + i * 0.2) * (i === 1 && part > 0.72 && t < goal ? 0.25 : 1);
        halo.color.copy(lit).lerp(done, last);
        lens.color.copy(off).lerp(halo.color, on);
        lens.emissive.copy(halo.color);
        lens.emissiveIntensity = on * mix(1.1, 0.75, last);
        halo.color.multiplyScalar(on * 0.3);
      }
      return moving;
    },
    tap() {
      press.velocity = -1.6;
      // In the middle of the report the first tap only makes it finish. Whoever keeps tapping never has more than a few weeks on order.
      if ((asked || told === lines) && stop(taps) - lines - more < 3 * week.lines) taps++;
      return true;
    },
    speak: paper.write,
  };
}
