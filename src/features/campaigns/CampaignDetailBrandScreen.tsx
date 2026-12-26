"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  ChevronRight,
  LifeBuoy,
  Pencil,
  UserPlus,
  XCircle,
} from "lucide-react";

import {
  ActionsMenu,
  AsyncContent,
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  ProgressBar,
  TabBar,
  Textarea,
  useConfirm,
  type MenuAction,
} from "@/design-system";
import { errorCodeOf, type Campaign, type FraudCase, type Submission } from "@/shared/api";
import {
  formatCampaignReward,
  formatCount,
  formatMoney,
} from "@/shared/money/money";
import { platformLabel, platformsLabel } from "@/shared/format/platform";
import { BackButton } from "@/shared/nav/BackButton";

import { ApplicationsReview, visibleApplications } from "./ApplicationsReview";
import {
  BudgetTransfersList,
  MoveBudgetModal,
  RiskAlertsBanner,
} from "./CampaignBudgetAndRisk";
import { CampaignCover } from "./CampaignCover";
import { FundingDialog } from "./CreateCampaignScreen";
import { SUBMISSION_STATUS } from "./SubmissionDetailScreen";
import {
  CampaignAboutSection,
  CampaignBriefSection,
  CampaignReferencesSection,
  CampaignRequirementsSection,
  CampaignScheduleSection,
} from "./CampaignInfoSections";
import { useOpenDispute } from "@/shared/disputes/hooks";
import {
  useCampaign,
  useCampaignFraudCases,
  useCloseFraudCase,
  useSetCampaignStatus,
} from "./hooks";
import {
  useCampaignApplications,
  useCampaignSubmissions,
} from "../submissions/hooks";
import { tr } from "@/shared/i18n";
import { BrandChallengeSection } from "../gamification/CampaignChallengeSection";
import { BrandPlacesSection } from "../nearby/BrandPlacesSection";
import { automaticReviewReason } from "@/shared/views/countedViews";
import { useBrandBilling } from "../earnings/hooks";
import { ParticipantsSection } from "../perks/ParticipantsSection";
import { BrandOutreachSection } from "../outreach/BrandOutreachSection";
import { ClipReviewList } from "../clipping/ClipReviewList";
import { ClipTermsCard } from "../clipping/ClipTermsCard";
import { useClipSources } from "../clipping/hooks";
import { SourceLibrary } from "../clipping/SourceLibrary";
import { useSubscribeAndPublish } from "../perks/hooks";
import { PerkPill } from "../perks/ui";

export function CampaignDetailBrandScreen({
  campaignId,
  returnedFromStripe = false,
  placesApiKey,
}: {
  campaignId: string;
  /** GOOGLE_PLACES_API_KEY; without it places can be seen but not changed. */
  placesApiKey?: string;
  /** Back from Stripe after Subscribe & Publish: the campaign goes live once it's paid. */
  returnedFromStripe?: boolean;
}) {
  const campaignQuery = useCampaign(campaignId);
  const waitingForPayment =
    returnedFromStripe && campaignQuery.data?.status === "draft";
  const { refetch } = campaignQuery;
  useEffect(() => {
    if (!waitingForPayment) return;
    const timer = window.setInterval(() => void refetch(), 4000);
    return () => window.clearInterval(timer);
  }, [waitingForPayment, refetch]);

  return (
    <>
      {waitingForPayment ? (
        <div className="mb-4 rounded-2xl bg-primary/15 px-4 py-3 text-sm text-text">
          <p className="font-semibold">{tr("Finishing your payment")}</p>
          <p className="text-text-muted">
            {tr(
              "Your campaign goes live as soon as Stripe confirms the payment.",
            )}
          </p>
        </div>
      ) : null}
      <AsyncContent
        isLoading={campaignQuery.isLoading}
        isError={campaignQuery.isError}
        data={campaignQuery.data}
      >
        {(campaign) => <CampaignDetail campaign={campaign} placesApiKey={placesApiKey} />}
      </AsyncContent>
    </>
  );
}

type CampaignTab = "overview" | "applications" | "submissions";

