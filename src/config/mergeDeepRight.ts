function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function mergeDeepRight<T>(left: T, right: Partial<T>): T {
  if (!isRecord(left) || !isRecord(right)) {
    return (right === undefined ? left : right) as T;
  }

  const merged: Record<string, unknown> = { ...left };

  for (const key of Object.keys(right)) {
    const next = right[key as keyof typeof right];

    if (next === undefined) {
      continue;
    }

    const current = merged[key];
    merged[key] =
      isRecord(current) && isRecord(next) ? mergeDeepRight(current, next) : next;
  }

  return merged as T;
}
