import { beat, easeOut, mix, texture } from "./kit";

const W = 72;
const H = 58;
const CELL = 8;

export type Mood = "smile" | "happy" | "wow" | "wink" | "read";
export type FaceState = {
  power: number;
  mood: Mood;
  x: number;
  y: number;
  blink: number;
  busy: number;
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

  function features({ mood, x, y, blink, busy }: FaceState) {
    const cx = W / 2 + x;
    const cy = H / 2 - 1 + y;
    ctx.shadowBlur = 18;
    for (const side of [-1, 1]) {
      const ex = cx + side * 12;
      if (mood === "happy") {
        px(ex - 4, cy - 6, 3, 3);
        px(ex - 1.5, cy - 9, 3, 3);
        px(ex + 1, cy - 6, 3, 3);
      } else if (mood === "wow") {
        px(ex - 3, cy - 13, 6, 12);
        px(ex - 4, cy - 11, 8, 8);
      } else {
        const shut = mood === "wink" && side === 1 ? 1 : blink;
        const h = Math.max(2, Math.round(12 * (1 - shut)));
        px(ex - 2.5, cy - 7 - h / 2, 5, h);
      }
      px(cx + side * 20 - 3, cy + 1, 6, 3, blush);
    }
    if (mood === "wow") {
      px(cx - 3, cy + 6, 6, 7);
    } else if (mood === "read") {
      for (let i = 0; i < 7; i++) px(cx - 14 + i * 4, cy + 8, 3, 3, i < busy * 7 ? light : "#4a4a4c");
    } else {
      for (const [dx, dy, w] of [[-14, 5, 4], [10, 5, 4], [-10, 8, 5], [5, 8, 5], [-6, 11, 12]])
        px(cx + dx, cy + dy, w, 3);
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
        Math.round(state.busy * 7),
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
      if (power > 0.5) features({ ...state, blink: Math.max(state.blink, 1 - easeOut(beat(power, 0.55, 0.9))) });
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