function CampaignDetail({
  campaign,
  placesApiKey,
}: {
  campaign: Campaign;
  placesApiKey?: string;
}) {
  const router = useRouter();
  const submissionsQuery = useCampaignSubmissions(campaign.id);
  const applicationsQuery = useCampaignApplications(campaign.id);
  const setStatus = useSetCampaignStatus(campaign.id);
  const publishPerk = useSubscribeAndPublish();
  const billing = useBrandBilling();
  const perk = campaign.kind === "perk";
  const subscribed =
    billing.data?.perksPlan === "active" ||
    billing.data?.perksPlan === "past_due";
  const confirm = useConfirm();
  const fraudCases = useCampaignFraudCases(campaign.id);
  const closeCase = useCloseFraudCase(campaign.id);
  const openDispute = useOpenDispute();
  const [reporting, setReporting] = useState(false);
  const [moving, setMoving] = useState(false);
  const [funding, setFunding] = useState(false);
  const [problem, setProblem] = useState("");
  const clipping = Boolean(campaign.clipTerms);
  const sources = useClipSources(campaign.id, clipping);
  const missingVideo =
    sources.data !== undefined &&
    !sources.data.some((source) => source.status === "READY");
  const [triedWithoutVideo, setTriedWithoutVideo] = useState(false);

  const publish = () => {
    // Asked for before the budget is paid, so nobody pays for a campaign that can't start.
    if (missingVideo) {
      setTriedWithoutVideo(true);
      return;
    }
    setStatus.mutate("live", {
      onError: (error) => {
        if (errorCodeOf(error) === "CAMPAIGN_NOT_FUNDED") setFunding(true);
      },
    });
  };

  const closeCampaign = async () => {
    const confirmed = await confirm({
      title: tr("Close this campaign?"),
      message: tr(
        "Creators will no longer be able to submit to it. This cannot be undone.",
      ),
      confirmLabel: tr("Close campaign"),
      tone: "danger",
    });
    if (confirmed) setStatus.mutate("closed");
  };

  // Every submission carries its creator's total for the campaign, so a creator with
  // several clips counts once.
  const earnedByCreator = new Map(
    (submissionsQuery.data ?? []).map((item) => [
      item.creatorId,
      item.earning.minorUnits,
    ]),
  );
  const spentMinor = [...earnedByCreator.values()].reduce(
    (total, earned) => total + earned,
    0,
  );
  const spent = { ...campaign.budgetSpent, minorUnits: spentMinor };
  const spentRatio = campaign.budget.minorUnits
    ? spent.minorUnits / campaign.budget.minorUnits
    : 0;

  const [tab, setTab] = useState<CampaignTab>("overview");
  const pendingApplications = visibleApplications(
    applicationsQuery.data,
  ).filter((application) => application.status === "pending").length;
  const pendingSubmissions = (submissionsQuery.data ?? []).filter(
    (submission) => submission.status === "pending",
  ).length;

  const actions: MenuAction[] = [
    ...(campaign.status === "live"
      ? [
          {
            key: "invite",
            label: tr("Invite creators"),
            icon: UserPlus,
            onSelect: () =>
              router.push(`/brand/creators?campaign=${campaign.id}`),
          },
        ]
      : []),
    {
      key: "report",
      label: tr("View report"),
      icon: BarChart3,
      onSelect: () => router.push(`/brand/campaigns/${campaign.id}/report`),
    },
    ...(campaign.status !== "closed"
      ? [
          {
            key: "edit",
            label: tr("Edit campaign"),
            icon: Pencil,
            onSelect: () => router.push(`/brand/campaigns/${campaign.id}/edit`),
          },
        ]
      : []),
    ...(campaign.status !== "closed" && !perk
      ? [
          {
            key: "move",
            label: tr("Move budget"),
            icon: ArrowLeftRight,
            onSelect: () => setMoving(true),
          },
        ]
      : []),
    // A support ticket about this campaign: a payment, a creator, a submission.
    {
      key: "help",
      label: tr("Raise a dispute"),
      icon: LifeBuoy,
      onSelect: () => setReporting(true),
    },
    ...(campaign.status === "live"
      ? [
          {
            key: "close",
            label: tr("Close campaign"),
            icon: XCircle,
            destructive: true,
            onSelect: () => void closeCampaign(),
          },
        ]
      : []),
  ];

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <BackButton />
        <div className="flex items-center gap-2">
          {campaign.status === "draft" && perk ? (
            // Subscribes the company to Zeyoo Perks first when it has no plan.
            <Button
              size="sm"
              fullWidth={false}
              loading={publishPerk.isPending}
              onClick={() => publishPerk.mutate(campaign.id)}
            >
              {subscribed ? tr("Publish") : tr("Subscribe & Publish")}
            </Button>
          ) : campaign.status === "draft" ? (
            <Button
              size="sm"
              fullWidth={false}
              loading={setStatus.isPending}
              onClick={publish}
            >
              {tr("Publish")}
            </Button>
          ) : null}
          <ActionsMenu ariaLabel={tr("Campaign actions")} actions={actions} />
        </div>
      </div>

      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold text-text">
            {campaign.title}
          </h1>
          <p className="mt-0.5 text-text-muted">{campaign.brandName}</p>
        </div>
        {campaign.status === "live" ? (
          <Badge tone="success">{tr("Live")}</Badge>
        ) : campaign.status === "paused" ? (
          <Badge tone="warning">{tr("Paused")}</Badge>
        ) : null}
      </div>
      {triedWithoutVideo && missingVideo ? (
        <Card role="alert" className="mb-4 border-warning p-4">
          <p className="font-medium text-text">{tr("Add a video first")}</p>
          <p className="text-sm text-text-muted">
            {tr(
              "Clippers need at least one video to cut from before the campaign can go live.",
            )}
          </p>
        </Card>
      ) : null}
      {setStatus.error && errorCodeOf(setStatus.error) !== "CAMPAIGN_NOT_FUNDED" ? (
        <p className="mb-3 text-xs text-danger" role="alert">
          {setStatus.error instanceof Error
            ? setStatus.error.message
            : tr("Could not update the campaign.")}
        </p>
      ) : null}
      {funding ? (
        <FundingDialog
          campaign={campaign}
          onClose={() => setFunding(false)}
          onViewDraft={() => setFunding(false)}
          onPublished={() => setFunding(false)}
        />
      ) : null}
      {publishPerk.error ? (
        <p className="mb-3 text-xs text-danger">
          {publishPerk.error instanceof Error
            ? publishPerk.error.message
            : tr("Couldn't subscribe")}
        </p>
      ) : null}
      {campaign.status === "paused" ? (
        <Card className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
          <p className="min-w-0 flex-1 text-sm text-text-muted">
            {tr(
              "Paused because your Zeyoo Perks plan ended. Creators can't see it until you subscribe again.",
            )}
          </p>
          <Button
            href="/brand/subscription"
            size="sm"
            fullWidth={false}
            variant="secondary"
          >
            {tr("Renew plan")}
          </Button>
        </Card>
      ) : null}

      <RiskAlertsBanner campaignId={campaign.id} />

      <TabBar<CampaignTab>
        ariaLabel={tr("Campaign sections")}
        tabs={[
          { value: "overview", label: tr("Overview") },
          // Creators now join by submitting, so this only lingers while applications
          // sent before that change still await a decision.
          ...(pendingApplications > 0 || tab === "applications"
            ? [
                {
                  value: "applications" as const,
                  label: tr("Applications"),
                  badge: pendingApplications,
                },
              ]
            : []),
          {
            value: "submissions",
            label: tr("Submissions"),
            badge: pendingSubmissions,
          },
        ]}
        value={tab}
        onChange={setTab}
      />

      <div className="mt-5">
        {tab === "overview" ? (
          <>
            <CampaignCover
              platform={campaign.platform}
              imageUrl={campaign.coverImageUrl}
              className="mb-4 h-48 rounded-2xl"
            />
            <div className="mb-4 flex flex-wrap gap-2">
              <Badge tone="neutral">{platformsLabel(campaign.platforms)}</Badge>
              {campaign.perk ? (
                <PerkPill title={campaign.perk.title} />
              ) : (
                <Badge tone="success" className="font-numeric">
                  {formatCampaignReward(campaign)}
                </Badge>
              )}
            </div>

            {clipping ? <SourceLibrary campaign={campaign} /> : null}
            {perk ? (
              campaign.status === "draft" ? null : (
                <ParticipantsSection campaign={campaign} />
              )
            ) : (
              <>
                <Card className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium uppercase tracking-wide text-text-muted">
                      {tr("Budget spent")}
                    </p>
                    <p className="text-xs text-text-tertiary">
                      {campaign.submissionCount}{" "}
                      {campaign.submissionCount === 1
                        ? tr("submission")
                        : tr("submissions")}
                    </p>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-numeric text-2xl leading-none text-green-text">
                      {formatMoney(spent)}
                    </span>
                    <span className="font-numeric text-sm text-text-muted">
                      / {formatMoney(campaign.budget)}
                    </span>
                  </div>
                  <ProgressBar
                    value={spentRatio}
                    tone={spentRatio > 0.9 ? "warning" : "accent"}
                    label={tr("Budget spent")}
                  />
                </Card>
                <BudgetTransfersList campaignId={campaign.id} />
              </>
            )}

            {campaign.status === "closed" ? (
              <Card className="mt-4">
                <p className="text-sm text-text-muted">
                  {tr("This campaign is closed.")}
                </p>
              </Card>
            ) : null}

            <EarningsReviews
              cases={fraudCases.data ?? []}
              isBusy={closeCase.isPending}
              onClose={(caseId, action) => closeCase.mutate({ caseId, action })}
            />
            <BrandChallengeSection campaign={campaign} />
            <BrandOutreachSection campaignId={campaign.id} />
            {clipping ? (
              <div className="mt-6">
                <ClipTermsCard campaign={campaign} />
              </div>
            ) : null}
            <CampaignScheduleSection campaign={campaign} />
            <BrandPlacesSection campaign={campaign} placesApiKey={placesApiKey} />
            <CampaignBriefSection campaign={campaign} />
            <CampaignRequirementsSection campaign={campaign} />
            <CampaignAboutSection campaign={campaign} />
            <CampaignReferencesSection campaign={campaign} />
          </>
        ) : null}

        {tab === "applications" ? (
          <ApplicationsReview campaignId={campaign.id} />
        ) : null}

        {tab === "submissions" && clipping ? (
          <ClipReviewList campaign={campaign} />
        ) : tab === "submissions" ? (
          <AsyncContent
            isLoading={submissionsQuery.isLoading}
            isError={submissionsQuery.isError}
            data={submissionsQuery.data}
          >
            {(submissions) =>
              submissions.length === 0 ? (
                <EmptyState
                  title={tr("No submissions yet")}
                  description={tr("They'll appear here as creators post.")}
                />
              ) : (
                <div className="flex flex-col gap-3">
                  {submissions.map((submission) => (
                    <SubmissionRow
                      key={submission.id}
                      submission={submission}
                      campaignId={campaign.id}
                    />
                  ))}
                </div>
              )
            }
          </AsyncContent>
        ) : null}
      </div>

      <MoveBudgetModal
        campaign={campaign}
        open={moving}
        onClose={() => setMoving(false)}
      />

      <Modal
        open={reporting}
        onClose={() => setReporting(false)}
        title={tr("Raise a dispute")}
      >
        <p className="text-sm text-text-muted">
          {tr(
            "Tell support what went wrong. They will reply in the dispute thread.",
          )}
        </p>
        <Textarea
          placeholder={tr("What happened?")}
          value={problem}
          onChange={(event) => setProblem(event.target.value)}
        />
        {openDispute.error ? (
          <p className="text-xs text-danger">
            {openDispute.error instanceof Error
              ? openDispute.error.message
              : tr("Could not open the dispute.")}
          </p>
        ) : null}
        <Button
          disabled={problem.trim().length < 5}
          loading={openDispute.isPending}
          onClick={() =>
            openDispute.mutate(
              {
                subjectType: "campaign",
                subjectId: campaign.id,
                reason: problem.trim(),
              },
              {
                onSuccess: (created) => router.push(`/disputes/${created.id}`),
              },
            )
          }
        >
          {tr("Send to support")}
        </Button>
      </Modal>
    </>
  );
}

