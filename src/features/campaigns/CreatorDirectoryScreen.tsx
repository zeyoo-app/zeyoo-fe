"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  ChevronDown,
  MailPlus,
  Search,
  SlidersHorizontal,
} from "lucide-react";

import {
  AsyncContent,
  Avatar,
  Button,
  Card,
  ChoiceChips,
  Field,
  Modal,
  PageHeader,
  SectionHeader,
  Switch,
  type Choice,
} from "@/design-system";
import type {
  CampaignInvitation,
  CreatorDirectoryEntry,
  SocialPlatform,
} from "@/shared/api";

import { SocialPlatformIcon } from "../profile/SocialPlatformIcon";
import {
  useBrandCampaigns,
  useCampaignInvitations,
  useCreatorDirectory,
  useInviteCreator,
  useRevokeInvitation,
} from "./hooks";
import { tr } from "@/shared/i18n";
import { LevelBadge } from "../gamification/LevelBadge";
import { BrandNoteField } from "../outreach/BrandNoteField";

type PlatformFilter = "any" | SocialPlatform;

const PLATFORM_FILTERS: Choice<PlatformFilter>[] = [
  { value: "any", label: "All platforms" },
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "youtube", label: "YouTube" },
  { value: "snapchat", label: "Snapchat" },
  { value: "facebook", label: "Facebook" },
  { value: "x", label: "X (Twitter)" },
];

const STATUS_LABEL: Record<CampaignInvitation["status"], string> = {
  pending: "Invited",
  accepted: "Joined",
  declined: "Declined",
  revoked: "Withdrawn",
};

type Panel = "email" | "filters" | "campaign" | "pending";

/**
 * Brand-side creator discovery, built around one job: find a creator and invite them.
 * The page is the target campaign, a search with a filter button, and the list; email
 * invites, filters, the campaign switch and pending invitations open in dialogs.
 */
