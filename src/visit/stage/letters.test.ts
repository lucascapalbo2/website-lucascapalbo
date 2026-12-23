import { describe, expect, it } from "vitest";
import { spell, wide, wrap } from "./letters";

const pixels = (letter: string) => {
  const dots: string[] = [];
  spell(letter, (x, y) => dots.push(`${x},${y}`));
  return dots;
};

describe("the computer's letters", () => {
  it("keeps words whole and shows the last three lines", () => {
    // The space after a word stays, so the caret moves when the space bar is pressed.
    expect(wrap("oi Lucas, bora tomar um café?")).toEqual(["OI LUCAS, ", "BORA TOMAR ", "UM CAFÉ?"]);
    expect(wrap("um dois três quatro cinco seis sete oito")).toHaveLength(3);
    expect(wrap("a\nb")).toEqual(["A", "B"]);
  });

  it("breaks a word longer than the screen and leaves room for the caret", () => {
    expect(wrap("x".repeat(wide + 2))).toEqual(["X".repeat(wide), "XX"]);
    expect(wrap("x".repeat(wide))).toEqual(["X".repeat(wide), ""]);
    expect(wrap("")).toEqual([""]);
  });

  it("knows Portuguese accents, and turns what it does not know into a heart", () => {
    for (const letter of "ÁÀÂÃÇÉÊÍÓÔÕÚÜ") expect(pixels(letter).length).toBeGreaterThan(pixels(letter.normalize("NFD")[0]).length);
    expect(wrap("👋🏽 ❤️")).toEqual(["♥ ♥"]);
  });
});
