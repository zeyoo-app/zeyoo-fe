import { ar } from './catalog.ar';
import { ssoAr } from './catalog.sso.ar';
import type { Locale } from './messages';

/**
 * Text-keyed translation. The English source text is the key, so untranslated
 * strings fall back to English and the codebase reads naturally.
 * `{name}` placeholders are filled from `vars`.
 */
let currentLocale: Locale = 'en';

const catalogs: Record<Locale, Record<string, string>> = { en: {}, ar: { ...ssoAr, ...ar } };

export function setTranslationLocale(locale: Locale): void {
  currentLocale = locale;
}

export function getTranslationLocale(): Locale {
  return currentLocale;
}

export function tr(text: string, vars?: Record<string, unknown>): string {
  const template = catalogs[currentLocale][text] ?? text;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name] ?? '') : match,
  );
}