export function CreatorDirectoryScreen() {
  const requestedCampaignId = useSearchParams().get("campaign") ?? undefined;
  const [query, setQuery] = useState("");
  const [pickedCampaignId, setPickedCampaignId] = useState<string | null>(null);
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>("any");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(null);

  const directory = useCreatorDirectory({
    platform: platformFilter === "any" ? undefined : platformFilter,
    verifiedOnly,
  });
  const campaigns = useBrandCampaigns();
  const liveCampaigns = useMemo(
    () =>
      (campaigns.data ?? []).filter((campaign) => campaign.status === "live"),
    [campaigns.data],
  );
  const campaignId =
    pickedCampaignId ?? requestedCampaignId ?? liveCampaigns[0]?.id;
  const campaign = liveCampaigns.find((item) => item.id === campaignId);
  const invitations = useCampaignInvitations(campaignId);
  const invite = useInviteCreator(campaignId);
  const [inviting, setInviting] = useState<{ id: string; name: string } | null>(null);
  const revoke = useRevokeInvitation(campaignId);

  const invitationByCreator = useMemo(
    () =>
      new Map((invitations.data ?? []).map((item) => [item.creatorId, item])),
    [invitations.data],
  );
  const pending = (invitations.data ?? []).filter(
    (item) => item.status === "pending",
  );
  const activeFilters =
    (platformFilter === "any" ? 0 : 1) + (verifiedOnly ? 1 : 0);

  return (
    <>
      <PageHeader
        title={tr("Find creators")}
        action={
          campaignId ? (
            <button
              type="button"
              onClick={() => setPanel("email")}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-primary bg-primary/10 px-3 text-sm font-medium text-green-text hover:bg-primary/20"
            >
              <MailPlus className="size-4" aria-hidden /> {tr("Email invite")}
            </button>
          ) : null
        }
      />

      <AsyncContent
        isLoading={campaigns.isLoading}
        isError={campaigns.isError}
        data={campaigns.data}
      >
        {() =>
          liveCampaigns.length === 0 ? (
            <Card className="p-5 text-sm text-text-muted">
              {tr("Publish a campaign first, then invite creators to it.")}
            </Card>
          ) : (
            <div className="flex min-w-0 items-center justify-between gap-3">
              <button
                type="button"
                disabled={liveCampaigns.length < 2}
                onClick={() => setPanel("campaign")}
                className="flex min-w-0 items-center gap-1.5 text-start disabled:cursor-default"
                aria-label={tr("Change the campaign you are inviting to")}
              >
                <span className="shrink-0 text-xs text-text-muted">
                  {tr("Inviting to")}
                </span>
                <span className="truncate text-sm font-medium text-text">
                  {campaign?.title ?? tr("Choose a campaign")}
                </span>
                {liveCampaigns.length > 1 ? (
                  <ChevronDown
                    className="size-4 shrink-0 text-text-muted"
                    aria-hidden
                  />
                ) : null}
              </button>
              {pending.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setPanel("pending")}
                  className="shrink-0 text-xs font-medium text-green-text hover:underline"
                >
                  {pending.length} {tr("waiting")}
                </button>
              ) : null}
            </div>
          )
        }
      </AsyncContent>

      {campaignId ? (
        <div className="mt-4 flex min-w-0 flex-col gap-4">
          <div className="flex items-center gap-2">
            <label className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-xl border border-border bg-surface-raised px-3.5">
              <Search className="size-4 shrink-0 text-text-muted" aria-hidden />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={tr("Search creators")}
                aria-label={tr("Search creators")}
                className="min-w-0 flex-1 bg-transparent text-[15px] text-text placeholder:text-text-tertiary focus:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => setPanel("filters")}
              aria-label={tr("Filters")}
              className="relative inline-flex size-12 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-raised text-text hover:bg-surface-hover"
            >
              <SlidersHorizontal className="size-5" aria-hidden />
              {activeFilters > 0 ? (
                <span className="absolute -end-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-on-primary">
                  {activeFilters}
                </span>
              ) : null}
            </button>
          </div>

          {invite.error && panel !== "email" ? (
            <p className="text-xs text-danger">
              {invite.error instanceof Error
                ? invite.error.message
                : tr("Could not send the invite.")}
            </p>
          ) : null}

          <AsyncContent
            isLoading={directory.isLoading}
            isError={directory.isError}
            data={directory.data}
          >
            {(creators) => {
              const term = query.trim().toLowerCase();
              const results = creators.filter(
                (creator) =>
                  !term ||
                  `${creator.displayName} ${creator.handle}`
                    .toLowerCase()
                    .includes(term),
              );
              const featured = results.filter((creator) => creator.featured);
              const others = results.filter((creator) => !creator.featured);
              const listProps = {
                invitations: invitationByCreator,
                busyCreatorId: invite.isPending
                  ? invite.variables?.creatorId
                  : undefined,
                onInvite: (creator: CreatorDirectoryEntry) =>
                  setInviting({ id: creator.id, name: creator.displayName }),
              };
              return results.length === 0 ? (
                <p className="text-sm text-text-muted">
                  {tr("No creators found.")}{" "}
                  {activeFilters > 0
                    ? tr("Try clearing the filters.")
                    : tr("Try a different name or handle.")}
                </p>
              ) : (
                <div className="flex min-w-0 flex-col gap-6">
                  {featured.length > 0 ? (
                    <section>
                      <SectionHeader title={tr("Featured creators")} />
                      <CreatorList creators={featured} {...listProps} />
                    </section>
                  ) : null}
                  {others.length > 0 ? (
                    <section>
                      {featured.length > 0 ? (
                        <SectionHeader title={tr("All creators")} />
                      ) : null}
                      <CreatorList creators={others} {...listProps} />
                    </section>
                  ) : null}
                </div>
              );
            }}
          </AsyncContent>
        </div>
      ) : null}

      <CreatorInviteDialog
        creatorName={inviting?.name ?? ""}
        open={inviting !== null}
        isPending={invite.isPending}
        error={invite.error instanceof Error ? invite.error.message : null}
        onClose={() => setInviting(null)}
        onSend={(note) =>
          inviting &&
          invite.mutate(
            { creatorId: inviting.id, note: note || undefined },
            { onSuccess: () => setInviting(null) },
          )
        }
      />

      <EmailInviteDialog
        open={panel === "email"}
        campaignTitle={campaign?.title}
        isPending={invite.isPending && invite.variables?.email !== undefined}
        error={invite.error instanceof Error ? invite.error.message : null}
        onClose={() => setPanel(null)}
        onSend={(email, note) =>
          invite.mutate(
            { email, note: note || undefined },
            { onSuccess: () => setPanel(null) },
          )
        }
      />

      <Modal
        open={panel === "filters"}
        onClose={() => setPanel(null)}
        title={tr("Filters")}
      >
        <p className="text-sm font-medium text-text">{tr("Platform")}</p>
        <ChoiceChips<PlatformFilter>
          accessibilityLabel={tr("Filter by platform")}
          choices={PLATFORM_FILTERS}
          value={platformFilter}
          onChange={setPlatformFilter}
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-text">
            {tr("Verified creators only")}
          </span>
          <Switch
            checked={verifiedOnly}
            onChange={setVerifiedOnly}
            label={tr("Verified creators only")}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="secondary"
            disabled={activeFilters === 0}
            onClick={() => {
              setPlatformFilter("any");
              setVerifiedOnly(false);
            }}
          >
            {tr("Clear")}
          </Button>
          <Button onClick={() => setPanel(null)}>{tr("Show results")}</Button>
        </div>
      </Modal>

      <Modal
        open={panel === "campaign"}
        onClose={() => setPanel(null)}
        title={tr("Invite to")}
      >
        <ChoiceChips
          accessibilityLabel={tr("Campaign to invite to")}
          choices={liveCampaigns.map((item) => ({
            value: item.id,
            label: item.title,
          }))}
          value={campaignId ?? null}
          onChange={(value) => {
            setPickedCampaignId(value);
            setPanel(null);
          }}
        />
      </Modal>

      <Modal
        open={panel === "pending"}
        onClose={() => setPanel(null)}
        title={tr("Waiting to respond")}
      >
        {pending.length === 0 ? (
          <p className="text-sm text-text-muted">
            {tr("No invitations are waiting.")}
          </p>
        ) : null}
        {pending.map((item) => (
          <div key={item.id} className="flex min-w-0 items-center gap-3">
            <Avatar name={item.name} src={item.avatarUrl} size={36} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-text">
                {item.name}
              </p>
              <p className="truncate text-xs text-text-muted">{item.handle}</p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              fullWidth={false}
              loading={revoke.isPending && revoke.variables === item.id}
              onClick={() => revoke.mutate(item.id)}
            >
              {tr("Withdraw")}
            </Button>
          </div>
        ))}
      </Modal>
    </>
  );
}

