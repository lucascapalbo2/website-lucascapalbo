import {
  CanvasTexture,
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const shell = 0xeae4d4;
const bevel = 0xbcb5a6;
const ink = 0x252632;
const tangerine = 0xff501d;
const porcelain = 0xfffbee;

function plastic(color: number) {
  return new MeshStandardMaterial({ color, roughness: 0.46 });
}

function box(
  parent: Group,
  color: number,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  radius = 0.04,
) {
  const mesh = new Mesh(new RoundedBoxGeometry(w, h, d, 3, radius), plastic(color));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function cable(parent: Group, color: number, width: number, points: number[][]) {
  const path = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)));
  parent.add(new Mesh(new TubeGeometry(path, 72, width, 10), plastic(color)));
}

function decal(
  parent: Group,
  width: number,
  height: number,
  x: number,
  y: number,
  z: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  paint(ctx);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const mesh = new Mesh(
    new PlaneGeometry(width, height),
    new MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function shadow(
  parent: Group,
  width: number,
  depth: number,
  x: number,
  y: number,
  z: number,
  alpha: number,
) {
  const shade = decal(parent, width, depth, x, y, z, (ctx) => {
    const gradient = ctx.createRadialGradient(256, 256, 10, 256, 256, 256);
    gradient.addColorStop(0, "#2a1b10");
    gradient.addColorStop(0.56, "#38251690");
    gradient.addColorStop(1, "#47362200");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 512);
  });
  shade.material.opacity = alpha;
  shade.rotation.x = -Math.PI / 2;
}

function computer() {
  const desk = new Group();
  const pc = new Group();
  pc.position.set(-0.22, 0.52, -0.48);
  desk.add(pc);
  box(pc, bevel, 3.4, 3.72, 2.4, 0, 0, -0.3, 0.23);
  box(pc, ink, 3.47, 3.78, 0.12, 0, 0, 0.65);
  box(pc, shell, 3.56, 3.88, 0.7, 0, 0, 1.02, 0.17);
  box(pc, 0x9c9385, 3.15, 0.28, 2.39, 0, -1.98, 0, 0.09);
  box(pc, 0x49453d, 3.1, 0.09, 2.28, 0, -2.105, 0);
  for (let i = 0; i < 13; i++) {
    box(pc, 0x49453e, 0.018, 0.51, 0.063, 1.7, 1.18, -1.13 + i * 0.125);
  }
  for (let i = 0; i < 6; i++) {
    box(pc, 0x524e46, 0.018, 0.045, 1.22, 1.7, -1.45 + i * 0.115, -0.32);
  }
  box(pc, bevel, 3.12, 2.59, 0.21, 0, 0.36, 1.34, 0.1);
  box(pc, 0x514e47, 2.98, 2.45, 0.22, 0, 0.36, 1.38, 0.11);
  box(pc, 0x191c21, 2.9, 2.37, 0.38, 0, 0.36, 1.39, 0.19);
  decal(pc, 2.84, 2.32, 0, 0.36, 1.583, (ctx) => {
    const glass = ctx.createLinearGradient(30, 0, 165, 500);
    glass.addColorStop(0, "#555965");
    glass.addColorStop(0.35, "#262b35");
    glass.addColorStop(1, "#10141b");
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.roundRect(1, 1, 510, 510, 44);
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = "#ffffff0a";
    for (let y = 0; y < 512; y += 5) ctx.fillRect(0, y, 512, 2);
    ctx.fillStyle = "#ffffff09";
    ctx.beginPath();
    ctx.ellipse(110, 0, 290, 125, -0.4, 0, 7);
    ctx.fill();
  });
  const face = new Group();
  face.name = "face";
  face.position.set(0, 0.41, 1.59);
  pc.add(face);
  for (const sign of [-1, 1]) {
    const eye = box(face, porcelain, 0.19, 0.48, 0.02, sign * 0.5, 0.14, 0);
    eye.name = `eye${sign}`;
    eye.material.emissive.setHex(0xffeec2);
    box(face, tangerine, 0.23, 0.1, 0.02, sign * 0.81, -0.16, 0).material.emissive.setHex(0xf73e15);
  }
  for (const [x, y, w] of [
    [0, -0.51, 0.59],
    [-0.39, -0.39, 0.2],
    [0.39, -0.39, 0.2],
    [-0.56, -0.27, 0.15],
    [0.56, -0.27, 0.15],
  ]) {
    box(face, porcelain, w, 0.13, 0.02, x, y, 0).material.emissive.setHex(0xffeec2);
  }
  box(pc, 0x8c857b, 1.48, 0.165, 0.043, 0.73, -1.27, 1.37);
  box(pc, 0x1c1b1b, 1.39, 0.09, 0.05, 0.73, -1.27, 1.379);
  box(pc, tangerine, 0.23, 0.085, 0.078, 1.29, -1.54, 1.39);
  box(pc, ink, 0.54, 0.46, 0.065, -1.22, -1.32, 1.38, 0.03);
  decal(pc, 0.48, 0.4, -1.22, -1.32, 1.415, (ctx) => {
    ctx.font = "bold 330px monospace";
    ctx.fillStyle = "#fff5d8";
    ctx.fillText("LC", 55, 383);
  });
  box(pc, tangerine, 0.115, 0.115, 0.06, -0.74, -1.45, 1.37);
  const sticker = decal(pc, 1.22, 1.22, 1.711, 0, -0.31, (ctx) => {
    ctx.fillStyle = "#fc521f";
    ctx.beginPath();
    ctx.arc(256, 256, 246, 0, 7);
    ctx.fill();
    ctx.translate(256, 256);
    ctx.fillStyle = "#fffaec";
    for (let i = 0; i < 5; i++) {
      ctx.rotate(Math.PI / 5);
      ctx.fillRect(-24, -172, 48, 344);
    }
  });
  sticker.rotation.y = Math.PI / 2;

  const keyboard = new Group();
  desk.add(keyboard);
  keyboard.position.set(-0.52, -1.48, 2.13);
  keyboard.rotation.x = 0.085;
  box(keyboard, bevel, 3.82, 0.19, 1.33, 0, -0.035, 0, 0.08);
  box(keyboard, shell, 3.84, 0.16, 1.36, 0, 0.035, 0, 0.065);
  box(keyboard, 0x726d63, 3.62, 0.055, 1.12, 0, 0.1, 0);
  const rows = [
    [...Array(13).fill(1), 2],
    [1.5, ...Array(12).fill(1), 1.5],
    [1.8, ...Array(11).fill(1), 2.2],
    [2.5, ...Array(10).fill(1), 2.5],
    [1.5, 1.5, 8, 1, 1, 1, 1],
  ];
  rows.forEach((keys, row) => {
    let start = -1.77;
    keys.forEach((units: number, column) => {
      const width = units * 0.236;
      const accent = (row === 0 && !column) || (row === 2 && column === keys.length - 1);
      box(
        keyboard,
        accent ? tangerine : units === 1 || units === 8 ? porcelain : 0xbebbb0,
        width - 0.022,
        0.13,
        0.188,
        start + width / 2,
        0.186,
        row * 0.213 - 0.426,
        0.028,
      );
      start += width;
    });
  });
  cable(desk, ink, 0.033, [
    [1.3, -1.47, -1],
    [2.2, -1.56, -1.14],
    [2.68, -1.55, -0.46],
    [2.04, -1.55, 0.5],
    [2.06, -1.52, 1.3],
  ]);
  box(desk, bevel, 0.67, 0.18, 1, 2.06, -1.51, 1.78, 0.09);
  box(desk, shell, 0.69, 0.29, 1, 2.06, -1.4, 1.78, 0.14);
  box(desk, 0xb7b3ab, 0.55, 0.08, 0.29, 2.06, -1.282, 1.52);
  shadow(desk, 7.4, 5.7, 0, -1.65, 0, 0.34);
  shadow(desk, 5.5, 4.3, -0.22, -1.64, -0.38, 0.65);
  shadow(desk, 5.6, 2.4, -0.43, -1.64, 2.2, 0.55);
  shadow(desk, 1.4, 1.8, 2.1, -1.64, 1.8, 0.5);
  return desk;
}

function platform() {
  const group = new Group();
  for (let i = 0; i < 3; i++) {
    const y = (i - 1) * 1.12;
    box(group, [0x6331aa, 0x9257e5, 0xbc95ff][i], 3.7, 0.86, 2.8, 0, y, 0, 0.19);
    box(group, ink, 3.28, 0.51, 0.12, 0, y, 1.42, 0.06);
    for (let n = 0; n < 10; n++) box(group, 0x555064, 0.055, 0.29, 0.045, n * 0.14 - 1.39, y, 1.49);
    for (let n = 0; n < 3; n++) {
      const light = box(group, porcelain, 0.14, 0.14, 0.05, 0.81 + n * 0.25, y, 1.49);
      light.name = `led-${i}-${n}`;
      light.material.emissive.setHex(n === i ? 0xff7020 : 0x95ffa5);
    }
  }
  cable(group, tangerine, 0.084, [
    [1.76, 1.12, 0],
    [2.42, 1.1, 0],
    [2.58, 0, 0],
    [2.35, -1.09, 0],
    [1.76, -1.12, 0],
  ]);
  shadow(group, 6, 4.9, 0, -2, 0, 0.39);
  return group;
}

function notebook() {
  const group = new Group();
  box(group, 0x296b56, 3.2, 4.1, 0.5, 0, 0, 0, 0.18);
  box(group, shell, 3.08, 3.96, 0.34, 0, 0, 0.24, 0.11);
  box(group, porcelain, 3.07, 3.94, 0.07, 0, 0, 0.43);
  for (let i = 0; i < 8; i++) {
    const ring = new Mesh(new TorusGeometry(0.23, 0.057, 12, 32), plastic(ink));
    ring.rotation.y = Math.PI / 2;
    ring.position.set(-1.24 + i * 0.35, 1.85, 0.31);
    group.add(ring);
  }
  for (let i = 0; i < 7; i++) {
    box(
      group,
      i === 0 ? 0x76ac8b : 0xe2dacf,
      i === 0 ? 1.45 : 2.37,
      i === 0 ? 0.16 : 0.034,
      0.018,
      i === 0 ? -0.46 : 0,
      1.05 - i * 0.4,
      0.47,
    );
  }
  const magnifier = new Group();
  magnifier.name = "magnifier";
  group.add(magnifier);
  const lens = new Mesh(new TorusGeometry(0.76, 0.115, 24, 64), plastic(0x238464));
  lens.position.set(0.61, -0.14, 0.85);
  magnifier.add(lens);
  box(magnifier, ink, 0.34, 1.48, 0.34, 1.63, -1.23, 0.85, 0.16).rotation.z = 0.75;
  group.rotation.z = -0.18;
  return group;
}

function breakfast() {
  const group = new Group();
  const plate = new Mesh(new CylinderGeometry(2.38, 2.06, 0.26, 96), plastic(porcelain));
  group.add(plate);
  for (const r of [2.1, 2.22]) {
    const rim = new Mesh(new TorusGeometry(r, 0.037, 12, 96), plastic(tangerine));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.14;
    group.add(rim);
  }
  const toast = new Group();
  toast.name = "toast";
  group.add(toast);
  toast.rotation.y = -0.28;
  box(toast, 0xae5414, 2.48, 0.41, 2.42, 0, 0.36, 0, 0.19);
  box(toast, 0xffb959, 2.26, 0.18, 2.21, 0, 0.5, 0, 0.088);
  for (const [x, z, r] of [
    [-0.18, 0.3, 0.69],
    [0.34, -0.2, 0.71],
    [-0.42, -0.34, 0.56],
    [0.45, 0.43, 0.46],
  ]) {
    const white = new Mesh(new SphereGeometry(r, 48, 24), plastic(0xfffdf5));
    white.scale.y = 0.22;
    white.position.set(x, 0.63, z);
    toast.add(white);
  }
  const yolk = new Mesh(new SphereGeometry(0.51, 48, 24), plastic(0xff9607));
  yolk.scale.y = 0.76;
  yolk.position.y = 0.73;
  toast.add(yolk);
  group.rotation.x = 0.65;
  return group;
}

function floppy() {
  const disk = new Group();
  box(disk, 0x3568bc, 3.84, 3.97, 0.48, 0, 0, 0, 0.13);
  box(disk, 0x203757, 2.95, 1.65, 0.09, 0.13, 1.16, 0.22);
  const shutter = new Group();
  shutter.name = "shutter";
  disk.add(shutter);
  box(shutter, 0xcccdd2, 2.14, 1.61, 0.13, 0, 1.19, 0.25);
  box(shutter, ink, 0.45, 1.31, 0.04, 0.57, 1.17, 0.319);
  box(disk, porcelain, 2.89, 1.95, 0.06, 0, -0.93, 0.24);
  box(disk, tangerine, 2.89, 0.34, 0.06, 0, -1.73, 0.25);
  for (let i = 0; i < 3; i++) box(disk, 0xa2adb6, 2.55, 0.028, 0.015, 0, -0.38 - 0.39 * i, 0.27);
  for (const x of [-1.68, 1.68]) box(disk, ink, 0.23, 0.29, 0.04, x, -1.63, 0.24);
  disk.rotation.z = 0.14;
  return disk;
}

export const models = {
  top: computer,
  nubank: platform,
  ajudme: notebook,
  couvert: breakfast,
  antes: floppy,
};
