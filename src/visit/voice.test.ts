import { describe, expect, it } from "vitest";
import { contact } from "./contact";
import { door, pieces } from "./pieces";
import { VoiceError, assertSentence } from "./voice";

describe("chapter voice", () => {
  it("fails when a title or opening starts with a digit", () => {
    expect(() => assertSentence("250 sistemas", "title")).toThrow(VoiceError);
    expect(() => assertSentence("1.000 plugins", "opening")).toThrow(VoiceError);
    expect(() => assertSentence("  30 mil execuções", "opening")).toThrow(VoiceError);
  });

  it("passes for the four records and the first line", () => {
    expect(pieces.map((piece) => piece.id)).toEqual([
      "nubank",
      "ajudme",
      "couvert",
      "antes",
    ]);

    for (const piece of pieces) {
      for (const locale of ["pt", "en"] as const) {
        expect(() => assertSentence(piece[locale].title, "title")).not.toThrow();
        expect(() => assertSentence(piece[locale].opening, "opening")).not.toThrow();
      }
    }

    expect(() => assertSentence(door.pt, "door")).not.toThrow();
    expect(() => assertSentence(door.en, "door")).not.toThrow();
  });

  it("keeps the earlier career on the same thread, and leaves the phone off", () => {
    expect(pieces.find((piece) => piece.id === "antes")?.pt.opening).toMatch(/Nestlé/);
    expect(pieces.find((piece) => piece.id === "antes")?.pt.opening).toMatch(/Oxiteno/);
    expect(pieces.find((piece) => piece.id === "antes")?.pt.opening).toMatch(/USP/);

    const text = JSON.stringify({ pieces, door, contact });
    expect(text).not.toContain("94223");
    expect(text).not.toContain("+55");
  });
});
