import { dateLocale, tr } from '@/shared/i18n/translate';

/** "just now", "3h ago", "2d ago", or a short date for older items. */
export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const then = new Date(iso).getTime();
  const diffMs = now.getTime() - then;
  const minutes = Math.round(diffMs / 60000);

  if (minutes < 1) return tr('just now');
  if (minutes < 60) return ago(minutes, 'minute');

  const hours = Math.round(minutes / 60);
  if (hours < 24) return ago(hours, 'hour');

  const days = Math.round(hours / 24);
  if (days < 7) return ago(days, 'day');

  return new Date(iso).toLocaleDateString(dateLocale(), { month: 'short', day: 'numeric' });
}

/** English keeps the short "3h ago"; Arabic needs the full plural form ("قبل ساعتين"). */
function ago(count: number, unit: 'minute' | 'hour' | 'day'): string {
  const locale = dateLocale();
  return locale
    ? new Intl.RelativeTimeFormat(locale).format(-count, unit)
    : `${count}${unit.charAt(0)} ago`;
}
