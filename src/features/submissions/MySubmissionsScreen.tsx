"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Gift, Hourglass } from "lucide-react";

import {
  AsyncContent,
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
} from "@/design-system";
import type { CreatorSubmission, PerkParticipation } from "@/shared/api";
import { formatCount, formatMoney } from "@/shared/money/money";

import { useOpenDispute } from "@/shared/disputes/hooks";
import { useMyFraudCases } from "@/shared/fraud/hooks";
import { AppealModal } from "./AppealModal";
import { groupClips } from "./groupClips";
import { useMyApplications, useMyCountedViews, useMySubmissions } from "./hooks";
import { clipCount } from "../clipping/clipCount";
import { tr } from "@/shared/i18n";
import { automaticReviewReason, exclusionLabel } from "@/shared/views/countedViews";
import { useMyParticipations } from "../perks/hooks";
import { formatClock, formatDay } from "../perks/ui";
import { platformLabel } from "@/shared/format/platform";

const STATUS = {
  pending: { tone: "neutral", label: "Pending" },
  needs_changes: { tone: "warning", label: "Changes requested" },
  approved: { tone: "success", label: "Approved" },
  rejected: { tone: "danger", label: "Rejected" },
} as const;

const APPLICATION_STATUS = {
  pending: { tone: "neutral", label: "Pending" },
  approved: { tone: "success", label: "Approved" },
  declined: { tone: "danger", label: "Not approved" },
  withdrawn: { tone: "neutral", label: "Withdrawn" },
} as const;

export function MySubmissionsScreen() {
  const query = useMySubmissions();
  const participations = useMyParticipations();
  // Joined Perk campaigns with nothing submitted yet head the list, with their countdown.
  const holding = (participations.data ?? []).filter((item) => item.status === "holding");
  const participationFor = (campaignId: string) =>
    participations.data?.find((item) => item.campaign.id === campaignId);

  return (
    <>
      <PageHeader
        title={tr("My submissions")}
        subtitle={tr("Track status, earnings, and payout holds.")}
      />
      <ApplicationsList
        submittedCampaignIds={(query.data ?? []).map((item) => item.campaignId)}
      />
      <AsyncContent
        isLoading={query.isLoading}
        isError={query.isError}
        data={query.data}
      >
        {(submissions) =>
          submissions.length === 0 && holding.length === 0 ? (
            <EmptyState
              spacious
              icon="📋"
              title={tr("No submissions yet")}
              description={tr(
                "Submit content for a campaign and its status will show up here.",
              )}
            />
          ) : (
            <div className="flex flex-col gap-3">
              {holding.map((participation) => (
                <JoinedCampaignRow key={participation.id} participation={participation} />
              ))}
              {groupClips(submissions).map(({ submission, clips }) =>
                clips > 0 ? (
                  <ClipsRow key={submission.campaignId} submission={submission} clips={clips} />
                ) : (
                  <SubmissionRow
                    key={submission.id}
                    submission={submission}
                    participation={participationFor(submission.campaignId)}
                  />
                ),
              )}
            </div>
          )
        }
      </AsyncContent>
    </>
  );
}

function SubmissionRow({
  submission,
  participation,
}: {
  submission: CreatorSubmission;
  /** Set for a Perk campaign: the perk stands in for the earnings. */
  participation?: PerkParticipation;
}) {
  const [appealing, setAppealing] = useState(false);

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium text-text">{submission.campaignTitle}</p>
          <p className="text-xs text-text-muted">{submission.brandName}</p>
        </div>
        <Badge tone={STATUS[submission.status].tone}>
          {tr(STATUS[submission.status].label)}
        </Badge>
      </div>

      <div className="mt-3 flex items-center gap-4 text-sm">
        <span className="font-numeric text-text">
          {participation
            ? tr("{views} views", { views: formatCount(submission.views) })
            : tr("{counted} counted views", {
                counted: formatCount(submission.countedViews ?? submission.views),
              })}
        </span>
        {participation?.campaign.perk ? (
          <span className="flex min-w-0 items-center gap-1 text-green-text">
            <Gift className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{participation.campaign.perk.title}</span>
          </span>
        ) : (
          <span className="font-numeric text-text">
            {formatMoney(submission.earning)}
          </span>
        )}
      </div>

      {participation ? null : <CountedViewsDetails submission={submission} />}

      {participation?.voucher ? (
        <Link
          href={`/creator/vouchers/${participation.voucher.id}`}
          className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-green-text hover:underline"
        >
          <Gift className="size-4" aria-hidden />
          {tr("Perk ready — View voucher")}
        </Link>
      ) : participation?.status === "awaiting_views" ? (
        <p className="mt-2 text-xs text-text-muted">
          {tr("Approved · waiting for {views} views", {
            views: (participation.campaign.perk?.minViews ?? 0).toLocaleString('en'),
          })}
        </p>
      ) : participation?.status === "needs_changes" && participation.deadlineAt ? (
        <p className="mt-2 text-xs text-warning">
          {tr("Resubmit by {date}", { date: formatDay(participation.deadlineAt, false) })}
        </p>
      ) : participation?.status === "released" ? (
        <p className="mt-2 text-xs text-text-muted">{tr("Spot released")}</p>
      ) : null}

      <PausedEarnings submission={submission} />
      {submission.onHold ? (
        <p className="mt-2 text-xs text-warning">
          {tr("Payout on hold — {holdReason}.", {
            holdReason: submission.holdReason,
          })}
        </p>
      ) : null}
      {submission.status === "needs_changes" ? (
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="text-xs text-warning">
            {tr("Changes requested")}
            {submission.changeRequest ? `: ${submission.changeRequest}` : ""}
          </p>
          <Link
            href={`/creator/campaigns/${submission.campaignId}`}
            className="shrink-0 text-sm text-green-text"
          >
            {tr("Submit a revision →")}
          </Link>
        </div>
      ) : null}
      {submission.status === "rejected" ? (
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="text-xs text-danger">
            {submission.rejectionReason ?? tr("This submission was rejected.")}
          </p>
          <Button
            size="sm"
            variant="secondary"
            fullWidth={false}
            onClick={() => setAppealing(true)}
          >
            {tr("Appeal")}
          </Button>
        </div>
      ) : null}

      {appealing ? (
        <AppealModal submissionId={submission.id} onClose={() => setAppealing(false)} />
      ) : null}
    </Card>
  );
}

