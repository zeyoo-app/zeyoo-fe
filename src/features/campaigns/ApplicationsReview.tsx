"use client";

import { useState, type ReactNode } from "react";
import { BadgeCheck, ChevronRight } from "lucide-react";

import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
} from "@/design-system";
import type { CampaignApplication } from "@/shared/api";
import { platformLabel } from "@/shared/format/platform";

import {
  useCampaignApplications,
  useReviewApplication,
} from "../submissions/hooks";
import { useCreatorPublicProfile } from "./hooks";
import { CreatorAchievementsSection } from "../gamification/CreatorAchievementsSection";
import { tr } from "@/shared/i18n";
import { dateLocale } from '@/shared/i18n';

const STATUS: Record<
  CampaignApplication["status"],
  { label: string; tone: "neutral" | "success" | "danger" }
> = {
  pending: { label: "Pending", tone: "neutral" },
  approved: { label: "Approved", tone: "success" },
  declined: { label: "Declined", tone: "danger" },
  withdrawn: { label: "Withdrawn", tone: "neutral" },
};

/**
 * Brand review of applications (contract §1.2): only approved creators can submit content.
 * A decision is made from the applicant's details, so approving and declining live in the
 * review dialog, not on the list.
 */
export function ApplicationsReview({ campaignId }: { campaignId: string }) {
  const applications = useCampaignApplications(campaignId);
  const [openId, setOpenId] = useState<string | null>(null);
  const list = visibleApplications(applications.data);
  const open = list.find((application) => application.id === openId) ?? null;

  if (list.length === 0) {
    return (
      <EmptyState
        title={tr("No applications yet")}
        description={tr(
          "Creators who apply to join this campaign will appear here.",
        )}
      />
    );
  }

  return (
    <section>
      <div className="flex flex-col gap-3">
        {list.map((application) => (
          <Card key={application.id} className="flex flex-col gap-3 p-4">
            <button
              type="button"
              onClick={() => setOpenId(application.id)}
              className="flex items-center gap-3 text-start transition-opacity hover:opacity-80"
              aria-label={tr("View {creatorName}'s profile", {
                creatorName: application.creatorName,
              })}
            >
              <Avatar
                name={application.creatorName}
                src={application.creatorAvatarUrl}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-text">
                  {application.creatorName}
                </p>
                <p className="truncate text-xs text-text-muted">
                  {application.creatorHandle}
                  {application.fromInvitation ? tr(" · invited") : ""}
                </p>
              </div>
              <Badge tone={STATUS[application.status].tone}>
                {tr(STATUS[application.status].label)}
              </Badge>
              <ChevronRight className="size-4 shrink-0 text-text-tertiary rtl:rotate-180" />
            </button>
            {application.message ? (
              <p className="line-clamp-2 text-sm text-text-muted">
                “{application.message}”
              </p>
            ) : null}
            {application.status === "pending" ? (
              <Button
                size="sm"
                fullWidth={false}
                onClick={() => setOpenId(application.id)}
              >
                {tr("Review application")}
              </Button>
            ) : null}
          </Card>
        ))}
      </div>
      <ApplicantDialog
        campaignId={campaignId}
        application={open}
        onClose={() => setOpenId(null)}
      />
    </section>
  );
}

/** Withdrawn applications are the creator's own business and are not listed. */
export function visibleApplications(
  applications: CampaignApplication[] | undefined,
): CampaignApplication[] {
  return (applications ?? []).filter(
    (application) => application.status !== "withdrawn",
  );
}

