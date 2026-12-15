export { AUTH_ERROR_KEYS } from "@/domain/auth/errorKeys";

export function isTranslationKey(value: string) {
  return (
    value.startsWith("errors.") ||
    value.startsWith("auth.") ||
    value.startsWith("pages.")
  );
}