/** Why new views aren't earning, and a way to disagree. */
function PausedEarnings({ submission }: { submission: CreatorSubmission }) {
  const router = useRouter();
  const dispute = useOpenDispute();
  const fraudCases = useMyFraudCases();
  const openReview = (fraudCases.data ?? []).find(
    (item) =>
      item.campaignId === submission.campaignId && item.status === "open",
  );
  if (!submission.earningsPaused) return null;

  return (
    <div className="mt-2 flex flex-col gap-2">
      <p className="text-xs text-warning">
        {tr(
          openReview?.automatic
            ? "Earnings paused. Your views show signs of bots or bought views, so Zeyoo is reviewing this campaign and new views are not being added to your earnings. What you already earned is safe."
            : "Earnings paused. The brand has this campaign under review, so new views are not being added to your earnings. What you already earned is safe.",
        )}
        {openReview?.automatic
          ? automaticReviewReason(openReview.signals)
            ? ` ${automaticReviewReason(openReview.signals)}`
            : ""
          : openReview?.note
            ? tr(" Brand's note: {note}", { note: openReview.note })
            : ""}
      </p>
      {openReview ? (
        <Button
          size="sm"
          variant="secondary"
          fullWidth={false}
          loading={dispute.isPending}
          onClick={() =>
            dispute.mutate(
              {
                subjectType: "fraud_case",
                subjectId: openReview.id,
                reason: tr("I disagree with the review on \"{campaignTitle}\".", { campaignTitle: submission.campaignTitle }),
              },
              {
                onSuccess: (created) =>
                  router.push(`/disputes/${created.id}`),
              },
            )
          }
        >
          {tr("Dispute this review")}
        </Button>
      ) : null}
    </div>
  );
}

/** All of a clipper's clips on one campaign, as one row that opens them. */
function ClipsRow({ submission, clips }: { submission: CreatorSubmission; clips: number }) {
  return (
    <Card className="p-4">
      <Link
        href={`/creator/campaigns/${submission.campaignId}/clips?tab=sent`}
        className="flex items-center justify-between gap-3 rounded-lg hover:opacity-80"
      >
        <div className="min-w-0">
          <p className="font-medium text-text">{submission.campaignTitle}</p>
          <p className="text-xs text-text-muted">{submission.brandName}</p>
          <p className="mt-3 flex items-center gap-4 text-sm text-text">
            <span>{clipCount(clips)}</span>
            <span className="font-numeric text-green-text">{formatMoney(submission.earning)}</span>
          </p>
        </div>
        <ChevronRight className="size-4 shrink-0 text-text-tertiary rtl:-scale-x-100" aria-hidden />
      </Link>
      <PausedEarnings submission={submission} />
    </Card>
  );
}

