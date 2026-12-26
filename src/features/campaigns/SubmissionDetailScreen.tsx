"use client";

import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, ExternalLink, Gift } from "lucide-react";

import {
  AsyncContent,
  Avatar,
  Badge,
  Button,
  Card,
  ChoiceChips,
  EmptyState,
  Field,
  Modal,
  Textarea,
  useConfirm,
  type Choice,
} from "@/design-system";
import type {
  CampaignPerk,
  PayoutPreview,
  PayoutQuote,
  PostViews,
  PreviewPost,
  RiskLevel,
  Submission,
  SubmissionHistory,
  SubmissionPost,
  SubmittedClip,
} from "@/shared/api";
import { platformLabel } from "@/shared/format/platform";
import { formatRelativeTime } from "@/shared/format/relativeTime";
import { formatCount, formatMoney } from "@/shared/money/money";
import { BackButton } from "@/shared/nav/BackButton";

import {
  useCampaign,
  useCampaignFraudCases,
  useCloseFraudCase,
  useFlagCreator,
} from "./hooks";
import {
  useApproveSubmission,
  useCampaignSubmissions,
  usePayForNewViews,
  usePayoutPreview,
  useReviewSubmission,
  useSubmissionHistory,
  useSubmissionViews,
  useTrackViews,
  type ViewEntry,
} from "../submissions/hooks";
import { ClipChecks } from "../clipping/ClipChecks";
import { ClipVideo } from "../clipping/ClipVideo";
import { useRecheckClip, useSubmittedClips } from "../clipping/hooks";
import { ClipViews } from "../clipping/SubmittedClipCard";
import { tr } from "@/shared/i18n";
import { riskWarning } from "@/shared/views/countedViews";

export const SUBMISSION_STATUS = {
  pending: { tone: "warning", label: "Pending" },
  needs_changes: { tone: "warning", label: "Changes requested" },
  approved: { tone: "success", label: "Approved" },
  rejected: { tone: "danger", label: "Rejected" },
} as const;

/**
 * One submission, as a brand reviews it: the creator, each post and its views, what it has
 * earned, the full back-and-forth, and every action — approve, request changes, reject,
 * sync or enter views, flag or clear the creator.
 */
export function SubmissionDetailScreen({
  campaignId,
  submissionId,
}: {
  campaignId: string;
  submissionId: string;
}) {
  const campaign = useCampaign(campaignId);
  const submissions = useCampaignSubmissions(campaignId);
  const submission = submissions.data?.find((item) => item.id === submissionId);
  const clips = useSubmittedClips(campaignId, Boolean(campaign.data?.clipTerms));
  const clip = clips.data?.find((item) => item.submissionId === submissionId);

  return (
    <>
      <div className="mb-4">
        <BackButton />
      </div>
      <AsyncContent
        isLoading={submissions.isLoading}
        isError={submissions.isError}
        data={submissions.data}
      >
        {() =>
          submission ? (
            <SubmissionDetail
              campaignId={campaignId}
              campaignTitle={campaign.data?.title}
              perk={
                campaign.data?.kind === "perk" ? campaign.data.perk : undefined
              }
              clip={clip}
              clipMinViews={campaign.data?.clipTerms?.minViewsPerClip}
              submission={submission}
            />
          ) : (
            <EmptyState
              title={tr("Submission not found")}
              description={tr(
                "It may have been removed. Go back to the campaign to see its submissions.",
              )}
            />
          )
        }
      </AsyncContent>
    </>
  );
}

