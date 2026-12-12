"use client";

import { AsyncContent, Card } from "@/design-system";
import type { Campaign, PerkParticipant } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { useCampaignParticipants } from "./hooks";
import { DaysLeftPill, formatDay } from "./ui";

/**
 * Who is holding a perk on this campaign: each creator who joined and hasn't posted yet,
 * with the days they have left. Their posts appear under Submissions.
 */
export function ParticipantsSection({ campaign }: { campaign: Campaign }) {
  const participants = useCampaignParticipants(campaign.id);
  return (
    <AsyncContent isLoading={participants.isLoading} isError={participants.isError} data={participants.data}>
      {(data) => {
        const holding = data.participants.filter((participant) => participant.status === "holding");
        return (
          <section className="flex flex-col gap-3">
            <Card className="flex flex-col gap-1">
              <p className="text-xs font-medium uppercase tracking-wide text-text-muted">{tr("Perks claimed")}</p>
              <p className="font-numeric text-2xl text-green-text">
                {data.claimed} <span className="text-sm text-text-muted">/ {data.quantity}</span>
              </p>
              <p className="text-sm text-text-muted">
                {tr("{participants} participating · {rewarded} rewarded · {redeemed} redeemed in-store", {
                  participants: holding.length,
                  rewarded: data.rewarded,
                  redeemed: data.redeemed,
                })}
              </p>
            </Card>
            <div className="mt-2">
              <h2 className="font-display text-lg font-semibold text-text">
                {tr("Participants ({count})", { count: holding.length })}
              </h2>
              <p className="text-sm text-text-muted">
                {tr("Joined and holding a perk — they have 7 days to visit and post.")}
              </p>
            </div>
            {holding.length === 0 ? (
              <Card>
                <p className="text-sm text-text-muted">
                  {data.participants.length > 0
                    ? tr("No one is holding a spot right now. Posts that came in are under Submissions.")
                    : tr("No one has joined yet. Creators near your store will see it in Discover.")}
                </p>
              </Card>
            ) : (
              holding.map((participant) => <ParticipantRow key={participant.id} participant={participant} />)
            )}
          </section>
        );
      }}
    </AsyncContent>
  );
}

function ParticipantRow({ participant }: { participant: PerkParticipant }) {
  const joinedToday = new Date(participant.joinedAt).toDateString() === new Date().toDateString();
  const days = participant.daysLeft ?? 0;
  return (
    <div className="flex items-center gap-3 rounded-[14px] bg-surface-raised px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-text">
          {participant.creatorHandle || participant.creatorName}
        </p>
        <p className="text-xs text-text-muted">
          {joinedToday
            ? tr("Joined today · no post yet")
            : tr("Joined {date} · no post yet", { date: formatDay(participant.joinedAt, false) })}
        </p>
      </div>
      <DaysLeftPill days={days} tone={days <= 1 ? "danger" : "accent"} />
    </div>
  );
}
