"use client";

import {
  createContext,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { LOCALES, messages, type Locale, type MessageKey } from "./messages";
import { setTranslationLocale, tr } from "./translate";

interface I18nContextValue {
  locale: Locale;
  dir: "ltr" | "rtl";
  setLocale: (locale: Locale) => void;
  t: (
    key: MessageKey | (string & {}),
    vars?: Record<string, unknown>,
  ) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);
const STORAGE_KEY = "zeyoo.locale";

function readStoredLocale(): Locale {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return LOCALES.includes(stored as Locale) ? (stored as Locale) : "en";
  } catch {
    return "en";
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    // The stored preference lives in localStorage, which is unavailable during SSR,
    // so it can only be read after mount — SSR renders the default until then.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocaleState(readStoredLocale());
  }, []);

  // Set before children render so every `tr()` call in this pass uses it.
  setTranslationLocale(locale);
  const dir = locale === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  const setLocale = useCallback((next: Locale) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Persisting the preference is best-effort; the in-memory locale still applies.
    }
    setLocaleState(next);
  }, []);

  const t = useCallback(
    (key: MessageKey | (string & {}), vars?: Record<string, unknown>) =>
      (messages[locale] as Record<string, string>)[key] ?? tr(key, vars),
    [locale],
  );

  const value = useMemo<I18nContextValue>(
    () => ({ locale, dir, setLocale, t }),
    [locale, dir, setLocale, t],
  );

  // Keyed on locale so the whole tree re-renders (memoised parts included) when it changes.
  return (
    <I18nContext.Provider value={value}>
      <Fragment key={locale}>{children}</Fragment>
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used within an I18nProvider.");
  }
  return context;
}