const LEVELS: Choice<RiskLevel>[] = [
  { value: "low", label: "Low concern" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

function SubmissionDetail({
  campaignId,
  campaignTitle,
  perk,
  clip,
  clipMinViews,
  submission,
}: {
  campaignId: string;
  campaignTitle?: string;
  /** Set on a Perk campaign: approving sends the creator a voucher instead of paying. */
  perk?: CampaignPerk;
  /** Set on a Clipping campaign: the clip's checks, views and own earnings. */
  clip?: SubmittedClip;
  /** Set on a Clipping campaign, where views are only ever read from the platforms. */
  clipMinViews?: number;
  submission: Submission;
}) {
  const confirm = useConfirm();
  const history = useSubmissionHistory(submission.id);
  const views = useSubmissionViews(
    submission.id,
    submission.status === "approved",
  );
  const review = useReviewSubmission(campaignId);
  const approval = useApproveSubmission(campaignId);
  const isPending = submission.status === "pending";
  // While it waits on the brand: every channel's views now and what approving would pay.
  // Pending: what approving would pay. Approved: what's owed for views since the last payment.
  // Perk campaigns pay nothing, so there is no payout to preview.
  const preview = usePayoutPreview(
    submission.id,
    !perk && (isPending || submission.status === "approved"),
  );
  const [perkSent, setPerkSent] = useState<{ views: number } | null>(null);
  const payment = usePayForNewViews(campaignId);
  const quote = preview.data?.quote;
  const track = useTrackViews(campaignId);
  const fraudCases = useCampaignFraudCases(campaignId);
  const flag = useFlagCreator(campaignId);
  const closeCase = useCloseFraudCase(campaignId);
  const [rejecting, setRejecting] = useState<
    "reject" | "request_changes" | null
  >(null);
  const [reason, setReason] = useState("");
  const [enteringViews, setEnteringViews] = useState(false);
  const [flagging, setFlagging] = useState(false);
  const [flagLevel, setFlagLevel] = useState<RiskLevel>("medium");
  const [flagNote, setFlagNote] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const byHand = clipMinViews === undefined;

  const status = SUBMISSION_STATUS[submission.status];
  const name = submission.creatorName ?? submission.creatorHandle;
  const readings = views.data ?? [];
  const isBusy =
    review.isPending ||
    approval.isPending ||
    payment.isPending ||
    track.isPending;
  const openCase = (fraudCases.data ?? []).find(
    (item) => item.creatorId === submission.creatorId && item.status === "open",
  );

  const approve = async () => {
    if (perk) {
      const confirmed = await confirm({
        title: tr("Approve this submission?"),
        message: perk.minViews
          ? tr(
              "{creator} gets a voucher for {perk} once the post reaches {views} views.",
              {
                creator: submission.creatorHandle,
                perk: perk.title,
                views: perk.minViews.toLocaleString('en'),
              },
            )
          : tr(
              "{creator} gets a voucher for {perk} to use on their next visit.",
              {
                creator: submission.creatorHandle,
                perk: perk.title,
              },
            ),
        confirmLabel: tr("Approve"),
      });
      if (!confirmed) return;
      approval.mutate(submission.id, {
        onSuccess: (outcome) => setPerkSent({ views: outcome.views }),
      });
      return;
    }
    const paysNow = quote && quote.payNow.minorUnits > 0;
    const confirmed = await confirm({
      title: paysNow
        ? tr("Approve and pay {payNow}?", { payNow: formatMoney(quote.payNow) })
        : tr("Approve this submission?"),
      message: approvalMessage(submission.creatorHandle, quote, !byHand),
      confirmLabel: paysNow
        ? tr("Approve & pay {payNow}", { payNow: formatMoney(quote.payNow) })
        : tr("Approve"),
    });
    if (!confirmed) return;
    setNotice(null);
    approval.mutate(submission.id, {
      onSuccess: (outcome) =>
        setNotice(
          outcome.payoutDeferred
            ? tr("Approved. Payment couldn't go through; you can pay from this page.")
            : outcome.paidNow.minorUnits > 0
              ? tr("Approved. {paidNow} paid to {creatorHandle}.", { paidNow: formatMoney(outcome.paidNow), creatorHandle: submission.creatorHandle })
              : byHand
                ? tr("Approved. Nothing to pay yet; pay for new views here when they come in.")
                : tr("Approved. This clip is paid automatically as its views grow."),
        ),
    });
  };

  const payNewViews = async () => {
    if (!quote) return;
    const amount = formatMoney(quote.payNow);
    const confirmed = await confirm({
      title: tr("Pay {amount}?", { amount }),
      message: tr(
        "{creatorHandle} gets {amount} for the views their posts gained since you last paid.",
        { creatorHandle: submission.creatorHandle, amount },
      ),
      confirmLabel: tr("Pay {amount}", { amount }),
    });
    if (!confirmed) return;
    setNotice(null);
    payment.mutate(submission.id, {
      onSuccess: (outcome) =>
        setNotice(
          outcome.payoutDeferred
            ? tr("Payment couldn't go through. Try again in a moment.")
            : tr("{paidNow} paid to {creatorHandle}.", { paidNow: formatMoney(outcome.paidNow), creatorHandle: submission.creatorHandle }),
        ),
      onError: (error) =>
        setNotice(
          error instanceof Error
            ? error.message
            : tr("Payment couldn't go through. Try again in a moment."),
        ),
    });
  };

  const updateViews = async (entries?: ViewEntry[]) => {
    setNotice(null);
    setEnteringViews(false);
    try {
      const outcome = await track.mutateAsync({
        submissionId: submission.id,
        entries,
      });
      if (outcome.status === "unavailable") {
        setNotice(
          tr('{value} Use "Enter views" to add them.', {
            value: outcome.message ?? "Views could not be read.",
          }),
        );
      } else {
        setNotice(
          outcome.message
            ? tr("Views updated. {message}", { message: outcome.message })
            : tr("Views updated."),
        );
      }
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : tr("Could not update views."),
      );
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Avatar name={name} src={submission.creatorAvatarUrl} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-2xl font-semibold text-text">
            {name}
          </h1>
          <p className="truncate text-sm text-text-muted">
            <bdi>{submission.creatorHandle}</bdi>
            {campaignTitle ? ` · ${campaignTitle}` : ""}
          </p>
        </div>
        <Badge tone={status.tone}>{tr(status.label)}</Badge>
      </div>

      {submission.status === "needs_changes" ? (
        <Card className="flex flex-col gap-1">
          <p className="text-sm text-warning">
            {tr("Waiting for the creator to send a revision.")}
          </p>
          {submission.changeRequest ? (
            <p className="text-xs text-text-muted">
              {tr("You asked: {changeRequest}", {
                changeRequest: submission.changeRequest,
              })}
            </p>
          ) : null}
        </Card>
      ) : null}
      {submission.status === "rejected" ? (
        <Card className="flex flex-col gap-1">
          <p className="text-sm text-danger">
            {tr("You rejected this submission.")}
          </p>
          {submission.rejectionReason ? (
            <p className="text-xs text-text-muted">
              {tr("Reason: {rejectionReason}", {
                rejectionReason: submission.rejectionReason,
              })}
            </p>
          ) : null}
        </Card>
      ) : null}

      {clip ? (
        <ClipSection
          campaignId={campaignId}
          clip={clip}
          currency={submission.earning.currency}
          minViews={clipMinViews ?? 0}
          // An uploaded file is already shown with the posts.
          showVideo={submission.kind !== "upload"}
        />
      ) : null}

      <section>
        <h2 className="mb-3 font-display text-lg font-semibold text-text">
          {tr("Posts")}
        </h2>
        <Card className="flex flex-col divide-y divide-border p-0">
          {submission.posts.map((post) => (
            <PostRow
              key={post.platform}
              post={post}
              verified={
                submission.verifiedPlatforms?.includes(post.platform) ?? false
              }
              reading={readings.find(
                (reading) => reading.platform === post.platform,
              )}
              showViews={submission.status === "approved"}
              preview={
                isPending
                  ? preview.data?.posts.find(
                      (item) => item.platform === post.platform && item.url,
                    )
                  : undefined
              }
              previewLoading={isPending && preview.isLoading}
              onEnterViews={byHand ? () => setEnteringViews(true) : undefined}
              enterDisabled={isBusy}
            />
          ))}
          {submission.kind === "upload" ? (
            // The original file that came with the posts. Older submissions sent only a
            // video, so their typed-in views are shown here.
            <div className="flex flex-col gap-2 p-4">
              <p className="text-[13px] font-medium text-text-muted">
                {tr("Original video")}
              </p>
              <video
                src={submission.postUrl}
                controls
                playsInline
                preload="metadata"
                className="max-h-[520px] w-full rounded-xl bg-black object-contain"
              >
                <a
                  href={submission.postUrl}
                  className="text-sm text-green-text"
                >
                  {tr("Download the video")}
                </a>
              </video>
              {submission.posts.length === 0 && readings[0] ? (
                <ReadingLine reading={readings[0]} />
              ) : null}
            </div>
          ) : null}
          {submission.note ? (
            <div className="flex flex-col gap-1 p-4">
              <p className="text-xs uppercase tracking-wide text-text-tertiary">
                {tr("Note from the creator")}
              </p>
              <p className="text-sm text-text">{submission.note}</p>
            </div>
          ) : null}
        </Card>
      </section>

      {perk && perkSent ? (
        <PerkSentCard
          creator={submission.creatorHandle}
          perk={perk}
          views={perkSent.views}
          campaignId={campaignId}
        />
      ) : null}

      {isPending && perk ? (
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold text-text">
            {tr("Reward on approval")}
          </h2>
          <Card className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2 font-medium text-text">
              <Gift className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{perk.title}</span>
            </span>
            <span className="text-sm text-text-muted">
              {tr("Perk on approval")}
            </span>
          </Card>
        </section>
      ) : isPending ? (
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold text-text">
            {tr("Payout on approval")}
          </h2>
          <PayoutCard
            preview={preview.data}
            loading={preview.isLoading}
            failed={preview.isError}
            notice={notice}
          />
        </section>
      ) : null}

      {isPending ? (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            className="sm:w-auto"
            loading={approval.isPending}
            disabled={isBusy || (!perk && preview.isLoading)}
            onClick={() => void approve()}
          >
            {quote && quote.payNow.minorUnits > 0
              ? tr("Approve & pay {payNow}", {
                  payNow: formatMoney(quote.payNow),
                })
              : tr("Approve")}
          </Button>
          <Button
            variant="secondary"
            className="sm:w-auto"
            disabled={isBusy}
            onClick={() => setRejecting("request_changes")}
          >
            {tr("Request changes")}
          </Button>
          <Button
            variant="secondary"
            className="sm:w-auto"
            disabled={isBusy}
            onClick={() => setRejecting("reject")}
          >
            {tr("Reject")}
          </Button>
        </div>
      ) : null}
      {review.error || approval.error ? (
        <p className="text-xs text-danger">
          {(review.error ?? approval.error) instanceof Error
            ? (review.error ?? approval.error)?.message
            : tr("Could not save your decision.")}
        </p>
      ) : null}

      {submission.status === "approved" ? (
        <>
          <section>
            <h2 className="mb-3 font-display text-lg font-semibold text-text">
              {tr("Views and earnings")}
            </h2>
            <Card className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-4">
                <Total
                  label={tr("Counted views")}
                  value={formatCount(submission.countedViews ?? submission.views)}
                />
                {perk ? (
                  <Total label={tr("Perk")} value={tr("Perk sent")} />
                ) : (
                  <Total
                    // A clipper is paid for all their clips together, so this is their total.
                    label={byHand ? tr("Earned") : tr("Earned, all their clips")}
                    value={formatMoney(submission.earning)}
                  />
                )}
              </div>
              {quote && quote.payNow.minorUnits > 0 ? (
                <div className="flex items-center gap-3 rounded-xl bg-surface-raised p-3">
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="text-sm font-medium text-text">
                      {formatMoney(quote.payNow)} {tr("unpaid")}
                    </p>
                    <p className="text-xs text-text-muted">
                      {byHand
                        ? tr("For views since the last payment. Nothing pays until you do.")
                        : tr("Paid automatically about once a day, or pay it now.")}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    fullWidth={false}
                    loading={payment.isPending}
                    disabled={isBusy}
                    onClick={() => void payNewViews()}
                  >
                    {tr("Pay {payNow}", { payNow: formatMoney(quote.payNow) })}
                  </Button>
                </div>
              ) : null}
              {!perk &&
              (submission.countedViews ?? submission.views) !== submission.views ? (
                <p className="text-xs text-text-muted">
                  {tr(
                    "{counted} of {raw} views count toward pay. Paid views and repeat views from the same accounts are left out.",
                    {
                      counted: formatCount(submission.countedViews ?? submission.views),
                      raw: formatCount(submission.views),
                    },
                  )}
                </p>
              ) : null}
              {riskWarning(submission.risk, submission.riskScore, submission.riskSignals) ? (
                <p className="text-xs text-warning">
                  {riskWarning(submission.risk, submission.riskScore, submission.riskSignals)}
                </p>
              ) : null}
              {notice ? (
                <p className="text-xs text-text-muted">{notice}</p>
              ) : null}
              <div className="flex gap-2">
                <Button
                  size="sm"
                  fullWidth={false}
                  loading={track.isPending}
                  disabled={isBusy}
                  onClick={() => void updateViews()}
                >
                  {tr("Sync views")}
                </Button>
                {byHand ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    fullWidth={false}
                    disabled={isBusy}
                    onClick={() => setEnteringViews(true)}
                  >
                    {tr("Enter views")}
                  </Button>
                ) : null}
              </div>
            </Card>
          </section>

          <section>
            <h2 className="mb-3 font-display text-lg font-semibold text-text">
              {tr("Earnings review")}
            </h2>
            <Card className="flex flex-col items-start gap-3">
              {submission.earningsPaused ? (
                <>
                  <p className="text-sm text-warning">
                    {tr(
                      "Earnings paused. This creator earns nothing more here until you clear the flag.",
                    )}
                  </p>
                  <Button
                    size="sm"
                    variant="secondary"
                    fullWidth={false}
                    loading={closeCase.isPending}
                    disabled={!openCase}
                    onClick={() =>
                      openCase &&
                      closeCase.mutate({ caseId: openCase.id, action: "clear" })
                    }
                  >
                    {tr("Clear flag and resume")}
                  </Button>
                </>
              ) : (
                <>
                  <p className="text-sm text-text-muted">
                    {tr(
                      "If something looks wrong, flag the creator to pause their earnings on this campaign while it is reviewed.",
                    )}
                  </p>
                  <Button
                    size="sm"
                    variant="secondary"
                    fullWidth={false}
                    disabled={isBusy}
                    onClick={() => {
                      setFlagLevel(
                        submission.risk === "high" ? "high" : "medium",
                      );
                      setFlagNote("");
                      setFlagging(true);
                    }}
                  >
                    {tr("Flag creator")}
                  </Button>
                </>
              )}
            </Card>
          </section>
        </>
      ) : null}

      <section>
        <h2 className="mb-3 font-display text-lg font-semibold text-text">
          {tr("History")}
        </h2>
        <Card className="flex flex-col gap-4">
          <Timeline history={history.data} />
        </Card>
      </section>

      <EnterViewsModal
        open={enteringViews}
        submission={submission}
        readings={isPending ? previewReadings(preview.data) : readings}
        onClose={() => setEnteringViews(false)}
        onSave={(entries) => void updateViews(entries)}
      />

      <Modal
        open={flagging}
        onClose={() => setFlagging(false)}
        title={tr("Flag for review")}
      >
        <p className="text-sm text-text-muted">
          {tr(
            "{name} will stop earning on this campaign right away and be told why. Earnings already paid stay paid. You can clear the flag at any time and earning resumes.",
            { name },
          )}
        </p>
        <ChoiceChips
          accessibilityLabel={tr("How serious is the concern")}
          choices={LEVELS}
          value={flagLevel}
          onChange={setFlagLevel}
        />
        <Textarea
          placeholder={tr("What looks wrong? (shown to the creator)")}
          value={flagNote}
          onChange={(event) => setFlagNote(event.target.value)}
        />
        {flag.error ? (
          <p className="text-xs text-danger">
            {flag.error instanceof Error
              ? flag.error.message
              : tr("Could not flag this creator.")}
          </p>
        ) : null}
        <Button
          variant="danger"
          disabled={flagNote.trim().length < 5}
          loading={flag.isPending}
          onClick={() =>
            flag.mutate(
              {
                creatorId: submission.creatorId,
                level: flagLevel,
                note: flagNote.trim(),
              },
              { onSuccess: () => setFlagging(false) },
            )
          }
        >
          {tr("Pause earnings and flag")}
        </Button>
      </Modal>

      <Modal
        open={rejecting !== null}
        onClose={() => setRejecting(null)}
        title={
          rejecting === "request_changes"
            ? tr("Request changes")
            : tr("Reject submission")
        }
      >
        <p className="text-sm text-text-muted">
          {rejecting === "request_changes"
            ? tr(
                "Tell {creatorHandle} what to change. They can submit revised posts.",
                { creatorHandle: submission.creatorHandle },
              )
            : tr("Tell {creatorHandle} why this doesn’t fit the brief.", {
                creatorHandle: submission.creatorHandle,
              })}
        </p>
        <Textarea
          placeholder={
            rejecting === "request_changes"
              ? tr("e.g. Add the #ad label and tag @brand")
              : tr("Reason for rejection")
          }
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
        <Button
          variant={rejecting === "request_changes" ? "primary" : "danger"}
          disabled={reason.trim().length < 3}
          onClick={() => {
            if (!rejecting) return;
            review.mutate({
              submissionId: submission.id,
              decision: rejecting,
              reason: reason.trim(),
            });
            setRejecting(null);
            setReason("");
          }}
        >
          {rejecting === "request_changes"
            ? tr("Send change request")
            : tr("Reject submission")}
        </Button>
      </Modal>
    </div>
  );
}

/** A clip's checks, its views on the way to earning, and the clip itself. */
function ClipSection({
  campaignId,
  clip,
  currency,
  minViews,
  showVideo,
}: {
  campaignId: string;
  clip: SubmittedClip;
  currency: string;
  minViews: number;
  showVideo: boolean;
}) {
  const recheck = useRecheckClip(campaignId);
  return (
    <section>
      <h2 className="mb-3 font-display text-lg font-semibold text-text">
        {tr("Clip checks")}
      </h2>
      <Card className="flex flex-col gap-3.5">
        <ClipChecks check={clip.check} />
        <ClipViews clip={clip} currency={currency} minViews={minViews} />
        <p className="text-xs text-text-muted">
          {tr(
            "Approved clips are paid automatically as their views grow, once they pass the checks and the minimum views.",
          )}
        </p>
        {clip.status === "PENDING" || clip.status === "APPROVED" ? (
          <div>
            <Button
              size="sm"
              variant="secondary"
              fullWidth={false}
              loading={recheck.isPending}
              disabled={recheck.isSuccess}
              onClick={() => recheck.mutate(clip.submissionId)}
            >
              {recheck.isSuccess
                ? tr("Checking again. The result will show here soon.")
                : tr("Check again")}
            </Button>
          </div>
        ) : null}
        {recheck.error ? (
          <p className="text-xs text-danger">{recheck.error.message}</p>
        ) : null}
        {clip.videoUrl && showVideo ? <ClipVideo url={clip.videoUrl} /> : null}
      </Card>
    </section>
  );
}

function PostRow({
  post,
  verified,
  reading,
  showViews,
  preview,
  previewLoading,
  onEnterViews,
  enterDisabled,
}: {
  post: SubmissionPost;
  verified: boolean;
  reading?: PostViews;
  showViews: boolean;
  preview?: PreviewPost;
  previewLoading?: boolean;
  onEnterViews?: () => void;
  enterDisabled?: boolean;
}) {
  const views = postViews({ reading, showViews, preview, previewLoading });
  // Counts that aren't read from the platform are typed in by the brand.
  const canEnter = Boolean(onEnterViews) && views.typedIn;
  const label = platformLabel(post.platform);
  return (
    <div className="flex items-center gap-4 p-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="flex items-center gap-1.5 text-sm font-medium text-text">
          {label}
          {verified ? (
            <BadgeCheck
              aria-label={tr("Verified account")}
              className="size-4 text-green-text"
            />
          ) : (
            <span className="text-xs font-normal text-text-tertiary">
              {tr("Unverified")}
            </span>
          )}
        </p>
        <a
          href={post.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-w-0 items-center gap-1.5 text-xs text-text-muted hover:text-text hover:underline"
        >
          <span className="truncate">{displayUrl(post.url)}</span>
          <ExternalLink
            aria-hidden
            className="size-3 shrink-0 text-text-tertiary"
          />
        </a>
      </div>
      {views.shown ? (
        <div className="flex shrink-0 flex-col items-end gap-0.5">
          <span
            className={`font-numeric text-sm ${views.count === null ? "text-text-tertiary" : "text-text"}`}
          >
            {views.count === null ? "—" : formatCount(views.count)}
          </span>
          {canEnter ? (
            <button
              type="button"
              disabled={enterDisabled}
              onClick={onEnterViews}
              aria-label={tr("Enter views for {label}", { label })}
              className="text-xs text-green-text hover:underline disabled:opacity-50"
            >
              {views.count === null ? tr("Enter views") : tr("Edit")}
            </button>
          ) : (
            <span className="text-xs text-text-tertiary">{views.detail}</span>
          )}
        </div>
      ) : null}
    </div>
  );
}

/** What a post's views column shows: the count, where it came from, and if it's typed in. */
function postViews({
  reading,
  showViews,
  preview,
  previewLoading,
}: {
  reading?: PostViews;
  showViews: boolean;
  preview?: PreviewPost;
  previewLoading?: boolean;
}): { shown: boolean; count: number | null; detail: string; typedIn: boolean } {
  const detail = (source: string | null | undefined, at?: string) =>
    `${source === "live" ? tr("views now") : source === "manual" ? tr("entered") : tr("synced")}${
      at && source !== "live" ? ` ${formatRelativeTime(at)}` : ""
    }`;
  if (showViews) {
    if (!reading?.capturedAt)
      return {
        shown: true,
        count: null,
        detail: tr("No views yet"),
        typedIn: true,
      };
    return {
      shown: true,
      count: reading.views,
      detail: detail(
        reading.source === "platform" ? "platform" : "manual",
        reading.capturedAt,
      ),
      typedIn: reading.source !== "platform",
    };
  }
  if (preview) {
    return {
      shown: true,
      count: preview.views,
      detail: detail(preview.source, preview.capturedAt),
      typedIn: preview.source !== "live",
    };
  }
  if (previewLoading)
    return { shown: true, count: null, detail: tr("Reading…"), typedIn: false };
  return { shown: false, count: null, detail: "", typedIn: false };
}

/** A post link without the scheme and "www.", which only add noise in a narrow row. */
function displayUrl(url: string): string {
  return url
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/$/, "");
}

function ReadingLine({ reading }: { reading?: PostViews }) {
  if (!reading?.capturedAt)
    return (
      <p className="text-xs text-text-tertiary">
        {tr("No views recorded yet")}
      </p>
    );
  return (
    <p className="text-xs text-text-tertiary">
      <span className="font-numeric text-sm text-text">
        {formatCount(reading.views)}
      </span>{" "}
      {tr("views ·")} {reading.source === "platform" ? "synced" : "entered"}{" "}
      {formatRelativeTime(reading.capturedAt)}
    </p>
  );
}

/** What approving pays now and why, so the brand sees the cost before deciding. */
function PayoutCard({
  preview,
  loading,
  failed,
  notice,
}: {
  preview?: PayoutPreview;
  loading: boolean;
  failed: boolean;
  notice: string | null;
}) {
  if (!preview) {
    return (
      <Card>
        <p className="text-sm text-text-muted">
          {failed
            ? tr("Couldn't work out the payout. Refresh to try again.")
            : loading
              ? tr("Reading current views…")
              : ""}
        </p>
      </Card>
    );
  }
  const { quote } = preview;
  return (
    <Card className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-4">
        <Total
          label={tr("Counted views")}
          value={formatCount(preview.totalCountedViews)}
        />
        <Total label={tr("Pay now")} value={formatMoney(quote.payNow)} />
      </div>
      {preview.totalCountedViews !== preview.totalViews ? (
        <p className="text-xs text-text-muted">
          {tr(
            "{counted} of {raw} views count toward pay. Paid views and repeat views from the same accounts are left out.",
            {
              counted: formatCount(preview.totalCountedViews),
              raw: formatCount(preview.totalViews),
            },
          )}
        </p>
      ) : null}
      <p className="text-xs text-text-muted">
        {quote.rewardType === "fixed"
          ? tr("Fixed reward of {reward}", {
              reward: formatMoney(quote.reward),
            })
          : tr("{reward} per 1,000 counted views", {
              reward: formatMoney(quote.reward),
            })}
        {quote.cap
          ? tr(" · up to {cap} per creator", { cap: formatMoney(quote.cap) })
          : ""}
      </p>
      {quote.alreadyPaid.minorUnits > 0 ? (
        <p className="text-xs text-text-muted">
          {tr(
            "{alreadyPaid} already paid on this campaign; only the difference is paid now.",
            { alreadyPaid: formatMoney(quote.alreadyPaid) },
          )}
        </p>
      ) : null}
      {quote.paused ? (
        <p className="text-xs text-warning">
          {tr("Earnings are paused for this creator, so nothing is paid now.")}
        </p>
      ) : quote.limitedBy === "budget" ? (
        <p className="text-xs text-warning">
          {tr("Held to the {budgetRemaining} left in the funded budget.", {
            budgetRemaining: formatMoney(quote.budgetRemaining),
          })}
        </p>
      ) : quote.limitedBy === "cap" ? (
        <p className="text-xs text-text-muted">
          {tr("Held to the per-creator limit.")}
        </p>
      ) : null}
      {notice ? <p className="text-xs text-text-muted">{notice}</p> : null}
    </Card>
  );
}

/** The preview's counts in the shape the views form fills its fields from. */
function previewReadings(preview: PayoutPreview | undefined): PostViews[] {
  return (preview?.posts ?? []).map((post) => ({
    platform: post.platform,
    url: post.url,
    views: post.views ?? 0,
    countedViews: post.countedViews ?? post.views ?? 0,
    likes: 0,
    comments: 0,
    shares: 0,
    capturedAt: post.capturedAt,
  }));
}

/** The confirm message: who gets what, for which views, and what happens after. */
function approvalMessage(
  handle: string,
  quote: PayoutQuote | undefined,
  /** Clips are paid as their views grow, without the brand. */
  paidAutomatically: boolean,
): string {
  if (!quote)
    return tr("{handle} will be paid for their verified views on this post.", { handle });
  if (quote.paused)
    return tr("{handle}'s earnings are paused for review, so nothing is paid until the flag is cleared.", { handle });
  if (quote.rewardType === "fixed")
    return tr("{handle} gets the fixed reward of {payNow} now.", { handle, payNow: formatMoney(quote.payNow) });
  if (paidAutomatically) {
    return quote.payNow.minorUnits === 0
      ? tr("Nothing is paid now. This clip is paid automatically once it passes the checks and reaches the minimum views.")
      : tr("{handle} gets {payNow} now. After this, clips are paid automatically as their views grow.", { handle, payNow: formatMoney(quote.payNow) });
  }
  if (quote.payNow.minorUnits === 0) {
    return tr("No views have been counted yet, so nothing is paid now. Pay for views from this page once they're in.");
  }
  return tr("{handle} gets {payNow} now for {views} views at {reward} per 1,000. Views after this are paid only when you pay for them.", { handle, payNow: formatMoney(quote.payNow), views: formatCount(quote.views), reward: formatMoney(
    quote.reward,
  ) });
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs uppercase tracking-wide text-text-tertiary">
        {label}
      </p>
      <p className="font-numeric text-2xl leading-none text-text">{value}</p>
    </div>
  );
}

