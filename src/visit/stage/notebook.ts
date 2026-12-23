import {
  BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  type Mesh,
  MeshPhysicalMaterial,
  NoColorSpace,
  Object3D,
  Plane,
  RepeatWrapping,
  Shape,
  SphereGeometry,
  type Texture,
  TorusGeometry,
  Vector2,
  Vector3,
  Vector4,
} from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { bake, beat, box, clamp, floor, hue, mix, paint, place, sight, Spring, texture, tint } from "./kit";
import type { Cue, Locale, Prop, Spot } from "./prop";
import { Tube } from "./tube";

const green = { deep: 0x123f33, cloth: 0x2b7259, leaf: 0x4f9f83, mint: 0xa9dcc4 };

// Pad space: origin near the middle of the page, y runs up the page, z comes towards the reader.
// Several of these are pasted into the shaders as they are, so keep their decimal point.
const lean = 0.28;
/** Angle between the two boards of the easel, and where on the rings the rear one hangs. */
const [wedge, perch] = [0.5, 1.1];
const [top, bottom] = [2, -2.3];
const [holes, pitch, count] = [1.77, 0.3, 14];
const coil = { y: 2.16, z: -0.24, r: 0.46 };
const [first, gap, indent] = [1.3, 0.36, -1.47];
const zoom = 1.5;
const bore = 0.82;
const hover = 0.5;
const rest = new Vector3(1.79, -0.01, hover);
/** Where the reader looks through the resting glass: it floats, so that is a little to its left. */
const aim = rest.x - 0.25;
const scale = 1.05;
const dots = 1024 / 4.3;

type Note = [written: string[], meant: string];

/** Three pages, top to bottom. The third note always takes two lines: the glass and the highlighter count on it. */
const notes: Record<Locale, Note[][]> = {
  pt: [
    [
      [["renovar o passaporte"], "viagem"],
      [["ligar pro dentista"], "saúde"],
      [["reservar uma mesa", "pra sexta"], "jantar"],
      [["trocar o pneu"], "carro"],
      [["comprar pão e leite"], "mercado"],
    ],
    [
      [["testar o modelo novo"], "IA"],
      [["só mais um commit"], "madrugada"],
      [["ligar pra casa", "no domingo"], "saudade"],
      [["ler os termos de uso"], "nunca"],
      [["começar na segunda"], "otimismo"],
    ],
    [
      [["ideia pra um app"], "mais um"],
      [["atualizar o site"], "este aqui"],
      [["arrumar um bug", "rapidinho"], "três horas"],
      [["backup das fotos"], "lembranças"],
      [["dormir cedo"], "amanhã"],
    ],
  ],
  en: [
    [
      [["renew my passport"], "travel"],
      [["call the dentist"], "health"],
      [["book a table", "for Friday"], "dinner"],
      [["change the tire"], "car"],
      [["buy bread and milk"], "groceries"],
    ],
    [
      [["try the new model"], "AI"],
      [["just one more commit"], "2 a.m."],
      [["call home", "on Sunday"], "family"],
      [["read the terms of use"], "never"],
      [["start on Monday"], "optimism"],
    ],
    [
      [["idea for an app"], "one more"],
      [["update the site"], "this one"],
      [["fix that bug", "real quick"], "three hours"],
      [["back up the photos"], "memories"],
      [["go to bed early"], "tomorrow"],
    ],
  ],
};
/** How many lines above the resting glass each note is. */
const above = [4, 2, 0, -3, -5];
/** The meanings of the three pages are drawn side by side, this far from the middle. */
const columns = [-1.6, 0, 1.6];

type Pair = [number, number];
type Three = [number, number, number];

const ease = (t: number) => t * t * (3 - 2 * t);

