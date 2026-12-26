import { clippingAr } from '@/features/clipping/catalog.ar';
import { gamificationAr } from '@/features/gamification/catalog.ar';

import { ar } from './catalog.ar';
import { appAr } from './catalog.ar.app';
import { serverAr } from './catalog.ar.server';
import { ssoAr } from './catalog.sso.ar';
import type { Locale } from './messages';

/**
 * Text-keyed translation. The English source text is the key, so untranslated
 * strings fall back to English and the codebase reads naturally.
 * `{name}` placeholders are filled from `vars`.
 */
let currentLocale: Locale = 'en';

const catalogs: Record<Locale, Record<string, string>> = { en: {}, ar: { ...clippingAr, ...gamificationAr, ...serverAr, ...appAr, ...ssoAr, ...ar } };

export function setTranslationLocale(locale: Locale): void {
  currentLocale = locale;
}

export function getTranslationLocale(): Locale {
  return currentLocale;
}

/**
 * The locale to format dates with: the browser's own in English; in Arabic, Arabic month
 * names with Western digits and the Gregorian calendar, as in the design ("23 أغسطس").
 */
export function dateLocale(): string | undefined {
  return currentLocale === 'ar' ? 'ar-u-ca-gregory-nu-latn' : undefined;
}

export function tr(text: string, vars?: Record<string, unknown>): string {
  const template = catalogs[currentLocale][text] ?? text;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name] ?? '') : match,
  );
}
