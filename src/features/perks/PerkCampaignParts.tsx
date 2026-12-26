"use client";

import { ArrowUpRight, CircleCheck, Gift, Hourglass, MapPin } from "lucide-react";

import { Button, Card, Divider, useConfirm } from "@/design-system";
import type { Campaign, PerkParticipation, PerkReleaseReason } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { SubmitForm, SubmittedCard } from "../campaigns/ParticipationSection";
import { useMySubmissions } from "../submissions/hooks";
import { useLeaveParticipation, useMyParticipation, useParticipate } from "./hooks";
import { DaysLeftPill, directionsUrl, formatDay } from "./ui";

export const RELEASE_REASON: Record<PerkReleaseReason, string> = {
  hold_expired: "Your 7 days to post ran out.",
  resubmit_expired: "Your 3 days to resubmit ran out.",
  withdrawn: "You left this campaign.",
  rejected: "Your post wasn't approved for this campaign.",
  views_not_reached: "Your post didn't reach the views needed before the perk's last day.",
};

/** "Your Perk": what the creator gets, when it unlocks, and the store where it is used. */
export function PerkRewardCard({ campaign }: { campaign: Campaign }) {
  const perk = campaign.perk;
  if (!perk) return null;
  const date = formatDay(perk.redeemBy, false);
  const store = campaign.store;
  return (
    <section className="mt-6 flex flex-col gap-3">
      <h2 className="font-display text-lg font-semibold text-text">{tr("Your Perk")}</h2>
      <div className="flex flex-col gap-2.5 rounded-2xl bg-primary/15 px-[18px] py-4">
        <p className="flex items-center gap-2 font-display text-xl font-semibold text-text">
          <Gift className="size-[22px] shrink-0" strokeWidth={2.25} aria-hidden />
          {perk.title}
        </p>
        <p className="text-sm text-text-muted">
          {perk.minViews
            ? tr(
                "Unlocked when your post is approved and reaches {views} views — enjoy it on your next visit, by {date}.",
                { views: perk.minViews.toLocaleString('en'), date },
              )
            : tr("Unlocked when your post is approved — enjoy it on your next visit, by {date}.", {
                date,
              })}
        </p>
        {store ? (
          <>
            <Divider />
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-[15px] font-semibold text-text">
                  <MapPin className="size-4 shrink-0" aria-hidden />
                  {campaign.brandName}
                </p>
                <p className="text-sm text-text-muted">
                  {store.address}, {store.city}
                  {campaign.distanceKm !== undefined
                    ? ` · ${tr("{distance} km away", { distance: campaign.distanceKm })}`
                    : ""}
                </p>
              </div>
              <DirectionsLink href={directionsUrl(store)} />
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}

/** "You're in! · 7 days left", shown while the creator holds a spot. */
export function JoinedBanner({ campaign }: { campaign: Campaign }) {
  const participation = useMyParticipation(campaign.id, campaign.kind === "perk").data;
  if (!participation || participation.status !== "holding" || !participation.deadlineAt) return null;
  return (
    <div className="mt-5 flex flex-col gap-1.5 rounded-2xl bg-primary/15 px-[18px] py-3.5">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-display text-lg font-semibold text-green-text">
          <CircleCheck className="size-[18px]" aria-hidden />
          {tr("You're in!")}
        </p>
        <DaysLeftPill days={participation.daysLeft ?? 0} />
      </div>
      <p className="text-sm text-green-text">
        {tr(
          "Visit {brand}, post your video and submit the link by {date}. The store has been notified that you joined.",
          { brand: campaign.brandName, date: formatDay(participation.deadlineAt, false) },
        )}
      </p>
    </div>
  );
}

/**
 * Where a creator stands on a Perk campaign and the one thing to do next: Participate
 * (a 7-day hold), submit the post, resubmit within 3 days of a change request, wait for
 * the minimum views, or open the voucher. A first hold that lapsed may be joined again.
 */
export function PerkParticipationSection({ campaign }: { campaign: Campaign }) {
  const participation = useMyParticipation(campaign.id);
  const submissions = useMySubmissions();
  if (participation.isLoading || submissions.isLoading) return null;
  const mine = participation.data;

  if (!mine || (mine.status === "released" && mine.canRejoin)) {
    return <JoinCard campaign={campaign} rejoining={mine ?? null} />;
  }
  if (mine.status === "holding") return <SubmitPostCard campaign={campaign} participation={mine} />;

  const submission = submissions.data?.find((item) => item.campaignId === campaign.id);
  if (mine.status === "submitted" || mine.status === "needs_changes") {
    return (
      <>
        {mine.status === "needs_changes" && mine.deadlineAt ? (
          <p className="mt-4 text-sm text-text-muted">
            {tr("Resubmit by {date} · If you don't resubmit in time, your spot is released.", {
              date: formatDay(mine.deadlineAt, false),
            })}
          </p>
        ) : null}
        {submission ? <SubmittedCard campaign={campaign} submission={submission} /> : null}
      </>
    );
  }
  return <OutcomeCard campaign={campaign} participation={mine} />;
}

function JoinCard({ campaign, rejoining }: { campaign: Campaign; rejoining: PerkParticipation | null }) {
  const participate = useParticipate();
  const perk = campaign.perk;
  const open = campaign.status === "live" && (perk?.spotsLeft ?? 0) > 0;
  return (
    <Card className="mt-6 flex flex-col gap-3">
      <h2 className="font-display text-lg font-semibold text-text">{tr("Join this campaign")}</h2>
      <p className="text-sm text-text-muted">
        {rejoining?.releaseReason
          ? `${tr(RELEASE_REASON[rejoining.releaseReason])} ${tr("You can join once more while spots are open.")}`
          : tr(
              "Click Participate to hold your spot. You'll have 7 days to visit, post and submit your link — {brand} is notified when you join.",
              { brand: campaign.brandName },
            )}
      </p>
      {perk ? (
        <div className="flex items-center justify-between rounded-xl bg-surface-raised px-4 py-3 text-sm font-medium">
          <span className="flex items-center gap-1.5 text-text">
            <Hourglass className="size-4" aria-hidden />
            {tr("7 days to post")}
          </span>
          <span className="text-green-text">
            {tr("{left} of {total} spots left", { left: perk.spotsLeft, total: perk.quantity })}
          </span>
        </div>
      ) : null}
      {participate.error ? (
        <p className="text-xs text-danger">
          {participate.error instanceof Error ? participate.error.message : tr("All spots are taken.")}
        </p>
      ) : null}
      {campaign.status !== "live" ? (
        <p className="text-xs text-text-muted">
          {campaign.status === "closed"
            ? tr("This campaign has ended.")
            : tr("This campaign isn't taking new participants right now.")}
        </p>
      ) : perk && perk.spotsLeft <= 0 ? (
        <p className="text-xs text-text-muted">{tr("All spots are taken.")}</p>
      ) : null}
      <Button
        loading={participate.isPending}
        disabled={!open || participate.isPending}
        onClick={() => participate.mutate(campaign.id)}
      >
        {rejoining ? tr("Join again") : tr("Participate")}
      </Button>
    </Card>
  );
}

function SubmitPostCard({ campaign, participation }: { campaign: Campaign; participation: PerkParticipation }) {
  const confirm = useConfirm();
  const leave = useLeaveParticipation();

  async function onLeave() {
    const confirmed = await confirm({
      title: tr("Leave this campaign?"),
      message: tr("Your spot goes back to other creators."),
      confirmLabel: tr("Leave"),
      tone: "danger",
    });
    if (confirmed) leave.mutate(campaign.id);
  }

  return (
    <Card className="mt-6 flex flex-col gap-3">
      <h2 className="font-display text-lg font-semibold text-text">{tr("Submit your post")}</h2>
      {participation.deadlineAt ? (
        <p className="text-sm text-text-muted">
          {tr("Due {date} · If you don't submit in time, your spot is released.", {
            date: formatDay(participation.deadlineAt, false),
          })}
        </p>
      ) : null}
      {/* Joining was the agreement to the campaign's terms. */}
      <SubmitForm campaign={campaign} acceptedTerms />
      <Button variant="ghost" loading={leave.isPending} onClick={() => void onLeave()}>
        {tr("Leave this campaign")}
      </Button>
    </Card>
  );
}

/** After the review: waiting for views, the voucher, or the spot given back. */
function OutcomeCard({ campaign, participation }: { campaign: Campaign; participation: PerkParticipation }) {
  const voucher = participation.voucher;
  if (participation.status === "rewarded" && voucher) {
    return (
      <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-primary/15 px-[18px] py-4">
        <p className="flex items-center gap-2 font-display text-lg font-semibold text-text">
          <Gift className="size-[18px]" aria-hidden />
          {tr("Your perk is ready")}
        </p>
        <Button href={`/creator/vouchers/${voucher.id}`}>{tr("View voucher")}</Button>
      </div>
    );
  }
  if (participation.status === "awaiting_views") {
    return (
      <Card className="mt-6">
        <p className="text-sm text-text">
          {tr("Approved — your perk unlocks when your post reaches {views} views.", {
            views: (campaign.perk?.minViews ?? 0).toLocaleString('en'),
          })}
        </p>
      </Card>
    );
  }
  return (
    <Card className="mt-6 flex flex-col gap-1.5">
      <h2 className="font-display text-lg font-semibold text-text">{tr("Your spot was released")}</h2>
      {participation.releaseReason ? (
        <p className="text-sm text-text-muted">{tr(RELEASE_REASON[participation.releaseReason])}</p>
      ) : null}
    </Card>
  );
}

/** "Directions ↗" — opens Google Maps in a new tab. */
export function DirectionsLink({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex shrink-0 items-center gap-0.5 text-sm font-medium text-green-text hover:underline"
    >
      {tr("Directions")}
      <ArrowUpRight className="size-[15px] rtl:-scale-x-100" aria-hidden />
    </a>
  );
}
