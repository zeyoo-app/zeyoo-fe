"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";

import { AsyncContent, Button, Card } from "@/design-system";
import type { Campaign } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { ClipTermsCard } from "./ClipTermsCard";
import { useAgreeClipLicence, useClipperView } from "./hooks";

const RULES = [
  "You may cut and post the brand's videos while this campaign runs.",
  "Don't post the full source video, or share it with anyone.",
  "Don't use the videos once the campaign ends.",
  "Clips that copy another clip in the campaign don't earn.",
  "Every caption must have the campaign's required tags.",
];

/**
 * Where a clipper stands on a Clipping campaign: what a clip must do to earn, the rules to
 * agree to once, then the way into the clip studio.
 */
export function ClipperSection({ campaign }: { campaign: Campaign }) {
  const view = useClipperView(campaign.id);
  return (
    <section className="mt-8 flex flex-col gap-4">
      <h2 className="font-display text-xl font-semibold text-text">
        {tr("Clip for this campaign")}
      </h2>
      <AsyncContent isLoading={view.isLoading} isError={view.isError} data={view.data}>
        {({ licence, terms, clips }) => (
          <>
            <ClipTermsCard campaign={campaign} requiredTags={terms.requiredTags} />
            {campaign.status !== "live" ? (
              <p className="text-sm text-text-muted">
                {tr("This campaign has ended, so its videos can no longer be used.")}
              </p>
            ) : licence.agreed ? null : (
              <AgreeToRules campaign={campaign} />
            )}
            {licence.agreed || clips.length > 0 ? (
              <Button href={`/creator/campaigns/${campaign.id}/clips`}>
                {clips.length > 0
                  ? tr("Open your clips ({count} sent)", { count: clips.length })
                  : tr("Make clips")}
              </Button>
            ) : null}
          </>
        )}
      </AsyncContent>
    </section>
  );
}

function AgreeToRules({ campaign }: { campaign: Campaign }) {
  const router = useRouter();
  const agree = useAgreeClipLicence(campaign.id);
  const [accepted, setAccepted] = useState(false);

  return (
    <Card className="flex flex-col gap-3">
      <h3 className="font-display text-lg font-semibold text-text">{tr("Before you start")}</h3>
      <ul className="flex flex-col gap-2">
        {RULES.map((rule) => (
          <li key={rule} className="flex items-start gap-2.5 text-sm text-text">
            <Check className="mt-0.5 size-4 shrink-0 text-green-text" aria-hidden />
            {tr(rule)}
          </li>
        ))}
      </ul>
      <label className="flex items-start gap-3 pt-1 text-sm text-text">
        <input
          type="checkbox"
          className="mt-0.5 size-4 accent-[var(--primary)]"
          checked={accepted}
          onChange={(event) => setAccepted(event.target.checked)}
        />
        <span>
          {tr("I agree to these rules and Zeyoo's")}{" "}
          <Link href="/campaign-rules" target="_blank" className="text-green-text underline">
            {tr("Campaign Rules")}
          </Link>
        </span>
      </label>
      {agree.error ? <p className="text-xs text-danger">{agree.error.message}</p> : null}
      <Button
        disabled={!accepted}
        loading={agree.isPending}
        onClick={() =>
          agree.mutate(undefined, {
            onSuccess: () => router.push(`/creator/campaigns/${campaign.id}/clips`),
          })
        }
      >
        {tr("Agree and start")}
      </Button>
    </Card>
  );
}