/** A board with round corners and soft edges, on a grid fine enough to bend. Its uv are its own x and y; the back's sit 12 to the right. */
function slab([w, h, t]: Three, [x, y, z]: Three, r: number, rows = 1) {
  const inset = (t < 0.04 ? [0, 0.4, 1] : [0, 0.08, 0.3, 0.62, 1]).map((k) => (k * t) / 2);
  inset.push(...[0.35, 0.68, 1].map((k) => k * r));
  inset.sort((a, b) => a - b);
  const lines = (size: number, parts: number) => [
    ...inset.map((d) => d - size / 2),
    ...Array.from({ length: parts - 1 }, (_, i) => (size / 2 - r) * ((2 * (i + 1)) / parts - 1)),
    ...inset.map((d) => size / 2 - d).reverse(),
  ];
  const [xs, ys] = [lines(w, 2), lines(h, rows)];
  const at: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (const side of [1, -1]) {
    const start = at.length / 3;
    ys.forEach((v, j) =>
      xs.forEach((u, i) => {
        const [dx, dy] = [Math.abs(u) - w / 2 + r, Math.abs(v) - h / 2 + r];
        const far = Math.max(dx, dy);
        const pull = dx > 0 && dy > 0 ? far / Math.hypot(dx, dy) : 1;
        const px = x + (dx > 0 ? Math.sign(u) * (w / 2 - r + dx * pull) : u);
        const py = y + (dy > 0 ? Math.sign(v) * (h / 2 - r + dy * pull) : v);
        const depth = r - far;
        const round = depth < t / 2 ? Math.sqrt(1 - (1 - (2 * depth) / t) ** 2) : 1;
        at.push(px, py, z + (side * t * round) / 2);
        uv.push(side > 0 ? px : 12 + px, py);
        if (!i || !j) return;
        const a = start + j * xs.length + i;
        const [b, c, d] = [a - 1, a - xs.length - 1, a - xs.length];
        index.push(...(side > 0 ? [c, d, a, c, a, b] : [c, a, d, c, b, a]));
      }),
    );
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(at, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

type Ink = Record<string, { value: unknown }>;

const rgb = (hex: number) => `vec3(${tint(hex).toArray().map((v) => v.toFixed(4))})`;

const punched = /* glsl */ `
  bool behind = vUv.x > 6.;
  vec2 at = behind ? vec2(12. - vUv.x, vUv.y) : vUv;
  vec2 hole = vec2((fract(at.x / ${pitch}) - .5) * ${pitch}, at.y - ${holes});
  if (length(hole) < .1 && abs(at.x) < 2.1) discard;`;

const page = /* glsl */ `
uniform sampler2D ink;
uniform sampler2D weave;
uniform vec3 tone;
uniform float ruled;
uniform vec4 strokes[2];
uniform float mark;
/** How much of the highlighter there is to see. The back of a page only has what soaked through. */
float felt = 1.;

float below(float edge, float value, float soft) { return clamp((edge - value) / soft + .5, 0., 1.); }

// The drawing is a soft field; cutting it at half height keeps letters sharp at any size.
float written(vec2 at, vec3 pick, float blur) {
  float soft = clamp(length(fwidth(at)) * 34., .08, .5) + blur * .12;
  float field = dot(texture2D(ink, (at + vec2(2.15, 2.3)) / 4.3, .4 + blur).rgb, pick);
  return smoothstep(.5 - soft, .5 + soft * .6, field);
}

vec3 sheet(vec2 at) {
  vec2 fine = fwidth(at);
  vec3 color = ${rgb(0xfffaf0)} * (.955 + .09 * texture2D(weave, at * .9).g);
  float row = (${first} - at.y) / ${gap};
  float rule = abs(fract(row + .5) - .5) * ${gap};
  color = mix(color, ${rgb(0x9fcdb9)}, ruled * .8 * below(.007, rule, fine.y) * step(-.7, row));
  color = mix(color, ${rgb(0xe3b7a2)}, ruled * .8 * below(.008, abs(at.x + 1.72), fine.x));
  // Where it tears off, and the shade of the wire.
  color *= 1. - .3 * below(.006, abs(at.y - 1.605), fine.y) * mix(step(.4, fract(at.x / .06)), .6, smoothstep(.01, .03, fine.x));
  vec2 hole = vec2((fract(at.x / ${pitch}) - .5) * ${pitch}, at.y - ${holes});
  color *= 1. - .1 * smoothstep(1.3, 2., at.y) - .3 * smoothstep(.2, .1, length(hole));
  for (int i = 0; i < 2; i++) {
    vec4 s = strokes[i];
    float y = at.y - s.z + .007 * sin(at.x * 5.) + .004 * sin(at.x * 17.);
    float x = at.x - y * .3;
    float body = below(min(s.y, s.x + mark - s.w), x, fine.x) * below(-s.x, -x, fine.x) * below(.1, abs(y), fine.y);
    float grain = .82 + .5 * (texture2D(weave, vec2(at.x * .05 + s.z, y * 1.6)).g - .5) + .14 * smoothstep(.07, .095, abs(y)) + .16 * smoothstep(.06, .0, x - s.x);
    color *= mix(vec3(1.), vec3(1., .3, .06), step(s.w + .001, mark) * body * grain * felt);
  }
  return color;
}`;

/** Tilts a normal as if the surface rose by `slope` along its own x and y. */
const relief = /* glsl */ `
vec3 rise(vec3 n, vec2 slope) {
  vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
  vec2 ux = dFdx(vUv), uy = dFdy(vUv);
  vec3 a = cross(py, n), b = cross(n, px);
  vec3 t = a * ux.x + b * uy.x, s = a * ux.y + b * uy.y;
  return normalize(n - (t * slope.x + s * slope.y) * inversesqrt(max(dot(t, t), 1e-20)));
}`;

/** Paper. Rules, ink and highlighter are worked out per pixel, so they stay crisp up close. */
function paper(ink: Ink) {
  const material = new MeshPhysicalMaterial({ roughness: 0.96, envMapIntensity: 0.92 });
  material.defines!.USE_UV = "";
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, ink);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${page}\nuniform vec3 pick;\nuniform vec3 back;\nuniform vec3 shade;`)
      .replace("#include <map_fragment>", `${punched}
        if (behind) felt = .22;
        diffuseColor.rgb = mix(sheet(at), tone, written(at, behind ? back : pick, 0.));
        // A magnifier keeps the light from most of its shadow and gathers it in the middle.
        float d = length(at - shade.xy);
        float core = smoothstep(.62, .52, d);
        diffuseColor.rgb *= 1. - shade.z * smoothstep(1., .74, d) * (1. - core) * vec3(.8, 1., 1.15);
        totalEmissiveRadiance += shade.z * vec3(1., .93, .8) * (.35 * core + .9 * exp(-pow((d - .55) / .035, 2.)));`);
  };
  return material;
}

/** Book cloth. With \`trim\` it is the cover: stitched, with brass where hands and tables wear it, a label, and lined on the inside. */
function cloth(weave: Texture, trim?: Ink) {
  const material = new MeshPhysicalMaterial({ color: green.cloth, bumpMap: weave, bumpScale: 1.1, roughness: 0.86, sheen: 0.55, sheenRoughness: 0.5, sheenColor: green.mint });
  Object.assign(material.defines!, { USE_UV: "" }, trim && { TRIM: "" });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, trim);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <bumpmap_pars_fragment>", `#include <bumpmap_pars_fragment>\n#ifdef TRIM\n${page}\n${relief}\n#endif`)
      .replace("#include <map_fragment>", /* glsl */ `${punched}
        diffuseColor.rgb *= (.62 + .62 * texture2D(bumpMap, vBumpMapUv).r) * (.9 + .2 * texture2D(bumpMap, vBumpMapUv * .13).g);
        #ifdef TRIM
          float fine = max(fwidth(at.x), fwidth(at.y));
          vec2 side = vec2(at.x < 0. ? -1. : 1., at.y < -.15 ? -1. : 1.);
          vec2 from = abs(at - vec2(0., -.15)) - vec2(1.97, 1.98);
          bool bend = min(from.x, from.y) > 0.;
          vec2 away = bend ? normalize(from) : from.x > from.y ? vec2(1., 0.) : vec2(0., 1.);
          vec2 along = bend ? vec2(-away.y, away.x) : away.yx;
          float edge = (bend ? length(from) : max(from.x, from.y)) - .24;
          // The running stitch, sunk into the cloth.
          float run = bend ? atan(from.y, from.x) / 1.5708 : from.x > from.y ? (from.y + 1.98) / .132 : (from.x + 1.97) / .13133;
          vec2 thread = vec2((fract(run) - .5) * (bend ? .173 : .132), edge + .13);
          vec2 skin = vec2(max(abs(thread.x) - .034, 0.) * sign(thread.x), thread.y) / .0135;
          float yarn = below(1., length(skin), fine / .0135);
          vec2 slope = -skin * yarn / sqrt(max(.15, 1. - dot(skin, skin))) + (1. - yarn) * vec2(0., thread.y * 16. * exp(-thread.y * thread.y * 1200.));
          slope = side * (along * slope.x + away * slope.y);
          diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .45 * exp(-thread.y * thread.y * 1600.)), ${rgb(0xb9d6c4)}, yarn);
          // Brass on the corners that touch the table, and round every hole.
          vec2 inward = .24 - from;
          float cut = (inward.x + inward.y - .7) * .7071;
          vec2 rivet = (inward - .21) / .05;
          float brass = at.y < -.15 ? below(0., cut, fine) : 0.;
          slope = mix(slope, side * (vec2(.8) * smoothstep(-.03, -.004, cut) + step(dot(rivet, rivet), 1.) * rivet / sqrt(1.15 - min(1., dot(rivet, rivet)))), brass);
          float lip = length(hole);
          float eyelet = abs(at.x) < 2.1 ? below(.145, lip, fine) : 0.;
          float bead = clamp((lip - .12) / .024, -1., 1.);
          slope = mix(slope, -hole / lip * bead / sqrt(1.2 - bead * bead), eyelet);
          brass = max(brass, eyelet);
          diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .4 * smoothstep(.045, 0., min(at.y < -.15 ? cut : 1., lip - .145))), ${rgb(hue.brass)}, brass);
          // The label outside, the lining inside.
          vec2 tag = abs(at - vec2(-.45, .45)) - vec2(.95, .55);
          float card = length(max(tag, 0.)) + min(max(tag.x, tag.y), 0.) - .1;
          float smoothed = behind ? below(-.19, edge, fine) * (1. - brass) : below(0., card, fine);
          diffuseColor.rgb *= 1. - .35 * smoothstep(.04, 0., behind ? edge + .19 : card);
          diffuseColor.rgb = mix(diffuseColor.rgb, behind ? ${rgb(0xcfe6d6)} : mix(sheet(at), tone, written(at, vec3(0., 0., 1.), 0.)), smoothed);
          slope *= 1. - smoothed;
          if (behind) slope.x = -slope.x;
          smoothed = max(smoothed, brass);
        #endif`)
      .replace("#include <clearcoat_normal_fragment_begin>", /* glsl */ `#include <clearcoat_normal_fragment_begin>
        #ifdef TRIM
          normal = rise(mix(normal, nonPerturbedNormal, max(smoothed, yarn)), slope);
          metalnessFactor = brass;
          roughnessFactor = mix(roughnessFactor, .26, brass);
        #endif`)
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n#ifdef TRIM\nmaterial.sheenColor *= 1. - smoothed;\n#endif");
  };
  return material;
}

/** Red is book cloth, thread by thread, with the uneven yarn of linen. Green is paper fibre. */
function fabric() {
  const random = (n: number) => Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1;
  const size = 512;
  const uneven = Float32Array.from({ length: 128 * 8 }, (_, i) => random(i + 1));
  const round = Array.from({ length: 8 }, (_, i) => Math.sin(((i + 0.5) / 8) * Math.PI));
  const map = texture(size, size, (ctx) => {
    ctx.fillStyle = "rgb(0 128 0)";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 700; i++) {
      const [x, y, turn] = [random(i) * size, random(i + 0.3) * size, random(i + 0.6) * 6.3];
      ctx.strokeStyle = i % 2 ? "rgb(0 255 0 / .2)" : "rgb(0 0 0 / .2)";
      ctx.lineWidth = 0.8 + 2 * random(i + 0.9);
      for (const dx of [0, size]) {
        for (const dy of [0, size]) {
          ctx.beginPath();
          ctx.arc(x - dx, y - dy, 10 + 40 * random(i + 0.1), turn, turn + 0.9);
          ctx.stroke();
        }
      }
    }
    const tile = ctx.getImageData(0, 0, size, size);
    for (let i = 0; i < size * size; i++) {
      const [x, y] = [i % size, i >> 9];
      const warp = ((x >> 3) + (y >> 3)) % 2;
      const [across, along] = warp ? [x, y] : [y, x];
      const thread = ((across >> 3) + warp * 64) * 8;
      const knot = along >> 6;
      const yarn = mix(uneven[thread + knot], uneven[thread + ((knot + 1) % 8)], ease((along % 64) / 64));
      tile.data[i * 4] = 255 * (0.3 + 0.36 * round[across % 8] * (0.55 + 0.45 * round[along % 8]) + 0.3 * yarn);
    }
    ctx.putImageData(tile, 0, 0);
  });
  map.colorSpace = NoColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  return map;
}

