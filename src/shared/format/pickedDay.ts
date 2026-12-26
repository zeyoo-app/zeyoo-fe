import { dateLocale } from '@/shared/i18n/translate';

/**
 * Days picked for a campaign (its end, its posting window) are saved as that day in UTC,
 * as the phone app saves them, so the same day shows everywhere.
 */
export function dayStart(day: string): string {
  return `${day}T00:00:00.000Z`;
}

export function dayEnd(day: string): string {
  return `${day}T23:59:59.000Z`;
}

/** The yyyy-mm-dd a date input shows for a saved day. */
export function pickedDay(iso: string | undefined | null): string {
  return iso ? iso.slice(0, 10) : '';
}

export function formatPickedDay(iso: string): string {
  return new Date(iso).toLocaleDateString(dateLocale(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