/** Applications that have not turned into a submission yet: waiting, approved but not submitted, or declined. */
function ApplicationsList({
  submittedCampaignIds,
}: {
  submittedCampaignIds: string[];
}) {
  const { data } = useMyApplications();
  const open = (data ?? []).filter(
    (application) =>
      !submittedCampaignIds.includes(application.campaignId) &&
      application.status !== "withdrawn",
  );
  if (open.length === 0) return null;
  return (
    <div className="mb-5 flex flex-col gap-2">
      <h2 className="font-display text-base font-semibold text-text">
        {tr("Applications")}
      </h2>
      {open.map((application) => (
        <Link
          key={application.id}
          href={`/creator/campaigns/${application.campaignId}`}
        >
          <Card className="flex items-center justify-between gap-3 p-4 transition-colors hover:bg-surface-hover">
            <div className="min-w-0">
              <p className="truncate font-medium text-text">
                {application.campaignTitle}
              </p>
              <p className="text-xs text-text-muted">
                {application.status === "approved"
                  ? tr("Approved — submit your content")
                  : application.fromInvitation
                    ? tr("From an invitation")
                    : tr("Applied")}
              </p>
            </div>
            <Badge tone={APPLICATION_STATUS[application.status].tone}>
              {tr(APPLICATION_STATUS[application.status].label)}
            </Badge>
          </Card>
        </Link>
      ))}
    </div>
  );
}

/** A Perk campaign the creator joined but hasn't posted for yet: days left, and a link to submit. */
function JoinedCampaignRow({ participation }: { participation: PerkParticipation }) {
  const { campaign } = participation;
  const joinedToday = new Date(participation.joinedAt).toDateString() === new Date().toDateString();
  const days = participation.daysLeft ?? 0;
  return (
    <Link
      href={`/creator/campaigns/${campaign.id}`}
      className="block rounded-2xl border border-border bg-surface p-4 transition-colors hover:bg-surface-hover"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium text-text">{campaign.title}</p>
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-text-muted">
            {campaign.brandName}
            {campaign.perk ? (
              <span className="inline-flex items-center gap-1">
                <Gift className="size-3" aria-hidden />
                {campaign.perk.title}
              </span>
            ) : null}
          </p>
        </div>
        <Badge tone="success">{tr("Joined")}</Badge>
      </div>
      <p className="mt-2 text-xs text-text-muted">
        {joinedToday
          ? tr("Joined today · not submitted yet")
          : tr("Joined {date} · not submitted yet", { date: formatDay(participation.joinedAt, false) })}
      </p>
      <p className="mt-1 flex items-center gap-1 text-sm font-medium text-green-text">
        <Hourglass className="size-4" aria-hidden />
        {days === 1
          ? tr("1 day left — Submit your post")
          : tr("{count} days left — Submit your post", { count: days })}
      </p>
    </Link>
  );
}

/**
 * Counted views against raw views, why any were left out, and whether the earnings are
 * final yet. The per-post breakdown loads when the creator opens it.
 */
function CountedViewsDetails({ submission }: { submission: CreatorSubmission }) {
  const [open, setOpen] = useState(false);
  const posts = useMyCountedViews(submission.campaignId, open);
  const counted = submission.countedViews ?? submission.views;
  if (submission.views === 0) return null;

  return (
    <div className="mt-2 flex flex-col gap-1 text-xs text-text-muted">
      {counted !== submission.views ? (
        <p>
          {tr("{counted} of {raw} views count toward your earnings.", {
            counted: formatCount(counted),
            raw: formatCount(submission.views),
          })}
        </p>
      ) : null}
      <p>
        {submission.earningsFinal
          ? tr("Earnings are final.")
          : submission.earningsFinalAt
            ? tr("Earnings can still change until {date}, when views stop being counted.", {
                date: formatDay(submission.earningsFinalAt, false),
              })
            : tr("Earnings can still change until views stop being counted, 30 days after posting.")}
      </p>
      <button
        type="button"
        className="self-start font-medium text-primary hover:underline"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? tr("Hide how views were counted") : tr("How views were counted")}
      </button>
      {open ? (
        posts.isLoading ? (
          <p>{tr("Loading…")}</p>
        ) : posts.isError ? (
          <p>{tr("Couldn't load the breakdown. Try again later.")}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {(posts.data ?? []).map((post) => (
              <li key={post.platform} className="rounded-xl bg-surface-raised p-2">
                <p className="font-medium text-text">
                  {platformLabel(post.platform)}:{" "}
                  {tr("{counted} counted of {raw} views", {
                    counted: formatCount(post.countedViews),
                    raw: formatCount(post.views),
                  })}
                </p>
                {post.exclusions.length === 0 ? (
                  <p>{tr("Every view counted.")}</p>
                ) : (
                  post.exclusions.map((item) => (
                    <p key={item.reason}>
                      {tr("{label}: {views} left out", {
                        label: exclusionLabel(item.reason),
                        views: formatCount(item.views),
                      })}
                    </p>
                  ))
                )}
                <p>
                  {post.frozenAt
                    ? tr("Final since {date}", { date: formatDay(post.frozenAt, false) })
                    : post.nextReadAt
                      ? tr("Next read {date}", {
                          date: `${formatDay(post.nextReadAt, false)} ${formatClock(post.nextReadAt)}`,
                        })
                      : null}
                </p>
              </li>
            ))}
          </ul>
        )
      ) : null}
    </div>
  );
}
