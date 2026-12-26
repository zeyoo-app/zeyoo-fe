import { getTranslationLocale, tr } from '@/shared/i18n';

/** "3 clips", in the plural form the page language needs. */
export function clipCount(count: number): string {
  const form = new Intl.PluralRules(getTranslationLocale()).select(count);
  if (getTranslationLocale() !== 'ar') return form === 'one' ? '1 clip' : `${count} clips`;
  return tr(`{count} clips (${form})`, { count });
}

/** The button that opens the clips a search found. */
export function seeClipsLabel(count: number): string {
  const form = new Intl.PluralRules(getTranslationLocale()).select(count);
  if (getTranslationLocale() !== 'ar') return form === 'one' ? 'See 1 clip' : `See ${count} clips`;
  return tr(`See {count} clips (${form})`, { count });
}
