import type { CreatorSubmission } from '@/shared/api';

/**
 * My submissions as the list shows them: every clip of one Clipping campaign becomes a
 * single entry (`clips` says how many), where its newest clip was; the rest stay as they are.
 */
export function groupClips(
  submissions: CreatorSubmission[],
): { submission: CreatorSubmission; clips: number }[] {
  const entries: { submission: CreatorSubmission; clips: number }[] = [];
  const byCampaign = new Map<string, { submission: CreatorSubmission; clips: number }>();
  for (const submission of submissions) {
    const known = submission.isClip ? byCampaign.get(submission.campaignId) : undefined;
    if (known) {
      known.clips += 1;
      continue;
    }
    const entry = { submission, clips: submission.isClip ? 1 : 0 };
    if (submission.isClip) byCampaign.set(submission.campaignId, entry);
    entries.push(entry);
  }
  return entries;
}
