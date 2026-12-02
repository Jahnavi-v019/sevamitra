import { cookies } from "next/headers";
import { getDictionary } from "./dictionaries";
import {
  DEFAULT_LOCALE,
  isValidLocale,
  LOCALE_COOKIE_NAME,
  type Dictionary,
  type Locale,
} from "./types";

/**
 * Reads the persisted language preference from cookies in Server Components.
 */
export async function getServerLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  return isValidLocale(cookieValue) ? cookieValue : DEFAULT_LOCALE;
}

export async function getServerTranslations(): Promise<{
  locale: Locale;
  t: Dictionary;
}> {
  const locale = await getServerLocale();
  return { locale, t: getDictionary(locale) };
}