/** What the glass shows: the page under it, enlarged, with every note replaced by what it means. A flat disc that bends and reflects light like a thick lens. */
function glass(ink: Ink) {
  const material = new MeshPhysicalMaterial({
    roughness: 0.96,
    envMapIntensity: 0.92,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    side: DoubleSide,
    forceSinglePass: true,
    transparent: true,
    premultipliedAlpha: true,
  });
  const shared = "\nvarying vec2 disc;\nvarying vec3 line;";
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, ink);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>${shared}`)
      .replace("#include <project_vertex>", "#include <project_vertex>\ndisc = position.xy;\nline = mvPosition.xyz * mat3(modelViewMatrix);");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${page}${shared}\nuniform mat4 pose;\nuniform float sense;\nuniform float sharp;\nuniform float column;\nuniform float glint;\nuniform mat3 normalMatrix;`)
      .replace(
        "#include <map_fragment>",
        /* glsl */ `float r = length(disc) / ${bore};
        vec3 gaze = mat3(pose) * line;
        vec2 slant = clamp(gaze.xy / min(gaze.z, -.3 * length(gaze)), -1.6, 1.6);
        vec2 under = pose[3].xy - slant * ${hover};
        vec3 spot = mat3(pose) * vec3(disc, 0.);
        vec2 away = (spot.xy - slant * spot.z) / ${zoom};
        // A word keeps to the middle of the glass while the lens is over its note, then blurs and makes way for the next one.
        float row = (${first + 0.085} - under.y) / ${gap};
        vec3 note = row < 1. ? vec3(0., -1., 1.) : row < 3. ? vec3(2., 1., 3.) : row < 6. ? vec3(4., 3., 6.) : row < 8. ? vec3(7., 6., 8.) : vec3(9., 8., 10.);
        float t = clamp((2. * row - note.y - note.z) / (note.z - note.y), -1., 1.);
        float slide = pow(abs(t), 5.) * ((t < 0. ? note.y : note.z) - note.x);
        vec2 word = vec2(clamp(mix(${aim}, under.x, .985) + .025, -1.4, 1.565), (slide + note.x - row) * ${gap});
        float blur = max(1. - sharp, smoothstep(.5, 1., abs(t)));
        vec3 seen;
        vec2 at;
        // Glass bends every colour a little differently towards its rim.
        for (int i = 2; i >= 0; i--) {
          at = under + away * (1. + .06 * r * r + (.2 + .05 * float(1 - i)) * pow(r, 8.));
          float focus = smoothstep(.56, .4, abs(at.y - under.y)) * (1. - blur);
          seen[i] = mix(sheet(at), tone, focus * written(at - word + vec2(column, 0.), vec3(0., 1., 0.), blur * 3.))[i];
        }
        diffuseColor.rgb = seen * mix(vec3(1.), vec3(.42, .5, .47), smoothstep(.8, 1., r));
        vec2 rim = vec2(2.1, 2.15) - abs(at + vec2(0., .15));
        diffuseColor.a = gl_FrontFacing ? clamp(min(min(rim.x, rim.y), sense * 1.1 - r) / fwidth(at.x) + .5, 0., 1.) : 0.;`,
      )
      .replace("#include <clearcoat_normal_fragment_begin>", `vec3 clearcoatNormal = normalize(normalMatrix * vec3(disc * .28 * pow(r, 5.6), 1.)) * faceDirection;`)
      .replace("totalDiffuse + totalSpecular + totalEmissiveRadiance;", "(totalDiffuse + totalSpecular + totalEmissiveRadiance) * step(.001, diffuseColor.a);")
      .replace(
        "#include <premultiplied_alpha_fragment>",
        /* glsl */ `if (diffuseColor.a > 0.) gl_FragColor.rgb *= diffuseColor.a;
        gl_FragColor.rgb += .8 * smoothstep(.2, 0., abs(disc.x + disc.y * .5 - glint));
        gl_FragColor.a = max(gl_FragColor.a, max(dot(gl_FragColor.rgb, vec3(.33)), .16 * smoothstep(.6, 1., r)));`,
      );
  };
  return material;
}

