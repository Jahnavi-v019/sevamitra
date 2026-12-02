import type en from "@/locales/en.json";

export type Locale = "en" | "kn";

export type Dictionary = typeof en;

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_COOKIE_NAME = "seva_mitra_lang";

export function isValidLocale(value: string | undefined | null): value is Locale {
  return value === "en" || value === "kn";
}
