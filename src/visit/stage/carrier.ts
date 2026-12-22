export type Pin = { start: number; room: number };

/** How far the canvas reaches past the viewport, so a fast flick never uncovers its edge. */
export const over = 110;

/**
 * Keeps the canvas glued to the page. A fixed canvas always shows the previous frame's scroll, about
 * 50px off on a flick. This one is carried by the page, and one nested sticky box per pinned chapter
 * makes the browser hold it still exactly while it holds the words still.
 */
export function carrier(canvas: HTMLCanvasElement) {
  const host = document.createElement("div");
  host.className = "stage";
  host.setAttribute("aria-hidden", "true");
  host.append(canvas);
  let pins: Pin[] = [];
  let held = "";

  /** Scroll distance, minus the distance spent pinned. */
  const travelled = (y: number) =>
    y - pins.reduce((held, pin) => held + Math.min(pin.room, Math.max(0, y - pin.start)), 0);

  return {
    host,
    hold(next: Pin[], length: number) {
      const key = JSON.stringify([next, length]);
      if (key === held) return;
      held = key;
      pins = next;
      host.replaceChildren();
      host.style.height = `${length}px`;
      let left = pins.reduce((sum, pin) => sum + pin.room, 0);
      const world = length - left;
      let box = host;
      for (const pin of pins) {
        left -= pin.room;
        const inner = document.createElement("div");
        inner.style.cssText = `position:sticky;top:${-travelled(pin.start)}px;height:${world + left}px`;
        box.append(inner);
        box = inner;
      }
      box.append(canvas);
    },
    carry(y: number) {
      canvas.style.transform = `translate3d(0,${travelled(y) - over}px,0)`;
    },
  };
}