function CreatorList({
  creators,
  invitations,
  busyCreatorId,
  onInvite,
}: {
  creators: CreatorDirectoryEntry[];
  invitations: Map<string, CampaignInvitation>;
  busyCreatorId?: string;
  onInvite: (creator: CreatorDirectoryEntry) => void;
}) {
  return (
    <Card className="flex min-w-0 flex-col divide-y divide-border px-4 py-0">
      {creators.map((creator) => (
        <CreatorRow
          key={creator.id}
          creator={creator}
          invitation={invitations.get(creator.id)}
          isBusy={busyCreatorId === creator.id}
          onInvite={() => onInvite(creator)}
        />
      ))}
    </Card>
  );
}

/** One compact line per creator: who they are, where they post, and the invite action. */
function CreatorRow({
  creator,
  invitation,
  isBusy,
  onInvite,
}: {
  creator: CreatorDirectoryEntry;
  invitation?: CampaignInvitation;
  isBusy: boolean;
  onInvite: () => void;
}) {
  // A withdrawn or declined invitation cannot be re-sent (one invitation per creator).
  const settled = invitation !== undefined;
  return (
    <div className="flex min-w-0 items-center gap-3 py-3">
      <Avatar name={creator.displayName} src={creator.avatarUrl} />
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 items-center gap-1">
          <span className="truncate text-[15px] font-medium text-text">
            {creator.displayName}
          </span>
          {creator.verified ? (
            <BadgeCheck
              className="size-4 shrink-0 text-green-text"
              aria-label={tr("Verified")}
            />
          ) : null}
          <LevelBadge level={creator.level} className="shrink-0 px-2 py-0.5 text-[11px]" />
        </p>
        <p className="truncate text-xs text-text-muted">{creator.handle}</p>
        {creator.platforms.length > 0 ? (
          <div className="mt-1 flex gap-1">
            {[...new Set(creator.platforms)].map((platform) => (
              <SocialPlatformIcon
                key={platform}
                platform={platform}
                size={18}
              />
            ))}
          </div>
        ) : null}
      </div>
      <Button
        size="sm"
        variant={settled ? "secondary" : "primary"}
        fullWidth={false}
        className="shrink-0"
        disabled={settled}
        loading={isBusy}
        onClick={onInvite}
      >
        {invitation ? tr(STATUS_LABEL[invitation.status]) : tr("Invite")}
      </Button>
    </div>
  );
}

