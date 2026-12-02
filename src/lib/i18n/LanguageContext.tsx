"use client";

import React, { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from "react";
import { getDictionary } from "./dictionaries";
import {
  DEFAULT_LOCALE,
  isValidLocale,
  LOCALE_COOKIE_NAME,
  type Dictionary,
  type Locale,
} from "./types";

interface LanguageContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: Dictionary;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function readStoredLocale(): Locale {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  try {
    const fromStorage = window.localStorage.getItem(LOCALE_COOKIE_NAME);
    if (isValidLocale(fromStorage)) return fromStorage;
  } catch {
    // Ignore storage restrictions
  }
  const cookieMatch = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${LOCALE_COOKIE_NAME}=`));
  const fromCookie = cookieMatch?.split("=")[1];
  return isValidLocale(fromCookie) ? fromCookie : DEFAULT_LOCALE;
}

function getClientSnapshot(): Locale {
  return readStoredLocale();
}

interface LanguageProviderProps {
  initialLocale?: Locale;
  children: React.ReactNode;
}

export function LanguageProvider({
  initialLocale = DEFAULT_LOCALE,
  children,
}: LanguageProviderProps) {
  const locale = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    () => initialLocale
  );

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = getDictionary(locale).common.pageTitle;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    document.cookie = `${LOCALE_COOKIE_NAME}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    try {
      window.localStorage.setItem(LOCALE_COOKIE_NAME, next);
    } catch {
      // Ignore storage restrictions
    }
    document.documentElement.lang = next;
    listeners.forEach((listener) => listener());
  }, []);

  const t = getDictionary(locale);

  return (
    <LanguageContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useTranslation must be used inside a LanguageProvider");
  }
  return ctx;
}