const LEVEL_TONE = {
  low: "neutral",
  medium: "warning",
  high: "danger",
} as const;

const CASE_STATUS: Record<
  FraudCase["status"],
  { label: string; hint: string }
> = {
  open: {
    label: "Earnings paused",
    hint: "Waiting on you or Zeyoo support to decide.",
  },
  confirmed: {
    label: "Problem confirmed",
    hint: "No further earnings on this campaign.",
  },
  cleared: { label: "Cleared", hint: "Earnings resumed." },
};

function EarningsReviews({
  cases,
  isBusy,
  onClose,
}: {
  cases: FraudCase[];
  isBusy: boolean;
  onClose: (caseId: string, action: "confirm" | "clear") => void;
}) {
  if (cases.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="mb-3 font-display text-lg font-semibold text-text">
        {tr("Earnings reviews ({length})", { length: cases.length })}
      </h2>
      <div className="flex flex-col gap-3">
        {cases.map((item) => (
          <Card key={item.id} className="flex flex-col gap-2 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-medium text-text">{item.creatorName}</p>
              <Badge tone={LEVEL_TONE[item.level]}>{tr(`${item.level} concern`)}</Badge>
            </div>
            <p className="text-sm text-text-muted">
              {tr(CASE_STATUS[item.status].label)}. {tr(CASE_STATUS[item.status].hint)}
            </p>
            {item.automatic ? (
              automaticReviewReason(item.signals) ? (
                <p className="text-xs text-text-muted">{automaticReviewReason(item.signals)}</p>
              ) : null
            ) : item.note ? (
              <p className="text-xs text-text-muted">
                {tr("Your note: {note}", { note: item.note })}
              </p>
            ) : null}
            {item.status === "open" ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  fullWidth={false}
                  disabled={isBusy}
                  onClick={() => onClose(item.id, "clear")}
                >
                  {tr("Clear and resume")}
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  fullWidth={false}
                  disabled={isBusy}
                  onClick={() => onClose(item.id, "confirm")}
                >
                  {tr("Confirm problem")}
                </Button>
              </div>
            ) : null}
          </Card>
        ))}
      </div>
    </section>
  );
}