/** One field per post, or a single one for an uploaded video. Only changed counts are saved. */
function EnterViewsModal({
  open,
  submission,
  readings,
  onClose,
  onSave,
}: {
  open: boolean;
  submission: Submission;
  readings: PostViews[];
  onClose: () => void;
  onSave: (entries: ViewEntry[]) => void;
}) {
  const fields =
    submission.posts.length === 0
      ? [
          {
            key: "upload",
            platform: undefined,
            current: readings[0]?.views ?? submission.views,
          },
        ]
      : submission.posts.map((post) => ({
          key: post.platform,
          platform: post.platform,
          current:
            readings.find((reading) => reading.platform === post.platform)
              ?.views ?? (submission.posts.length === 1 ? submission.views : 0),
        }));
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [openedFor, setOpenedFor] = useState(false);

  // Fill the fields in each time the modal opens, not on every refetch while typing.
  if (open !== openedFor) {
    setOpenedFor(open);
    if (open) {
      setDrafts(
        Object.fromEntries(
          fields.map((field) => [
            field.key,
            field.current > 0 ? String(field.current) : "",
          ]),
        ),
      );
    }
  }

  const entries = fields.flatMap((field): ViewEntry[] => {
    const draft = (drafts[field.key] ?? "").replace(/[^0-9]/g, "");
    if (!draft) return [];
    const views = Number(draft);
    if (!Number.isSafeInteger(views) || views === field.current) return [];
    return [{ platform: field.platform, views }];
  });

  return (
    <Modal open={open} onClose={onClose} title={tr("Enter views")}>
      <p className="text-sm text-text-muted">
        {fields.length > 1
          ? tr(
              "The total views each of {creatorHandle}'s posts has right now.",
              { creatorHandle: submission.creatorHandle },
            )
          : tr("The total views {creatorHandle}'s post has right now.", {
              creatorHandle: submission.creatorHandle,
            })}{" "}
        {tr("Nothing is paid until you approve or pay.")}
      </p>
      {fields.map((field) => (
        <Field
          key={field.key}
          label={
            field.platform
              ? tr("{platform} views", { platform: platformLabel(field.platform) })
              : tr("Total views")
          }
          inputMode="numeric"
          placeholder="e.g. 12500"
          value={drafts[field.key] ?? ""}
          onChange={(event) =>
            setDrafts((current) => ({
              ...current,
              [field.key]: event.target.value,
            }))
          }
        />
      ))}
      <Button disabled={entries.length === 0} onClick={() => onSave(entries)}>
        {tr("Save views")}
      </Button>
    </Modal>
  );
}

