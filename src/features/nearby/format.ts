import type { City } from '@/shared/api';
import { getTranslationLocale, tr } from '@/shared/i18n';

export function cityName(city: City): string {
  return getTranslationLocale() === 'ar' ? city.nameAr : city.nameEn;
}

export function countryName(countryCode: string): string {
  return new Intl.DisplayNames([getTranslationLocale()], { type: 'region' }).of(countryCode) ?? '';
}

/** "about 3 km": the creator's side is only known to a ~5 km cell. */
export function aboutKm(km: number): string {
  return tr('about {distance} km', { distance: km });
}

export function radiusLabel(radiusMeters: number): string {
  return tr('{distance} km radius', { distance: radiusMeters / 1000 });
}
