/** Limits on a clip a clipper cuts by hand; the server applies the same ones. */
export const CLIP_SECONDS = { min: 5, max: 90 } as const;

/** "1:05", or "1:02:05" past an hour. Tenths show only when a time has them: "1:05.4". */
export function clock(seconds: number): string {
  const tenths = Math.round(Math.max(0, seconds) * 10);
  const whole = Math.floor(tenths / 10);
  const rest = tenths % 10;
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const pad = (value: number) => String(value).padStart(2, '0');
  const base =
    hours > 0 ? `${hours}:${pad(minutes)}:${pad(whole % 60)}` : `${minutes}:${pad(whole % 60)}`;
  return rest > 0 ? `${base}.${rest}` : base;
}

/** Reads "65", "1:05", "1:02:05" or "1:05.4"; null when it is none of these. */
export function parseClock(text: string): number | null {
  const value = text.trim();
  if (!/^\d+(:\d{1,2}){0,2}(\.\d)?$/.test(value)) return null;
  const parts = value.split(':').map(Number);
  // Minutes and seconds after the first part stay under 60.
  if (parts.slice(1).some((part) => part >= 60)) return null;
  return parts.reduce((total, part) => total * 60 + part, 0);
}

/** "1:05 – 1:35" to the second, kept in reading order inside Arabic text too. */
export function clockRange(start: number, end: number): string {
  return `\u2066${clock(Math.round(start))} – ${clock(Math.round(end))}\u2069`;
}

export type RangeProblem = 'order' | 'short' | 'long' | 'pastEnd';

/** Why a part of the source cannot be a clip, or null when it can. */
export function rangeProblem(
  start: number,
  end: number,
  sourceSeconds: number | null,
): RangeProblem | null {
  if (end <= start) return 'order';
  if (end - start < CLIP_SECONDS.min) return 'short';
  if (end - start > CLIP_SECONDS.max) return 'long';
  if (sourceSeconds !== null && end > sourceSeconds + 0.5) return 'pastEnd';
  return null;
}