const DECISION_LABEL = {
  approve: "Approved",
  request_changes: "Changes requested",
  reject: "Rejected",
} as const;

/** Every version the creator sent and every decision on it, oldest first. */
function Timeline({ history }: { history?: SubmissionHistory }) {
  if (!history)
    return <p className="text-sm text-text-muted">{tr("Loading history…")}</p>;
  const events = [
    ...history.revisions.map((revision, index) => ({
      at: revision.createdAt,
      title: index === 0 ? tr("Submitted") : tr("Revision sent"),
      detail: [
        revision.posts.map((post) => platformLabel(post.platform)).join(", "),
        revision.kind === "upload" ? tr("Uploaded a video") : "",
      ]
        .filter(Boolean)
        .join(" · "),
      note: revision.note,
    })),
    ...history.reviews.map((entry) => ({
      at: entry.createdAt,
      title: tr(DECISION_LABEL[entry.decision]),
      detail: undefined,
      note: entry.note,
    })),
  ].sort((a, b) => a.at.localeCompare(b.at));

  return (
    <>
      {events.map((event, index) => (
        <div key={`${event.at}-${index}`} className="flex flex-col gap-0.5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-text">{event.title}</p>
            <p className="text-xs text-text-tertiary">
              {formatRelativeTime(event.at)}
            </p>
          </div>
          {event.detail ? (
            <p className="text-xs text-text-muted">{event.detail}</p>
          ) : null}
          {event.note ? (
            <p className="text-sm text-text">“{event.note}”</p>
          ) : null}
        </div>
      ))}
    </>
  );
}

/** Approved on a Perk campaign: the voucher went out, or goes out at the views needed. */
function PerkSentCard({
  creator,
  perk,
  views,
  campaignId,
}: {
  creator: string;
  perk: CampaignPerk;
  views: number;
  campaignId: string;
}) {
  const waiting = perk.minViews !== undefined && views < perk.minViews;
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-primary/15 px-[18px] py-4">
      <p className="flex items-center gap-2 font-display text-lg font-semibold text-text">
        <Gift className="size-[18px]" aria-hidden />
        {waiting ? tr("Approved!") : tr("Approved — Perk Sent!")}
      </p>
      <p className="text-sm text-text-muted">
        {waiting
          ? tr(
              "{creator} gets the voucher for {perk} once the post reaches {views} views.",
              {
                creator,
                perk: perk.title,
                views: perk.minViews?.toLocaleString('en'),
              },
            )
          : tr(
              "{creator} just received a voucher for {perk} to use on their next visit to your store.",
              {
                creator,
                perk: perk.title,
              },
            )}
      </p>
      <Link
        href={`/brand/campaigns/${campaignId}`}
        className="text-sm font-medium text-green-text hover:underline"
      >
        {tr("Back to Submissions")}
      </Link>
    </div>
  );
}
