import { beat, easeOut, mix, texture } from "./kit";
import { spell, wide, wrap } from "./letters";

const W = 72;
const H = 58;
const CELL = 8;

export type Mood = "smile" | "happy" | "wow" | "wink" | "read" | "write";
export type FaceState = {
  power: number;
  mood: Mood;
  x: number;
  y: number;
  blink: number;
  /** How far tired lids hang, 0 to 1. */
  lid: number;
  busy: number;
  /** 0 when the face is right. Otherwise one of three ways of putting it together wrong. */
  slip: number;
  /** What it shows while someone writes on it. */
  text: string;
};

const light = "#fff1d2";
const blush = "#ff5a26";

/** The pixel face on the tube. Everything lands on whole pixels, eyes included. */
export function face() {
  const map = texture(W * CELL, H * CELL, () => {});
  const ctx = (map.image as HTMLCanvasElement).getContext("2d")!;
  let shown = "";

  function px(x: number, y: number, w: number, h: number, color = light) {
    ctx.fillStyle = ctx.shadowColor = color;
    ctx.fillRect(Math.round(x) * CELL, Math.round(y) * CELL, Math.round(w) * CELL, Math.round(h) * CELL);
  }

  /** The face makes room for up to three lines, and looks at them. */
  function page({ x, blink, text }: FaceState) {
    const cx = W / 2 + x * 0.5;
    ctx.shadowBlur = 18;
    for (const side of [-1, 1]) {
      const h = Math.max(1, Math.round(7 * (1 - blink)));
      px(cx + side * 10 - 2, 9 - h / 2, 4, h);
      px(cx + side * 18 - 2, 11, 5, 2, blush);
    }
    px(cx - 3, 13, 6, 2);
    const lines = wrap(text);
    // One path, so the glow is worked out once and not for every pixel.
    ctx.beginPath();
    lines.forEach((line, row) =>
      [...line].forEach((letter, column) =>
        spell(letter, (dx, dy) => ctx.rect((3 + column * 6 + dx) * CELL, (23 + row * 11 + dy) * CELL, CELL, CELL)),
      ),
    );
    ctx.fillStyle = ctx.shadowColor = light;
    ctx.shadowBlur = 10;
    ctx.fill();
    px(3 + Math.min(wide - 1, lines[lines.length - 1].length) * 6, 23 + (lines.length - 1) * 11, 5, 7, blush);
    ctx.shadowBlur = 0;
  }

  function features({ mood, x, y, blink, lid, busy, slip }: FaceState) {
    const cx = W / 2 + x;
    const cy = H / 2 - 1 + y;
    const put = slip === 1 ? (x: number, y: number, w: number, h: number, color?: string) => px(x, 2 * cy - y - h, w, h, color) : px;
    ctx.shadowBlur = 18;
    for (const side of [-1, 1]) {
      const ex = slip === 2 ? cx + 8.5 + side * 4.5 : cx + side * 12;
      if (mood === "happy") {
        px(ex - 4, cy - 6, 3, 3);
        px(ex - 1.5, cy - 9, 3, 3);
        px(ex + 1, cy - 6, 3, 3);
      } else if (mood === "wow") {
        px(ex - 3, cy - 13, 6, 12);
        px(ex - 4, cy - 11, 8, 8);
      } else {
        const shut = mood === "wink" && side === 1 ? 1 : Math.max(blink, lid);
        const h = Math.max(2, Math.round(12 * (1 - shut)));
        put(ex - 2.5, cy - 7 - h / 2 + (lid > blink ? lid * 6 : 0), 5, h);
      }
      put(cx + side * 20 - 3, cy + 1, 6, 3, blush);
    }
    if (mood === "wow") {
      px(cx - 3, cy + 6, 6, 7);
    } else if (mood === "read") {
      for (let i = 0; i < 7; i++) px(cx - 14 + i * 4, cy + 8, 3, 3, i < busy * 7 ? light : "#4a4a4c");
    } else if (slip !== 3) {
      for (const [dx, dy, w] of [[-14, 5, 4], [10, 5, 4], [-10, 8, 5], [5, 8, 5], [-6, 11, 12]])
        put(cx + dx - (slip === 2 ? 6 : 0), cy + dy, w, 3);
    }
    ctx.shadowBlur = 0;
  }

  return {
    map,
    draw(state: FaceState) {
      const key = [
        state.power.toFixed(2),
        state.mood,
        Math.round(state.x),
        Math.round(state.y),
        Math.round(state.blink * 12),
        Math.round(state.lid * 12),
        Math.round(state.busy * 7),
        state.slip,
        state.text,
      ].join();
      if (key === shown) return;
      shown = key;
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, W * CELL, H * CELL);
      const { power } = state;
      if (power <= 0) {
        map.needsUpdate = true;
        return;
      }
      const spread = beat(power, 0.22, 0.5);
      if (spread > 0) {
        const glass = ctx.createRadialGradient(W * CELL * 0.5, H * CELL * 0.42, 0, W * CELL * 0.5, H * CELL * 0.5, W * CELL * 0.62);
        glass.addColorStop(0, "#1b2130");
        glass.addColorStop(1, "#090b10");
        ctx.globalAlpha = spread;
        ctx.fillStyle = glass;
        ctx.fillRect(0, 0, W * CELL, H * CELL);
        ctx.globalAlpha = 1;
      }
      if (state.mood === "write" && power === 1) page(state);
      else if (power > 0.5) features({ ...state, blink: Math.max(state.blink, 1 - easeOut(beat(power, 0.55, 0.9))) });
      const flash = 1 - beat(power, 0.34, 0.62);
      if (flash > 0) {
        const w = W * easeOut(beat(power, 0, 0.22));
        const h = mix(0.6, H, easeOut(spread));
        // A full screen as bright as the first line would look like the case.
        ctx.globalAlpha = flash * mix(1, 0.1, easeOut(spread));
        ctx.shadowBlur = 30;
        ctx.fillStyle = ctx.shadowColor = light;
        ctx.fillRect(((W - w) / 2) * CELL, ((H - h) / 2) * CELL, w * CELL, h * CELL);
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = "rgba(4,5,9,.3)";
      for (let y = 0; y < H; y++) ctx.fillRect(0, y * CELL, W * CELL, 2.4);
      map.needsUpdate = true;
    },
  };
}
