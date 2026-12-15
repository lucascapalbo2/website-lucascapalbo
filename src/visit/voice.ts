export class VoiceError extends Error {
  constructor(field: string) {
    super(`${field} starts with a digit`);
    this.name = "VoiceError";
  }
}

export function assertSentence(text: string, field: string) {
  if (/^\s*\d/u.test(text)) {
    throw new VoiceError(field);
  }
}