/** Three drawings share one texture, one per colour channel. */
function drawing(draw: (ctx: CanvasRenderingContext2D) => void) {
  const map = texture(1024, 1024, draw);
  map.colorSpace = NoColorSpace;
  return map;
}

function wipe(ctx: CanvasRenderingContext2D) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.globalCompositeOperation = "lighter";
}

/** One page of notes, in one colour channel. Returns how long the two lines of the key note are. */
function write(ctx: CanvasRenderingContext2D, color: string, page: Note[]) {
  const widths: number[] = [];
  const hand = (0.355 * dots) / 72;
  let y = (top - first) * dots;
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  for (const [written] of page) {
    ctx.beginPath();
    ctx.arc((indent + 2.02) * dots, y - 0.09 * dots, 0.034 * dots, 0, 7);
    ctx.fill();
    written.forEach((line, i) => {
      // Set smaller and enlarged: the typeface then gives its sturdier cut, which holds up on a phone.
      ctx.font = '500 72px "Fraunces Variable"';
      ctx.setTransform(hand, 0, 0, hand, (indent + 2.15) * dots, y + i * gap * dots);
      ctx.fillText(line, 0, 0);
      if (written.length > 1) widths.push((ctx.measureText(line).width * hand) / dots);
      ctx.resetTransform();
    });
    y += (written.length + 1) * gap * dots;
  }
  return widths;
}

/** What the notes of a page mean, each at the height of its note. */
function mean(ctx: CanvasRenderingContext2D, column: number, page: Note[]) {
  let y = (top - first) * dots;
  ctx.fillStyle = "#0f0";
  ctx.textAlign = "center";
  ctx.font = '500 90px "Fraunces Variable"';
  for (const [written, meant] of page) {
    const fit = Math.min(1, (0.95 * dots) / ctx.measureText(meant).width);
    ctx.setTransform(fit, 0, 0, fit, 512 + column * dots, y);
    ctx.fillText(meant, 0, 0);
    ctx.resetTransform();
    y += (written.length + 1) * gap * dots;
  }
}

/** A pen that is pressed a little harder on its way down. */
function pen(ctx: CanvasRenderingContext2D, color: string) {
  ctx.setTransform(dots, 0, 0, -dots, 2.15 * dots, top * dots);
  ctx.strokeStyle = ctx.fillStyle = color;
  return (width: number, ...points: Pair[]) => {
    const curve = new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y)), false, "centripetal");
    const spots = curve.getPoints(points.length * 14);
    spots.forEach((spot, i) => {
      const fall = i ? clamp((spots[i - 1].y - spot.y) / (spots[i - 1].distanceTo(spot) || 1)) : 0;
      ctx.lineCap = "round";
      ctx.lineWidth = width * (0.8 + 0.35 * fall + 0.12 * Math.sin(i * 0.7 + spot.x * 9));
      ctx.beginPath();
      ctx.moveTo(spots[Math.max(0, i - 1)].x, spots[Math.max(0, i - 1)].y);
      ctx.lineTo(spot.x, spot.y);
      ctx.stroke();
    });
  };
}

const wave = (x: number, y: number, length: number): Pair[] =>
  Array.from({ length: Math.round(length * 11) }, (_, i) => [x + i / 11, y + Math.sin(i * 2.1 + y * 9) * 0.03]);

/** The cover's label, and the bar code on the back of the easel. */
function print(ctx: CanvasRenderingContext2D) {
  const draw = pen(ctx, "#00f");
  for (const [width, inset] of [[0.034, 0.1], [0.012, 0.16]]) {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.roundRect(-1.5 + inset, -0.2 + inset, 2.1 - inset * 2, 1.3 - inset * 2, 0.12 - inset * 0.4);
    ctx.stroke();
  }
  for (const y of [0.56, 0.24]) draw(0.014, [-1.12, y], [0.22, y]);
  draw(0.03, ...wave(-1.04, 0.66, 0.85));
  ctx.lineCap = "butt";
  for (let i = 0, x = 0.62; x < 1.5; i++) {
    const width = 0.012 * (1 + ((i * i * 7) % 5 >> 1));
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x + width / 2, -1.32);
    ctx.lineTo(x + width / 2, i % 9 ? -1.62 : -1.68);
    ctx.stroke();
    x += width + 0.013 * (1 + ((i * 3) % 4 >> 1));
  }
}

/** The computer from the first screen, on the back of every page. */
function portrait(ctx: CanvasRenderingContext2D) {
  const draw = pen(ctx, "#00f");
  ctx.lineWidth = 0.04;
  ctx.beginPath();
  ctx.roundRect(-0.95, -0.75, 1.9, 1.75, 0.2);
  ctx.roundRect(-0.7, -0.2, 1.4, 0.98, 0.12);
  ctx.roundRect(-1.15, -1.3, 2.3, 0.4, 0.1);
  ctx.stroke();
  for (const x of [-0.28, 0.28]) draw(0.07, [x, 0.52], [x, 0.3]);
  draw(0.05, [-0.24, 0.1], [0, -0.06], [0.24, 0.1]);
  draw(0.04, [0.3, -0.48], [0.7, -0.48]);
}