/** One submission in the list: who, where they posted, views and earnings. Opens its page. */
function SubmissionRow({
  submission,
  campaignId,
}: {
  submission: Submission;
  campaignId: string;
}) {
  const status = SUBMISSION_STATUS[submission.status];
  const name = submission.creatorName ?? submission.creatorHandle;
  const platforms = submission.posts
    .map((post) => platformLabel(post.platform))
    .join(" · ");
  // Posts first; a video that came with them is mentioned after (older ones had only a video).
  const where =
    submission.kind === "upload"
      ? [platforms, tr("Uploaded video")].filter(Boolean).join(" · ")
      : platforms;
  const attention =
    submission.status === "approved" && submission.earningsPaused
      ? tr("Earnings paused")
      : submission.status === "approved" &&
          (submission.risk === "high" || submission.risk === "medium")
        ? submission.riskScore !== undefined
          ? tr("Unusual views · risk {score}/100", { score: submission.riskScore })
          : tr("Unusual engagement")
        : null;

  return (
    <Link
      href={`/brand/campaigns/${campaignId}/submissions/${submission.id}`}
      aria-label={tr("Open {name}'s submission", { name })}
      className="block rounded-2xl transition-opacity hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <Card className="flex items-center gap-3 p-4">
        <Avatar name={name} src={submission.creatorAvatarUrl} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-text">{name}</p>
          <p className="truncate text-xs text-text-muted">
            {submission.creatorHandle} · {where}
          </p>
          <p className="mt-1 text-xs text-text-tertiary">
            <span className="font-numeric text-sm text-text">
              {formatCount(submission.countedViews ?? submission.views)}
            </span>{" "}
            {tr("counted views ·")}{" "}
            <span className="font-numeric text-sm text-text">
              {formatMoney(submission.earning)}
            </span>
          </p>
          {attention ? (
            <p className="mt-1 text-xs text-warning">{attention}</p>
          ) : null}
        </div>
        <Badge tone={status.tone}>{tr(status.label)}</Badge>
        <ChevronRight
          aria-hidden
          className="size-4 shrink-0 text-text-tertiary rtl:rotate-180"
        />
      </Card>
    </Link>
  );
}
