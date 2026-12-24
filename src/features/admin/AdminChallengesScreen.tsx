"use client";

import { useState } from "react";
import Link from "next/link";

import {
  AsyncContent,
  Badge,
  Button,
  Card,
  Modal,
  SegmentedToggle,
  Switch,
  useConfirm,
} from "@/design-system";
import type { AdminBadge, AdminChallenge, ProgramMember } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { ChallengeBoard } from "../gamification/ChallengeBoard";
import {
  BADGE_RULE_LABEL,
  CHALLENGE_STATUS_LABEL,
  challengePrize,
  challengeTiming,
  formatNumber,
  localized,
} from "../gamification/format";
import { GameBadgeIcon } from "../gamification/GameBadgeIcon";
import {
  useAdminBadges,
  useAdminChallenge,
  useAdminChallenges,
  useCancelChallenge,
  useProgramMembers,
  useSetBadgeActive,
} from "../gamification/hooks";
import { BadgeFormModal } from "./BadgeFormModal";
import { AdminPageHeader, DataTable, type Column } from "./DataTable";
import { formatDate } from "./format";
import { PlatformChallengeFormModal } from "./PlatformChallengeFormModal";

type Tab = "challenges" | "badges" | "programme";

/** Zeyoo's challenges and every brand's, the badge catalogue, and the creator programme. */
export function AdminChallengesScreen() {
  const [tab, setTab] = useState<Tab>("challenges");
  const [creating, setCreating] = useState(false);
  return (
    <>
      <AdminPageHeader
        title={tr("Challenges & levels")}
        subtitle={tr("Run Zeyoo challenges, watch the ones brands run, and manage badges.")}
        action={
          tab === "programme" ? null : (
            <Button size="sm" fullWidth={false} onClick={() => setCreating(true)}>
              {tab === "badges" ? tr("New badge") : tr("New challenge")}
            </Button>
          )
        }
      />
      <div className="mb-5 max-w-md">
        <SegmentedToggle<Tab>
          ariaLabel={tr("Challenges & levels")}
          options={[
            { value: "challenges", label: "Challenges" },
            { value: "badges", label: "Badges" },
            { value: "programme", label: "Programme" },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>
      {tab === "challenges" ? <ChallengesTable /> : tab === "badges" ? <BadgesTable /> : <ProgrammeTable />}
      {creating && tab === "badges" ? <BadgeFormModal onClose={() => setCreating(false)} /> : null}
      {creating && tab === "challenges" ? (
        <PlatformChallengeFormModal onClose={() => setCreating(false)} />
      ) : null}
    </>
  );
}

function ChallengesTable() {
  const query = useAdminChallenges();
  const cancel = useCancelChallenge();
  const confirm = useConfirm();
  const [openId, setOpenId] = useState<string | null>(null);

  const onCancel = async (challenge: AdminChallenge) => {
    const confirmed = await confirm({
      title: tr("Cancel this challenge?"),
      message:
        challenge.prizePoolMinor > 0
          ? tr("No prizes are paid, and the prize money goes back to whoever funded it. This cannot be undone.")
          : tr("No prizes are given. This cannot be undone."),
      confirmLabel: tr("Cancel challenge"),
      tone: "danger",
    });
    if (confirmed) cancel.mutate(challenge.id);
  };

  const columns: Column<AdminChallenge>[] = [
    {
      header: "Challenge",
      cell: (challenge) => (
        <button type="button" className="text-start" onClick={() => setOpenId(challenge.id)}>
          <span className="font-medium text-text hover:underline">
            {localized(challenge.titleEn, challenge.titleAr)}
          </span>
          <span className="block text-xs text-text-muted">{challenge.campaignTitle ?? tr("Run by Zeyoo")}</span>
        </button>
      ),
    },
    {
      header: "Status",
      cell: (challenge) => (
        <>
          <Badge tone={challenge.status === "LIVE" ? "success" : "neutral"}>
            {tr(CHALLENGE_STATUS_LABEL[challenge.status])}
          </Badge>
          <p className="mt-1 text-xs text-text-muted">{challengeTiming(challenge)}</p>
          {challenge.waitingOnFraudCases > 0 ? (
            <Link href="/admin/fraud" className="mt-1 block text-xs text-warning hover:underline">
              {tr("Prizes wait for {count} earnings reviews", { count: challenge.waitingOnFraudCases })}
            </Link>
          ) : null}
        </>
      ),
    },
    { header: "Prize", cell: (challenge) => challengePrize(challenge) || "—" },
    { header: "Creators", cell: (challenge) => formatNumber(challenge.entryCount) },
    {
      header: "",
      cell: (challenge) =>
        challenge.status === "LIVE" || challenge.status === "REVIEW" ? (
          <Button
            size="sm"
            variant="secondary"
            fullWidth={false}
            loading={cancel.isPending && cancel.variables === challenge.id}
            onClick={() => void onCancel(challenge)}
          >
            {tr("Cancel")}
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      {cancel.error instanceof Error ? <p className="mb-3 text-sm text-danger">{cancel.error.message}</p> : null}
      <AsyncContent isLoading={query.isLoading} isError={query.isError} data={query.data}>
        {(challenges) => (
          <DataTable
            columns={columns}
            rows={challenges}
            rowKey={(challenge) => challenge.id}
            emptyTitle={tr("No challenges yet")}
            emptyDescription={tr("Start one with New challenge. Challenges brands add appear here too.")}
          />
        )}
      </AsyncContent>
      {openId ? <BoardModal challengeId={openId} onClose={() => setOpenId(null)} /> : null}
    </>
  );
}

function BoardModal({ challengeId, onClose }: { challengeId: string; onClose: () => void }) {
  const query = useAdminChallenge(challengeId);
  return (
    <Modal open onClose={onClose} title={tr("Leaderboard")} wide>
      <AsyncContent isLoading={query.isLoading} isError={query.isError} data={query.data}>
        {(challenge) => <ChallengeBoard challenge={challenge} />}
      </AsyncContent>
    </Modal>
  );
}

function BadgesTable() {
  const query = useAdminBadges();
  const setActive = useSetBadgeActive();
  return (
    <AsyncContent isLoading={query.isLoading} isError={query.isError} data={query.data}>
      {(badges) => (
        <Card className="divide-y divide-border p-0">
          {badges.map((badge: AdminBadge) => (
            <div key={badge.id} className="flex items-center gap-3 px-4 py-3">
              <GameBadgeIcon icon={badge.icon} earned={badge.active} />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-text">{localized(badge.nameEn, badge.nameAr)}</p>
                <p className="text-xs text-text-muted">{localized(badge.descriptionEn, badge.descriptionAr)}</p>
                <p className="mt-0.5 text-xs text-text-tertiary">
                  {badge.rule === "MANUAL" || badge.rule === "IDENTITY_VERIFIED"
                    ? tr(BADGE_RULE_LABEL[badge.rule])
                    : `${tr(BADGE_RULE_LABEL[badge.rule])}: ${formatNumber(badge.threshold)}`}
                  {" · "}
                  {tr("{count} creators have it", { count: formatNumber(badge.awardedCount) })}
                </p>
              </div>
              <Switch
                checked={badge.active}
                label={tr("Can be earned")}
                onChange={(active) => setActive.mutate({ badgeId: badge.id, active })}
              />
            </div>
          ))}
        </Card>
      )}
    </AsyncContent>
  );
}

const PROGRAMME_COLUMNS: Column<ProgramMember>[] = [
  {
    header: "Creator",
    cell: (member) => (
      <Link href={`/admin/users/${member.userId}`} className="font-medium text-text hover:underline">
        {member.displayName}
      </Link>
    ),
  },
  { header: "XP", cell: (member) => formatNumber(member.xp) },
  { header: "Invited", cell: (member) => formatDate(member.invitedAt) },
  { header: "Joined", cell: (member) => (member.joinedAt ? formatDate(member.joinedAt) : tr("Not yet")) },
];

function ProgrammeTable() {
  const query = useProgramMembers();
  return (
    <AsyncContent isLoading={query.isLoading} isError={query.isError} data={query.data}>
      {(members) => (
        <DataTable
          columns={PROGRAMME_COLUMNS}
          rows={members}
          rowKey={(member) => member.userId}
          emptyTitle={tr("No one has reached Icon yet")}
          emptyDescription={tr("Creators are invited to the programme when they reach 40,000 XP.")}
        />
      )}
    </AsyncContent>
  );
}