/** Pages nobody reads: a shopping list and a chart, and a cup. */
function doodle(ctx: CanvasRenderingContext2D) {
  wipe(ctx);
  let draw = pen(ctx, "#f00");
  [1.5, 1.05, 2.1, 1.3, 1.75, 0.9].forEach((length, i) => {
    const y = 1.2 - i * 0.4;
    draw(0.03, [-1.5, y - 0.09], [-1.5, y + 0.11], [-1.3, y + 0.1], [-1.29, y - 0.1], [-1.5, y - 0.09]);
    if (i % 3 < 2) draw(0.045, [-1.47, y + 0.02], [-1.4, y - 0.07], [-1.38, y - 0.05], [-1.2, y + 0.2]);
    draw(0.034, ...wave(-1.05, y, length));
  });
  draw(0.03, [0.5, -0.75], [0.5, -1.95], [1.8, -1.95]);
  draw(0.045, [0.6, -1.75], [0.85, -1.4], [1.1, -1.6], [1.35, -1.1], [1.75, -0.85]);

  draw = pen(ctx, "#0f0");
  draw(0.04, [-0.75, 0.2], [-0.72, -0.75], [-0.4, -0.95], [0.3, -0.95], [0.6, -0.75], [0.62, 0.2]);
  draw(0.04, [-0.75, 0.2], [-0.1, 0.36], [0.62, 0.2], [-0.1, 0.05], [-0.75, 0.2]);
  draw(0.04, [0.62, 0], [1.1, 0.1], [1.05, -0.5], [0.6, -0.6]);
  for (const x of [-0.4, 0, 0.4]) draw(0.034, [x, 0.5], [x + 0.14, 0.7], [x - 0.1, 0.9], [x + 0.08, 1.15]);
  draw(0.034, [-1.2, -1.05], [-0.1, -1.22], [1.1, -1.05]);
  draw(0.034, ...wave(-1.45, 1.25, 0.9));
  draw(0.034, ...wave(-1.45, -1.65, 2.6));
  portrait(ctx);
}

const steps = 80;
const reach = holes - bottom;

/** Something hung on the wire that can be thrown over it: two bends run from its free end up to the rings, a wide one in front and a tight one over the top. */
function leaf(mesh: Mesh, z: number, behind: number, [wide, tight]: Pair, twist: number) {
  const flat = mesh.geometry.clone().attributes;
  const { position, normal } = mesh.geometry.attributes;
  // Where the left and the right edge are, and which way they face: y, z, cosine and sine for every step down the sheet.
  const [left, right] = [new Float32Array((steps + 1) * 4), new Float32Array((steps + 1) * 4)];
  const from = { a: Math.atan2(z - coil.z, coil.y - holes), r: Math.hypot(z - coil.z, coil.y - holes) };
  const to = { a: 2 * Math.PI + Math.asin(Math.sin(wedge - perch) - behind / coil.r) - wedge, r: coil.r };
  const [w1, w2] = [Math.PI * wide, (Math.PI - wedge) * tight];
  let [turned, curled] = [-1, 0];
  let [b1, b2, hook, root] = [0, 0, 0, 0];
  let [step, part, share] = [0, 0, 0];

  const angle = (s: number) =>
    Math.PI * ease(clamp((s - b1) / w1)) + (Math.PI - wedge) * ease(clamp((s - b2) / w2)) + hook * (s / reach) ** 4;

  function profile(out: Float32Array, turn: number, curl: number) {
    b1 = mix(reach, -w1 - w2, turn);
    b2 = b1 + w1 + Math.max(0, b1);
    hook = curl;
    root = angle(0) / (2 * Math.PI - wedge);
    const a = mix(from.a, to.a, root);
    const r = mix(from.r, to.r, root);
    const ds = reach / steps;
    let y = coil.y - r * Math.cos(a);
    let depth = coil.z + r * Math.sin(a);
    for (let i = 0; i <= steps; i++) {
      out[i * 4] = y;
      out[i * 4 + 1] = depth;
      out[i * 4 + 2] = Math.cos(angle(i * ds));
      out[i * 4 + 3] = Math.sin(angle(i * ds));
      y -= Math.cos(angle((i + 0.5) * ds)) * ds;
      depth += Math.sin(angle((i + 0.5) * ds)) * ds;
    }
  }

  const read = (k: number) =>
    mix(mix(left[step + k], left[step + k + 4], part), mix(right[step + k], right[step + k + 4], part), share);

  return (turn: number, curl = 0) => {
    if (turn === turned && curl === curled) return;
    turned = turn;
    curled = curl;
    const skew = twist * Math.sin(turn * Math.PI);
    profile(left, clamp(turn - skew), curl * 0.4);
    profile(right, clamp(turn + skew), curl);
    for (let i = 0; i < position.count; i++) {
      const x = flat.position.getX(i);
      const down = holes - flat.position.getY(i);
      const s = clamp(down, 0, reach);
      const row = Math.min(steps - 1, Math.floor((s / reach) * steps));
      step = row * 4;
      part = (s / reach) * steps - row;
      share = x / 4.4 + 0.5;
      const cos = read(2);
      const sin = read(3);
      const off = flat.position.getZ(i) - z;
      // By the time the wire comes out at the back it has moved on a little.
      position.setXYZ(i, x + 0.06 * root, read(0) - cos * (down - s) + sin * off, read(1) + sin * (down - s) + cos * off);
      const ny = flat.normal.getY(i);
      const nz = flat.normal.getZ(i);
      const slope = ((right[step] - left[step]) * sin + (right[step + 1] - left[step + 1]) * cos) / 4.4;
      normal.setXYZ(i, flat.normal.getX(i) - nz * slope, ny * cos + nz * sin, nz * cos - ny * sin);
    }
    position.needsUpdate = normal.needsUpdate = true;
  };
}

const lathe = (points: Pair[], segments = 56) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), segments);

function magnifier(ink: Ink) {
  const lens = new Group();
  const steel = new MeshPhysicalMaterial({ color: hue.steel, metalness: 1, roughness: 0.13 });
  const lacquer = new MeshPhysicalMaterial({ color: hue.ink, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.05 });
  const bead = Array.from({ length: 9 }, (_, i): Pair => [0.926 + 0.056 * Math.cos((i * Math.PI) / 8), 0.064 + 0.062 * Math.sin((i * Math.PI) / 8)]);
  const half: Pair[] = [[0.988, 0.03], [0.982, 0.04], [0.968, 0.044], [0.968, 0.06], ...bead];
  const ring = [...half.map(([x, y]): Pair => [x, -y]).reverse(), ...half, [0.87, -0.064] as Pair];
  place(lens, toCreasedNormals(lathe(ring, 96), 0.55), steel).rotation.x = Math.PI / 2;
  place(lens, lathe([[0.88, 0.088], [0.85, 0.074], [0.826, 0.04], [0.816, 0], [0.826, -0.05], [0.85, -0.08], [0.88, -0.09]], 96), lacquer).rotation.x = Math.PI / 2;
  place(lens, new CircleGeometry(bore, 72), glass({ ...ink, pose: { value: lens.matrix } })).castShadow = false;

  const grip = new Group();
  grip.rotation.z = -0.698;
  lens.add(grip);
  place(grip, toCreasedNormals(lathe([[0.06, 0.95], [0.062, 0.99], [0.1, 0.995], [0.114, 1.008], [0.114, 1.03], [0.1, 1.044], [0.084, 1.052], [0.084, 1.07], [0.112, 1.08], [0.132, 1.1], [0.142, 1.14], [0.145, 1.25], [0.137, 1.262], [0.137, 1.276], [0.147, 1.288], [0.147, 1.33], [0.136, 1.345], [0.11, 1.35]]), 0.7), paint(hue.brass, "metal"));
  place(grip, lathe([[0.11, 1.34], [0.126, 1.348], [0.134, 1.37], [0.152, 1.52], [0.174, 1.76], [0.186, 1.98], [0.183, 2.18], [0.168, 2.36], [0.158, 2.44], [0.15, 2.47]]), lacquer);
  place(grip, toCreasedNormals(lathe([[0.14, 2.44], [0.168, 2.445], [0.18, 2.456], [0.18, 2.47], [0.196, 2.48], [0.205, 2.495], [0.205, 2.536], [0.196, 2.556], [0.17, 2.564], [0.1, 2.564]]), 0.6), steel);
  place(grip, new TorusGeometry(0.115, 0.036, 12, 40), paint(hue.coal, "rubber"), 0, 2.56, 0).rotation.x = Math.PI / 2;
  place(grip, new CircleGeometry(0.1, 24).rotateX(-Math.PI / 2), paint(hue.coal, "matte"), 0, 2.562, 0);
  const socket = new Object3D();
  socket.position.y = 2.57;
  grip.add(socket);
  return { lens, socket };
}

