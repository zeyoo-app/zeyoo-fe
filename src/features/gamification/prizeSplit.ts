/** Prize shares: whole percentages in the form, basis points for the API. */
const BPS_PER_PERCENT = 100;

export const DEFAULT_SPLIT = [50, 30, 20];
export const MAX_PLACES = 10;

/** Why the shares can't be used, or null when they can. */
export function splitProblem(percents: number[]): string | null {
  if (percents.some((percent) => !Number.isInteger(percent) || percent < 1)) {
    return 'Every place needs a share of at least 1%.';
  }
  if (percents.reduce((sum, percent) => sum + percent, 0) !== 100) {
    return 'The shares must add up to 100%.';
  }
  if (percents.some((percent, index) => index > 0 && percent > percents[index - 1])) {
    return 'A lower place cannot win more than a higher one.';
  }
  return null;
}

export function toBps(percents: number[]): number[] {
  return percents.map((percent) => percent * BPS_PER_PERCENT);
}

export function toPercents(bps: number[]): number[] {
  return bps.map((share) => Math.round(share / BPS_PER_PERCENT));
}