/** The applicant's profile, accounts and Zeyoo track record, with the decision at the end. */
function ApplicantDialog({
  campaignId,
  application,
  onClose,
}: {
  campaignId: string;
  application: CampaignApplication | null;
  onClose: () => void;
}) {
  const profile = useCreatorPublicProfile(application?.creatorId ?? null);
  const review = useReviewApplication();

  const decide = (approve: boolean) => {
    if (!application) return;
    review.mutate(
      { campaignId, applicationId: application.id, approve },
      { onSuccess: onClose },
    );
  };

  return (
    <Modal
      open={application !== null}
      onClose={onClose}
      title={tr("Applicant")}
    >
      {application ? (
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <Avatar
              name={application.creatorName}
              src={application.creatorAvatarUrl}
            />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-display text-lg font-semibold text-text">
                <span className="truncate">{application.creatorName}</span>
                {profile.data?.verified ? (
                  <BadgeCheck
                    className="size-5 shrink-0 text-green-text"
                    aria-label={tr("Verified creator")}
                  />
                ) : null}
              </p>
              <p className="text-sm text-text-muted">
                {application.creatorHandle}
                {application.fromInvitation ? tr(" · invited by you") : ""}
              </p>
            </div>
          </div>

          {application.message ? (
            <Detail title={tr("Their message")}>
              <p className="text-sm text-text">“{application.message}”</p>
            </Detail>
          ) : null}

          {profile.isLoading ? (
            <p className="text-sm text-text-muted">{tr("Loading profile…")}</p>
          ) : null}
          {profile.isError ? (
            <p className="text-sm text-danger">
              {tr("Could not load this creator's profile.")}
            </p>
          ) : null}
          {profile.data ? (
            <>
              {profile.data.headline ||
              profile.data.bio ||
              profile.data.country ? (
                <Detail title={tr("About")}>
                  {profile.data.headline ? (
                    <p className="font-medium text-text">
                      {profile.data.headline}
                    </p>
                  ) : null}
                  {profile.data.bio ? (
                    <p className="text-sm text-text-muted">
                      {profile.data.bio}
                    </p>
                  ) : null}
                  {profile.data.country ? (
                    <p className="text-xs text-text-tertiary">
                      {tr("Based in {country}", {
                        country: countryName(profile.data.country),
                      })}
                    </p>
                  ) : null}
                </Detail>
              ) : null}

              <Detail title={tr("Social accounts")}>
                {profile.data.accounts.length === 0 ? (
                  <p className="text-sm text-text-muted">
                    {tr("No accounts connected yet.")}
                  </p>
                ) : (
                  profile.data.accounts.map((account) => (
                    <div
                      key={account.platform}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="truncate text-text">
                        {platformLabel(account.platform)} · {account.handle}
                      </span>
                      <Badge tone={account.verified ? "success" : "neutral"}>
                        {account.verified ? tr("Verified") : tr("Not verified")}
                      </Badge>
                    </div>
                  ))
                )}
              </Detail>

              <CreatorAchievementsSection creatorId={application.creatorId} />

              <Detail title={tr("On Zeyoo")}>
                <div className="flex gap-8">
                  <Stat
                    value={profile.data.trackRecord.campaignsJoined}
                    label={tr("campaigns joined")}
                  />
                  <Stat
                    value={profile.data.trackRecord.approvedSubmissions}
                    label={tr("posts approved")}
                  />
                </div>
                <p className="text-xs text-text-tertiary">
                  {tr("Member since")}{" "}
                  {new Date(
                    profile.data.trackRecord.memberSince,
                  ).toLocaleDateString(dateLocale(), {
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              </Detail>
            </>
          ) : null}

          {review.error ? (
            <p className="text-xs text-danger">
              {review.error instanceof Error
                ? review.error.message
                : tr("Could not update the application.")}
            </p>
          ) : null}
          {application.status === "pending" ? (
            <div className="flex gap-2">
              <Button
                loading={review.isPending && review.variables?.approve}
                disabled={review.isPending}
                onClick={() => decide(true)}
              >
                {tr("Approve")}
              </Button>
              <Button
                variant="secondary"
                loading={review.isPending && !review.variables?.approve}
                disabled={review.isPending}
                onClick={() => decide(false)}
              >
                {tr("Decline")}
              </Button>
            </div>
          ) : (
            <p className="text-sm text-text-muted">
              {tr("You")}{" "}
              {application.status === "approved" ? tr("approved") : tr("declined")}{" "}
              {tr("this application.")}
            </p>
          )}
        </div>
      ) : null}
    </Modal>
  );
}

function Detail({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs font-medium uppercase tracking-wide text-text-muted">
        {title}
      </p>
      {children}
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <p className="font-numeric text-2xl text-text">{value}</p>
      <p className="text-xs text-text-muted">{label}</p>
    </div>
  );
}

/** "SA" → "Saudi Arabia" in the browser's language; the code itself if unknown. */
function countryName(code: string): string {
  try {
    return (
      new Intl.DisplayNames(dateLocale(), { type: "region" }).of(code) ?? code
    );
  } catch {
    return code;
  }
}