/** One long helix through every hole. Past the last one it comes over the top once more, lets go and becomes the cable to the next chapter. */
function binding(parent: Group) {
  const red = paint(hue.tangerine, "rubber");
  const per = 44;
  const line: Vector3[] = [];
  for (let i = -per / 2; i <= (count - 0.42) * per; i++) {
    const a = 0.45 - (i / per) * Math.PI * 2;
    line.push(new Vector3((i / per - (count - 1) / 2) * pitch - 0.04, coil.y - coil.r * Math.cos(a), coil.z + coil.r * Math.sin(a)));
  }
  const loose = new CatmullRomCurve3(
    [...line.slice(-5), ...([[2.3, 2.24, 0.16], [2.44, 1.86, 0.1], [2.48, 1.3, -0.12], [2.47, 0.72, -0.36], [2.58, 0.24, -0.53], [2.84, 0.02, -0.6], [3.12, 0, -0.6]] as Three[]).map((at) => new Vector3(...at))],
    false,
    "centripetal",
  );
  line.push(...loose.getPoints(110).slice(41));
  const wire = new Tube(line.length, 12, red);
  wire.set(line, 0.055);
  wire.mesh.castShadow = wire.mesh.receiveShadow = true;
  parent.add(wire.mesh);
  place(parent, new SphereGeometry(0.055, 12, 8), red, ...line[0].toArray());
  const outlet = new Object3D();
  outlet.position.copy(line[line.length - 1]);
  outlet.rotation.z = -Math.PI / 2;
  parent.add(outlet);
  place(outlet, new CircleGeometry(0.055, 20).rotateX(-Math.PI / 2), red);
  return outlet;
}

/** The index inside the pad: every note is a dot, and notes that mean similar things are neighbours. */
function constellation(weave: Texture) {
  const layer = new Group();
  const film = cloth(weave);
  film.setValues({ color: green.mint, transparent: true, opacity: 0.6, roughness: 0.3, clearcoat: 0.6, sheen: 0, bumpScale: 0 });
  place(layer, slab([4.2, 4.3, 0.02], [0, -0.15, 0], 0.16), film);
  const stars = Array.from({ length: 54 }, (_, i) => {
    const [cos, sin, r] = [Math.cos(i * 2.4), Math.sin(i * 2.4), Math.sqrt((i + 0.6) / 54) * 1.72];
    const square = Math.max(Math.abs(cos), Math.abs(sin)) ** 0.6;
    return new Vector3((cos * r) / square + 0.15 * Math.sin(i * 5.1), (sin * r) / square - 0.28 + 0.15 * Math.cos(i * 3.7), 0.02);
  });
  const found = stars.reduce((best, star, i) => (star.distanceTo(rest) < stars[best].distanceTo(rest) ? i : best), 0);
  stars.forEach((star, i) => {
    const size = i === found ? 0.13 : 0.045 + 0.03 * Math.abs(Math.sin(i * 9.7));
    place(layer, new CylinderGeometry(size, size, 0.03, 20).rotateX(Math.PI / 2), paint(i === found ? hue.tangerine : green.deep), star.x, star.y, star.z);
    for (const other of stars.slice(0, i)) {
      const length = star.distanceTo(other);
      if (length > 0.56) continue;
      const link = box(layer, paint(green.deep), [length, 0.014, 0.012], [(star.x + other.x) / 2, (star.y + other.y) / 2, 0.016], 0.004, 1);
      link.rotation.z = Math.atan2(star.y - other.y, star.x - other.x);
    }
  });
  return layer;
}

/** A ribbon with a notched end, the sign for "this one". */
function flag() {
  const shape = new Shape([[0.4, -0.15], [-0.4, -0.15], [-0.28, 0], [-0.4, 0.15], [0.4, 0.15]].map(([x, y]) => new Vector2(x, y)));
  return new ExtrudeGeometry(shape, { depth: 0.008, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 });
}

const point = new Vector3();
/** Where the lens waits, then in turn over the dentist, over the tire and back up to the table. */
const path = new CatmullRomCurve3(
  ([[2.65, 1, 1.9], [1.7, 1.12, 1.1], [0.7, 0.71, hover], [-0.3, -0.25, hover], [0.2, -1.09, hover], [1.25, -0.9, hover]] as Three[])
    .map((p) => new Vector3(...p))
    .concat(rest),
);
const stops = [0.38, 0.52, 0.66, 0.8];
/** Where it goes while a page flies over. */
const away = path.points[0];
/** Towards the key light of the page. */
const sun = [-0.55, 1.15, 1];

