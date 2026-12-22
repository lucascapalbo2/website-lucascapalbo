import {
  type BufferGeometry,
  Float32BufferAttribute,
  Group,
  MeshPhysicalMaterial,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
  CatmullRomCurve3,
  TorusGeometry,
  CylinderGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { bake, box, decal, floor, hue, paint, place, plate, Spring, texture } from "./kit";
import { face, type FaceState } from "./face";
import { Tube } from "./tube";

const rows: [code: string, legend: string, units: number][][] = [
  [["Escape", "", 1], ...keys("Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0"), ["Minus", "-", 1], ["Equal", "=", 1], ["Backspace", "", 2]],
  [["Tab", "", 1.5], ...keys("KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP"), ["BracketLeft", "[", 1], ["BracketRight", "]", 1], ["Backslash", "", 1.5]],
  [["CapsLock", "", 1.8], ...keys("KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL"), ["Semicolon", ";", 1], ["Quote", "’", 1], ["Enter", "", 2.2]],
  [["ShiftLeft", "", 2.5], ...keys("KeyZ KeyX KeyC KeyV KeyB KeyN KeyM"), ["Comma", ",", 1], ["Period", ".", 1], ["Slash", "/", 1], ["ShiftRight", "", 2.5]],
  [["ControlLeft", "", 1.5], ["AltLeft", "", 1.5], ["Space", "", 8], ["ArrowLeft", "←", 1], ["ArrowUp", "↑", 1], ["ArrowDown", "↓", 1], ["ArrowRight", "→", 1]],
];

function keys(codes: string): [string, string, number][] {
  return codes.split(" ").map((code) => [code, code.slice(-1), 1]);
}

const codes = rows.flat().map(([code]) => code);

/** Every key is one vertex range in a single mesh; `press` pushes ranges down in the shader. */
function pressable(material: MeshPhysicalMaterial, press: { value: Float32Array }) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.press = press;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nattribute float key;\nuniform float press[${codes.length}];`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.y -= press[int(key + .5)] * .075;");
  };
  return material;
}

function keyboard(parent: Object3D) {
  const board = new Group();
  board.position.set(-0.5, -1.44, 2.16);
  board.rotation.x = 0.1;
  parent.add(board);
  box(board, paint(hue.shade), [3.86, 0.16, 1.38], [0, -0.07, 0], 0.08);
  place(board, plate({ w: 3.9, h: 1.42, r: 0.12 }, [{ w: 3.62, h: 1.14, r: 0.05 }], 0.2, 0.035), paint(hue.shell), 0, 0.1, 0).rotation.x = -Math.PI / 2;
  box(board, paint(0x4c4740, "matte"), [3.66, 0.04, 1.18], [0, 0.03, 0]);

  const caps: BufferGeometry[] = [];
  const tops: BufferGeometry[] = [];
  let key = 0;
  rows.forEach((row, r) => {
    let left = -1.77;
    for (const [code, legend, units] of row) {
      const width = units * 0.236;
      const [x, z] = [left + width / 2, r * 0.215 - 0.43];
      left += width;
      const cap = new RoundedBoxGeometry(width - 0.026, 0.17, 0.198, 3, 0.034);
      const at = cap.attributes.position;
      for (let i = 0; i < at.count; i++) {
        if (at.getY(i) < 0) continue;
        at.setX(i, at.getX(i) - Math.sign(at.getX(i)) * 0.02);
        at.setZ(i, at.getZ(i) * 0.84 - 0.006);
      }
      cap.computeVertexNormals();
      cap.deleteAttribute("uv");
      cap.translate(x, 0.175, z);
      const accent = code === "Escape" || code === "Enter";
      const [red, green, blue] = paint(accent ? hue.tangerine : units === 1 || units === 8 ? hue.porcelain : 0xb8b0a1).color.toArray();
      const count = cap.attributes.position.count;
      cap.setAttribute("color", new Float32BufferAttribute(Array.from({ length: count }, () => [red, green, blue]).flat(), 3));
      cap.setAttribute("key", new Float32BufferAttribute(new Float32Array(count).fill(key), 1));
      caps.push(cap);
      if (legend) {
        const top = new PlaneGeometry(0.13, 0.13).rotateX(-Math.PI / 2).translate(x, 0.2625, z - 0.006);
        const uv = top.attributes.uv;
        for (let i = 0; i < 4; i++) uv.setXY(i, ((key % 8) + uv.getX(i)) / 8, 1 - (Math.floor(key / 8) + 1 - uv.getY(i)) / 8);
        top.setAttribute("key", new Float32BufferAttribute(new Float32Array(4).fill(key), 1));
        tops.push(top);
      }
      key++;
    }
  });
  const press = { value: new Float32Array(codes.length) };
  const legends = texture(768, 768, (ctx) => {
    ctx.font = "600 60px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#3a3733";
    rows.flat().forEach(([, legend], i) => ctx.fillText(legend, (i % 8) * 96 + 48, Math.floor(i / 8) * 96 + 50));
  });
  const capsMesh = place(board, mergeGeometries(caps), pressable(new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.5 }), press));
  const topsMesh = place(board, mergeGeometries(tops), pressable(new MeshPhysicalMaterial({ map: legends, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }), press));
  capsMesh.name = "caps";
  topsMesh.castShadow = false;
  const springs = codes.map(() => new Spring(0, 0.16, 0.75));
  return {
    press(code: string, down: boolean) {
      const index = codes.indexOf(code);
      if (index >= 0) springs[index].target = down ? 1 : 0;
      return index >= 0;
    },
    /** A wave that runs across the keys, used once when the machine boots. */
    ripple(t: number) {
      springs.forEach((spring, i) => {
        const x = (i % 14) / 14;
        spring.target = t > x && t < x + 0.22 ? 1 : 0;
      });
    },
    step(dt: number) {
      let moving = false;
      springs.forEach((spring, i) => {
        if (spring.resting) return;
        press.value[i] = spring.step(dt);
        moving = true;
      });
      return moving;
    },
  };
}

function mouse(parent: Object3D) {
  const body = new Group();
  body.position.set(2.06, -1.5, 2.0);
  parent.add(body);
  const shell = new RoundedBoxGeometry(0.74, 0.36, 1.12, 6, 0.17);
  shell.deleteAttribute("uv");
  shell.deleteAttribute("normal");
  const hull = mergeVertices(shell);
  const at = hull.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const [y, z] = [at.getY(i), at.getZ(i)];
    at.setY(i, y > 0 ? y * (0.8 + 0.5 * Math.cos((z - 0.14) * 1.5)) : y * 0.42);
  }
  hull.computeVertexNormals();
  place(body, hull, paint(hue.shell), 0, -0.02, 0);
  const button = box(body, paint(hue.porcelain), [0.54, 0.1, 0.34], [0, 0.155, -0.3], 0.045);
  button.rotation.x = -0.2;
  button.name = "button";
  return { body, button };
}

/** One sticker per chapter, stuck on by hand, on the side of the case. */
function stickers(parent: Object3D) {
  const sheet = (draw: (ctx: CanvasRenderingContext2D) => void) =>
    texture(256, 256, (ctx) => {
      ctx.translate(128, 128);
      draw(ctx);
    });
  const cut = (ctx: CanvasRenderingContext2D, path: () => void, fill: string) => {
    ctx.beginPath();
    path();
    ctx.lineJoin = "round";
    ctx.lineWidth = 22;
    ctx.strokeStyle = "#fffdf7";
    ctx.stroke();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const egg = sheet((ctx) => {
    const white = () => {
      for (let i = 0; i <= 60; i++) {
        const a = (i / 60) * Math.PI * 2;
        const r = 84 + 9 * Math.sin(a * 3 + 0.6) + 6 * Math.sin(a * 2);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
    };
    cut(ctx, white, "#ffffff");
    ctx.strokeStyle = "#ffb48f";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8, 6, 37, 0, 7);
    ctx.fillStyle = "#ffa51f";
    ctx.fill();
  });
  const note = sheet((ctx) => {
    cut(ctx, () => ctx.roundRect(-70, -84, 140, 168, 16), "#2f9270");
    ctx.fillStyle = "#e9f7ee";
    for (const [y, w] of [[-42, 62], [-10, 96], [22, 96], [54, 48]]) ctx.fillRect(-48, y, w, 11);
  });
  const drawers = sheet((ctx) => {
    cut(ctx, () => ctx.roundRect(-82, -82, 164, 164, 22), "#7a3fe0");
    ctx.fillStyle = "#cdb2ff";
    for (const y of [-56, -8, 40]) for (const x of [-56, 8]) ctx.fillRect(x, y, 48, 22);
  });
  const disk = sheet((ctx) => {
    cut(ctx, () => ctx.roundRect(-78, -78, 156, 156, 12), "#2c63c9");
    ctx.fillStyle = "#dfe5ee";
    ctx.fillRect(-38, -78, 84, 58);
    ctx.fillStyle = "#fff8ea";
    ctx.fillRect(-54, 6, 108, 72);
  });
  for (const [map, size, y, z, turn] of [
    [drawers, 0.76, 0.34, 0.06, -0.14],
    [note, 0.72, -0.4, -0.42, 0.2],
    [egg, 0.84, 0.3, -0.76, 0.3],
    [disk, 0.62, -0.56, 0.2, -0.3],
  ] as const) {
    const sticker = decal(parent, map, [size, size], [1.732, y, z], 0.42);
    sticker.rotation.set(0, Math.PI / 2, turn, "YXZ");
  }
}

export type ComputerState = Omit<FaceState, "x" | "y"> & { lookX: number; lookY: number };

export type Computer = ReturnType<typeof computer>;

export function computer() {
  const desk = new Group();
  const pc = new Group();
  pc.position.set(-0.2, 0.52, -0.42);
  desk.add(pc);

  const shell = paint(hue.shell);
  const shade = paint(hue.shade);
  const dark = paint(0x3d3a35, "matte");
  place(
    pc,
    plate(
      { w: 3.6, h: 3.92, r: 0.3 },
      [
        { w: 2.84, h: 2.3, r: 0.26, y: 0.42 },
        { w: 1.44, h: 0.13, r: 0.05, x: 0.72, y: -1.27 },
      ],
      0.66,
      0.075,
      5,
    ),
    shell,
    0,
    0,
    1.38,
  );
  place(pc, plate({ w: 3.3, h: 2.76, r: 0.3 }, [{ w: 2.56, h: 2.02, r: 0.24 }], 0.3, 0.11, 6), paint(0x57524a), 0, 0.42, 1.2);
  place(pc, plate({ w: 3.48, h: 3.8, r: 0.27 }, [], 0.16, 0.02), paint(hue.ink), 0, 0, 0.76);
  box(pc, shell, [3.46, 3.78, 2.24], [0, 0, -0.44], 0.26, 6);
  box(pc, shade, [2.5, 2.7, 1], [0, 0.12, -1.6], 0.4, 6);
  box(pc, dark, [1.42, 0.12, 0.5], [0.72, -1.27, 0.95], 0.01);
  box(pc, shade, [3.04, 0.26, 2.4], [0, -2.02, 0.02], 0.09);
  box(pc, dark, [2.96, 0.1, 2.3], [0, -2.13, 0.02], 0.03);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 11; i++) box(pc, dark, [0.03, 0.56, 0.06], [side * 1.728, 1.22, -1.06 + i * 0.135], 0.012, 1);
    for (let i = 0; i < 5; i++) box(pc, dark, [0.03, 0.05, 1.1], [side * 1.728, -1.62 + i * 0.105, -0.5], 0.012, 1);
  }
  for (let i = 0; i < 12; i++) box(pc, dark, [0.07, 0.03, 0.62], [-0.88 + i * 0.16, 1.888, -0.72], 0.012, 1);

  const screen = face();
  const glass = new PlaneGeometry(2.66, 2.12, 28, 22);
  const at = glass.attributes.position;
  for (let i = 0; i < at.count; i++) at.setZ(i, 0.17 * (1 - (at.getX(i) / 1.5) ** 2) * (1 - (at.getY(i) / 1.24) ** 2));
  glass.computeVertexNormals();
  const tube = place(
    pc,
    glass,
    new MeshPhysicalMaterial({
      color: 0x08090d,
      roughness: 0.16,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      emissive: 0xffffff,
      emissiveMap: screen.map,
      emissiveIntensity: 1.15,
    }),
    0,
    0.42,
    0.98,
  );
  tube.name = "glass";
  tube.castShadow = false;

  box(pc, paint(hue.ink, "gloss"), [0.52, 0.44, 0.06], [-1.28, -1.3, 1.385], 0.07, 4);
  decal(
    pc,
    texture(256, 216, (ctx) => {
      ctx.font = "800 150px ui-monospace, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fff4dc";
      ctx.fillText("LC", 128, 116);
    }),
    [0.46, 0.39],
    [-1.28, -1.3, 1.4205],
  );
  const lamp = box(pc, new MeshPhysicalMaterial({ color: hue.tangerine, emissive: hue.tangerine, emissiveIntensity: 0.6, roughness: 0.3 }), [0.12, 0.07, 0.05], [-0.82, -1.47, 1.38], 0.02);
  lamp.name = "lamp";
  box(pc, paint(hue.tangerine), [0.27, 0.1, 0.09], [1.3, -1.54, 1.39], 0.035);

  stickers(pc);

  const port = new Object3D();
  port.position.set(1.72, -0.9, -1.05);
  port.rotation.z = -Math.PI / 2;
  pc.add(port);
  place(port, new CylinderGeometry(0.2, 0.22, 0.1, 32), paint(hue.steel, "metal"));
  place(port, new TorusGeometry(0.12, 0.035, 12, 32), paint(hue.coal, "rubber"), 0, 0.05, 0).rotation.x = Math.PI / 2;

  /** Where a disk goes in: its +Y points into the slot, its +Z up, so a floppy can take this pose as it is. */
  const drive = new Object3D();
  drive.position.set(0.72, -1.27, 1.38);
  drive.rotation.x = -Math.PI / 2;
  pc.add(drive);

  const board = keyboard(desk);
  const pointer = mouse(desk);
  const lead = new Tube(40, 8, paint(hue.ink, "rubber"));
  lead.mesh.castShadow = true;
  lead.mesh.name = "lead";
  desk.add(lead.mesh);
  floor(desk, 5.4, -1.66, [
    [5.4, 4.6, -0.2, -0.4],
    [5.2, 2.3, -0.5, 2.2],
    [1.5, 1.9, 2.06, 2.0],
  ]);
  place(desk, new SphereGeometry(0.0001, 3, 2), dark);
  bake(desk);

  const drift = [new Spring(0, 0.3), new Spring(0, 0.3)];
  const click = new Spring(0, 0.16, 0.8);
  const line = Array.from({ length: 40 }, () => new Vector3());
  function lay() {
    const { x, z } = pointer.body.position;
    const curve = new CatmullRomCurve3([
      new Vector3(1.2, -1.5, -0.9),
      new Vector3(2.3, -1.6, -0.75),
      new Vector3(2.55 + (x - 2.06) * 0.4, -1.6, 0.2 + (z - 2) * 0.3),
      new Vector3(x + 0.08, -1.58, z - 0.95),
      new Vector3(x, -1.5, z - 0.5),
    ]);
    line.forEach((point, i) => curve.getPoint(i / 39, point));
    lead.set(line, 0.036);
  }
  lay();

  return {
    group: desk,
    port,
    drive,
    keyboard: board,
    screen,
    look(state: ComputerState) {
      screen.draw({ ...state, x: state.lookX * 7, y: state.lookY * 5 });
      (lamp.material as MeshPhysicalMaterial).emissiveIntensity = 0.1 + state.power * 0.5;
    },
    /** The desk mouse copies the visitor's pointer, -1 to 1 on both axes. */
    mouse(x: number, y: number, down: boolean) {
      drift[0].target = x * 0.26;
      drift[1].target = y * 0.26;
      click.target = down ? 1 : 0;
    },
    step(dt: number) {
      let moving = board.step(dt);
      if (!drift[0].resting || !drift[1].resting) {
        pointer.body.position.x = 2.06 + drift[0].step(dt);
        pointer.body.position.z = 2 + drift[1].step(dt);
        lay();
        moving = true;
      }
      if (!click.resting) {
        pointer.button.position.y = 0.155 - click.step(dt) * 0.03;
        moving = true;
      }
      return moving;
    },
  };
}