function EmailInviteDialog({
  open,
  campaignTitle,
  isPending,
  error,
  onClose,
  onSend,
}: {
  open: boolean;
  campaignTitle?: string;
  isPending: boolean;
  error: string | null;
  onClose: () => void;
  onSend: (email: string, note: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const valid = /^\S+@\S+\.\S+$/.test(email.trim());
  return (
    <Modal open={open} onClose={onClose} title={tr("Invite by email")}>
      <p className="text-sm text-text-muted">
        {campaignTitle
          ? tr(
              'Invite a creator to "{replace}" by email. Creators on Zeyoo get the invitation in the app; anyone else gets one email invite, with no follow-ups.',
              { replace: campaignTitle.replace(/[.\s]+$/, "") },
            )
          : tr("Invite a creator by email. Creators on Zeyoo get the invitation in the app; anyone else gets one email invite, with no follow-ups.")}
      </p>
      <Field
        type="email"
        placeholder="creator@email.com"
        aria-label={tr("Creator email")}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <BrandNoteField value={note} onChange={setNote} />
      {error ? <p className="text-xs text-danger">{error}</p> : null}
      <Button
        disabled={!valid || isPending}
        loading={isPending}
        onClick={() => {
          onSend(email.trim(), note.trim());
          setEmail("");
          setNote("");
        }}
      >
        {tr("Send invite")}
      </Button>
    </Modal>
  );
}

/** Invites a creator from the directory with the approved template and an optional note. */
function CreatorInviteDialog({
  open,
  creatorName,
  isPending,
  error,
  onClose,
  onSend,
}: {
  open: boolean;
  creatorName: string;
  isPending: boolean;
  error: string | null;
  onClose: () => void;
  onSend: (note: string) => void;
}) {
  const [note, setNote] = useState("");
  return (
    <Modal open={open} onClose={onClose} title={tr("Invite {name}", { name: creatorName })}>
      <p className="text-sm text-text-muted">
        {tr(
          "They get the campaign's invitation template with the standard reward. They can accept, decline or make one counter-offer, and the offer stays open for 5 days.",
        )}
      </p>
      <BrandNoteField value={note} onChange={setNote} />
      {error ? <p className="text-xs text-danger">{error}</p> : null}
      <Button
        loading={isPending}
        disabled={isPending}
        onClick={() => {
          onSend(note.trim());
          setNote("");
        }}
      >
        {tr("Send invitation")}
      </Button>
    </Modal>
  );
}