export function notebook(): Prop {
  const group = new Group();
  const rig = new Group();
  const pad = new Group();
  pad.position.set(-0.8, -0.42, 0);
  pad.rotation.x = -lean;
  group.add(rig);
  rig.add(pad);
  const [stand, block, front] = [new Group(), new Group(), new Group()];
  const weave = fabric();
  const index = constellation(weave);
  pad.add(stand, block, index, front);

  const book = cloth(weave);
  // The first two pages and their backs, then the last page, all the meanings and the print on the cover.
  const inks = [drawing(wipe), drawing(wipe)];
  const none = { value: new Vector3() };
  const still = { value: [new Vector4(), new Vector4()] };
  const base: Ink = { shade: none, weave: { value: weave }, ink: { value: inks[1] }, tone: { value: tint(hue.ink) }, ruled: { value: 1 }, strokes: still, mark: { value: 0 }, pick: none, back: none };
  const channel = (i: number) => ({ value: new Vector3().setComponent(i, 1) });

  const printed: Ink = { ...base, tone: { value: tint(green.deep) }, ruled: { value: 0 } };

  // The easel: front board, rear board, and the strip on the table that joins them.
  const level = (y: number, z: number) => y * Math.cos(lean) + z * Math.sin(lean);
  const foot = level(-2.52, -0.488);
  place(stand, slab([4.5, 4.72, 0.11], [0, -0.16, -0.488], 0.24), book);
  const strut = new Group();
  strut.position.set(0, coil.y - coil.r * Math.cos(perch), coil.z - coil.r * Math.sin(perch));
  strut.rotation.x = wedge;
  stand.add(strut);
  const leg = (level(strut.position.y, strut.position.z) - foot) / Math.cos(wedge - lean);
  place(strut, slab([4.5, leg + 0.13, 0.11], [0, holes + (0.13 - leg) / 2, 0], 0.24), book, 0, -holes, 0);
  place(strut, slab([1.16, 0.66, 0.012], [-1.06, -1.5, -0.059], 0.07), paper({ ...printed, back: channel(2) }), 0, -holes, 0);
  place(rig, slab([4.5, 2.62, 0.11], [0, 0, 0], 0.12), book, pad.position.x, pad.position.y + foot - 0.035, -0.95).rotation.x = -Math.PI / 2;

  const sheets = Array.from({ length: 13 }, (_, i) => slab([4.2, 4.3, 0.025], [Math.sin(i * 7.3) * 0.014, Math.cos(i * 4.1) * 0.014 - 0.15, -0.062 - i * 0.029], 0.16));
  place(block, mergeGeometries(sheets), paper({ ...base, ruled: { value: 0 } }));
  const outlet = binding(block);

  const shade = { value: new Vector3() };
  const pages = [0, 1, 2].map((i) => {
    const strokes = { value: [new Vector4(), new Vector4()] };
    const mark = { value: 0 };
    const ink = { value: inks[i >> 1] };
    const z = i * -0.013;
    const sheet = place(front, slab([4.2, 4.3, 0.012], [Math.sin(i * 4) * 0.012, Math.sin(i * 2.6) * 0.014 - 0.15, z], 0.16, 40), paper({ ...base, ink, strokes, mark, shade, pick: channel(i % 2), back: channel(2) }));
    return {
      sheet,
      strokes,
      mark,
      /** The highlighter as the glass shows it. */
      seen: [new Vector4(), new Vector4()],
      bend: leaf(sheet, z, i ? 0.2 : 0.19, [0.42, 0.62], 0.07),
    };
  });
  const tab = place(front, flag(), paint(hue.tangerine, "matte"), 0, -0.13, -0.047);

  const scribbles = { value: drawing(doodle) };
  const cover = place(stand, slab([4.42, 4.44, 0.09], [0, -0.15, 0.085], 0.24, 40), cloth(weave, printed));
  const [listed, sketched] = [0.028, 0.014].map((z, i) =>
    place(stand, slab([4.2, 4.3, 0.012], [0, -0.15, z], 0.16, 40), paper({ ...base, ink: scribbles, pick: channel(i), back: channel(2) })),
  );
  const leaves = [leaf(cover, 0.085, 0.105, [0.7, 0.5], 0.015), leaf(listed, 0.028, 0.164, [0.42, 0.62], 0.05), leaf(sketched, 0.014, 0.178, [0.42, 0.6], 0.05)];
  for (const mesh of [...pages.map(({ sheet }) => sheet), tab, cover, listed, sketched]) {
    mesh.name = "moves";
    mesh.frustumCulled = false;
  }

  const sense = { value: 0 };
  const sharp = { value: 0 };
  const glint = { value: -2 };
  const column = { value: 0 };
  const strokes = { value: pages[0].seen };
  const mark = { value: 0 };
  const { lens, socket } = magnifier({ ...base, tone: { value: tint(green.deep) }, strokes, mark, sense, sharp, glint, column });
  pad.add(lens);

  floor(rig, 5.6, pad.position.y + foot - 0.092, [
    [5.8, 4, pad.position.x, -0.95],
    [4.9, 2.9, pad.position.x, -0.95],
  ]);
  bake(group);

  const drift = [new Spring(0, 0.34, 0.85), new Spring(0, 0.34, 0.85)];
  const swing = new Spring(0, 0.5, 0.5);
  const plane = new Plane(new Vector3(0, Math.sin(lean), Math.cos(lean)));

  /** Pages thrown over the wire, how many of them should be, and the page the glass knows about. */
  const turns = [new Spring(0, 1), new Spring(0, 1)];
  let goal = 0;
  let shown = 0;
  /** 1 while the lens is out of the way of a page. */
  const aside = new Spring(0, 0.5);
  /** The highlighter on the second and on the third page. On the first one it follows the scroll. */
  const felts = [new Spring(0, 0.5), new Spring(0, 0.5)];
  /** The note a finger asked for. */
  let asked: Spot | undefined;
  /** The pointer at the last tap. The lens stays with the note it found until the pointer leaves that spot. */
  let parked: (Spot & { off: number }) | undefined;
  const last = { q: 0, done: 0, open: 0, near: 0, x: 0, y: 0 };

  /** Where in pad space the lens has to be for the pointer to look through its middle. */
  function under(x: number, y: number): Spot {
    plane.constant = -plane.normal.y * (rig.position.y + scale * pad.position.y) - scale * hover;
    sight(group, x, y, plane, point);
    point.sub(rig.position).divideScalar(scale);
    return { x: point.x - pad.position.x, y: (point.y - pad.position.y) * Math.cos(lean) - point.z * Math.sin(lean) };
  }

  function speak(locale: Locale) {
    const [upper, lower] = inks.map((map) => (map.image as HTMLCanvasElement).getContext("2d")!);
    wipe(upper);
    wipe(lower);
    const [y1, y2] = [first - 4 * gap + 0.02, first - 5 * gap + 0.02];
    const start = indent - 0.07;
    pages.forEach(({ strokes, seen }, i) => {
      const [one, two] = write(i < 2 ? upper : lower, i % 2 ? "#0f0" : "#f00", notes[locale][i]).map((width) => indent + width + 0.07);
      mean(lower, columns[i], notes[locale][i]);
      strokes.value[0].set(start, one, y1, 0);
      seen[0].set(start, 2.05, y1, 0);
      strokes.value[1].set(start, two, y2, 2.05 - start);
      seen[1].copy(strokes.value[1]);
    });
    portrait(upper);
    print(lower);
    for (const map of inks) map.needsUpdate = true;
  }
  speak("pt");

  return {
    group,
    socket,
    outlet,
    speak,
    tap(at) {
      if (last.open > 0.5) return false;
      parked = { ...(at ?? { x: last.x, y: last.y }), off: Infinity };
      // The first page comes first: a tap before its end only runs the story.
      if (last.q < stops[3]) return true;
      // A finger cannot hover. It sends the lens to a note, and turns the page through the glass.
      if (at && last.near < 0.01) {
        const spot = under(at.x, at.y);
        const here = asked ?? rest;
        const [note] = above.map((lines) => rest.y + lines * gap).sort((a, b) => Math.abs(a - spot.y) - Math.abs(b - spot.y));
        const onPage = Math.max(Math.abs(spot.x), Math.abs(spot.y)) < 2.2;
        if (onPage && (note !== here.y || Math.abs(spot.x - here.x) > 1)) {
          asked = { x: clamp(spot.x, -1.7, rest.x), y: note };
          return true;
        }
      }
      asked = undefined;
      goal = (goal + 1) % pages.length;
      return true;
    },
    update({ p, done, live, open, x, y, hover: near, rush, dt }: Cue) {
      const awake = Math.max(live, open);
      const apart = clamp(open);
      const q = mix(p * clamp(awake), 1, apart);
      for (let i = 0; i < leaves.length; i++) leaves[i](ease(beat(q, i * 0.1, i * 0.1 + 0.22)));

      // Scrolled back, the pages return before the covers close. Out of sight, everything starts over.
      const told = beat(q, 0.45, stops[3]);
      if (!told || (!done && last.done)) {
        for (const spring of [...turns, ...felts, aside]) spring.jump(0);
        goal = shown = 0;
        asked = undefined;
      }
      Object.assign(last, { q, done, open, near, x, y });

      // First the lens makes way, then the pages go over one after the other, then it comes back.
      const clear = turns.every(({ value }, i) => (i < goal ? value > 0.62 : value < 0.16));
      aside.target = clear ? 0 : 1;
      aside.step(dt);
      if (aside.value > 0.4) {
        if (goal > 0 || turns[1].value < 0.7) turns[0].target = Math.min(goal, 1);
        if (goal < 2 || turns[0].value > 0.4) turns[1].target = Math.max(goal - 1, 0);
      }
      if (aside.value > 0.6) shown = goal;
      for (const turn of turns) turn.step(dt);
      const over = [clamp(turns[0].value), clamp(Math.min(turns[0].value, turns[1].value)), 0].map((turn) => turn * told);
      const curl = 0.5 * ease(beat(q, 0.3, 0.5));
      pages.forEach(({ bend }, i) => bend(over[i], curl * (i ? over[i - 1] : 1) * (1 - over[i])));

      pages[0].mark.value = beat(q, 0.8, 0.93);
      felts.forEach((felt, i) => {
        if (!over[i]) felt.jump(0);
        else if (shown === i + 1 && aside.value < 0.15) felt.target = 1;
        pages[i + 1].mark.value = felt.step(dt);
      });
      const found = shown ? beat(pages[shown].mark.value, 0.55, 0.97) : beat(q, 0.89, 0.96);
      for (const { mark, strokes } of pages) mark.value *= strokes.value[1].w + strokes.value[1].y - strokes.value[1].x;
      strokes.value = pages[shown].seen;
      mark.value = pages[shown].mark.value;
      column.value = columns[shown];

      let glide = 0;
      let focus = q >= stops[3] ? 1 : 0;
      for (let i = 1; i < stops.length; i++) {
        glide += ease(beat(q, stops[i - 1], stops[i])) / (stops.length - 1);
        focus = Math.max(focus, clamp(1.7 - Math.abs(q - stops[i]) * 24));
      }
      path.getPoint(glide, point);
      const nap = (1 - awake) * (1 - beat(q, 0, stops[0]));
      point.x -= nap * 0.7;
      point.y -= nap * 0.45;
      point.z -= nap * 1.638;
      const gone = aside.value * told;
      lens.position.copy(point).lerp(away, gone);

      if (parked) {
        const off = Math.hypot(x - parked.x, y - parked.y);
        if (off > parked.off + 0.05) parked = undefined;
        else parked.off = Math.min(off, parked.off);
      }
      drift[0].target = drift[1].target = 0;
      const watched = (parked ? 0 : near) * glide * (1 - apart) * (1 - gone);
      if (near > 0.5) asked = undefined;
      if (asked) {
        drift[0].target = (asked.x - lens.position.x) * told * (1 - apart);
        drift[1].target = (asked.y - lens.position.y) * told * (1 - apart);
      } else if (watched > 0.001) {
        const spot = under(x, y);
        const inside = clamp((2.7 - Math.abs(spot.x)) * 2) * clamp((2.7 - Math.abs(spot.y)) * 2) * watched;
        drift[0].target = (clamp(spot.x, -1.7, 1.9) - lens.position.x) * inside;
        drift[1].target = (clamp(spot.y, -1.95, 1.4) - lens.position.y) * inside;
      }
      swing.target = clamp(rush * 0.035, -0.14, 0.14) * clamp(live);
      lens.position.x += drift[0].step(dt);
      lens.position.y += drift[1].step(dt);
      // Its cable lifts the handle, more so as the lens moves, and the glass turns towards where it is going.
      const vx = drift[0].velocity + aside.velocity * (away.x - rest.x);
      const vy = drift[1].velocity + aside.velocity * (away.y - rest.y);
      const lift = 0.1 * glide * (1 - apart) + Math.min(0.2, Math.hypot(vx, vy) * 0.03);
      const roll = clamp((vx * 0.77 - vy * 0.64) * 0.02, -0.12, 0.12);
      lens.rotation.set(lift * 0.77 + roll * 0.64, roll * 0.77 - lift * 0.64, swing.step(dt));
      sense.value = beat(q, 0.39, 0.46);
      sharp.value = mix(focus, 1, clamp(watched)) * (1 - beat(gone, 0.02, 0.4));
      glint.value = mix(-1.5, 1.5, clamp(live) * (1 - gone));
      const e = pad.matrixWorld.elements;
      const [across, along, off] = [0, 4, 8].map((i) => e[i] * sun[0] + e[i + 1] * sun[1] + e[i + 2] * sun[2]);
      const high = lens.position.z / Math.max(0.01, off);
      shade.value.set(lens.position.x - across * high, lens.position.y - along * high, 0.2 * clamp(2 - lens.position.z / hover) * (1 - apart));

      // The flag goes in while the pages move, and comes out again for the note that was found.
      const pop = found * (1 - beat(gone, 0, 0.4));
      tab.position.x = -1.68 - 0.35 * (1 + 2.7 * (pop - 1) ** 3 + 1.7 * (pop - 1) ** 2);
      tab.visible = pop > 0;

      index.visible = apart > 0.001;
      const step = 1.45 * apart;
      block.position.z = step;
      index.position.z = 2 * step - 0.03;
      front.position.z = 3 * step;
      // Pages already turned stay behind with the covers.
      pages.forEach(({ sheet }, i) => (sheet.position.z = -3 * step * over[i]));
      lens.position.z += 3.6 * step;
      rig.scale.setScalar(mix(scale, 0.8, apart));
      rig.rotation.y = -0.45 * apart;
      rig.position.set(mix(-0.1, 0.78, apart), mix(-0.06, 0.1, apart), -1.6 * apart);
      return [...drift, swing, aside, ...turns, ...felts].some((spring) => !spring.resting);
    },
  };
}
