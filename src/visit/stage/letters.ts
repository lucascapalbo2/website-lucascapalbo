/** Letters of five by seven pixels, each row a base 32 digit. The computer only knows capitals. */
const shapes: Record<string, string> = Object.fromEntries(
  (
    "Aehhvhhh Buhhuhhu Cehggghe Duhhhhhu Evgguggv Fvgguggg Gehgnhhe Hhhhvhhh Ie44444e J72222ic Khikokih Lggggggv Mhrllhhh " +
    "Nhhpljhh Oehhhhhe Puhhuggg Qehhhlid Ruhhukih Sfgge11u Tv444444 Uhhhhhhe Vhhhhha4 Whhhllla Xhha4ahh Yhhha444 Zv1248gv " +
    "0ehjlphe 14c4444e 2eh1248v 3v2421he 426aiv22 5vgu11he 668guhhe 7v124888 8ehhehhe 9ehhf12c " +
    ".00000cc ,0000c48 !4444004 ?eh12404 -000v000 'c480000 \"aaa0000 :0cc0cc0 ;0cc0c48 (2488842 )8422248 /01248g0 @eh1dlle " +
    "+044v440 =00v0v00 _000000v &cik8lid #aavavaa %op248j3 $4fke5u4 *04lel40 <248g842 >8421248 ♥0avve40"
  )
    .split(" ")
    .map((shape) => [shape[0], shape.slice(1)]),
);
/** Accents by their Unicode mark: two rows, and how far below the top of the letter they start. */
const accents: Record<string, [rows: string, y: number]> = {
  "\u0300": ["84", -3],
  "\u0301": ["24", -3],
  "\u0302": ["4a", -3],
  "\u0303": ["dm", -3],
  "\u0308": ["a0", -3],
  "\u0327": ["4c", 7],
};

export const wide = 11;

/** What the keyboard wrote, in the letters it has. Anything else, an emoji for one, comes out as a heart. */
const known = (text: string) =>
  Array.from(text.normalize("NFC").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").toUpperCase())
    .filter((letter) => !/\u200d|\ufe0f|\p{Emoji_Modifier}/u.test(letter))
    .map((letter) => (/\s/.test(letter) || shapes[letter.normalize("NFD")[0]] ? letter : "♥"))
    .join("");

/** The last three lines, with whole words where they fit and room after them for the next letter. */
export function wrap(text: string) {
  const lines = [""];
  const add = (letter: string) => (lines[lines.length - 1] += letter);
  const room = () => wide - lines[lines.length - 1].length;
  for (const piece of known(text).match(/\S*\s?/g)!) {
    const word = piece.trimEnd();
    if (room() < wide && word.length > room()) lines.push("");
    for (const letter of word) {
      if (!room()) lines.push("");
      add(letter);
    }
    if (piece.endsWith("\n")) lines.push("");
    else if (piece !== word && room()) add(" ");
  }
  if (!room()) lines.push("");
  return lines.slice(-3);
}

/** Calls `dot` for every pixel of a letter whose top left corner is at 0, 0. */
export function spell(letter: string, dot: (x: number, y: number) => void) {
  const row = (digit: string, y: number) => {
    for (let x = 0; x < 5; x++) if (parseInt(digit, 32) & (16 >> x)) dot(x, y);
  };
  for (const part of letter.normalize("NFD")) {
    const [rows, top] = accents[part] ?? [shapes[part] ?? "", 0];
    [...rows].forEach((digit, i) => row(digit, top + i));
  }
}
