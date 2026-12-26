"use client";

import { Badge, Card } from "@/design-system";
import type { Campaign } from "@/shared/api";
import { formatPickedDay } from "@/shared/format/pickedDay";
import { tr } from "@/shared/i18n";
import { formatMoney } from "@/shared/money/money";

import { formatDay, SummaryRow } from "../perks/ui";

/** A Clipping campaign's terms at a glance, for the brand and for clippers. */
export function ClipTermsCard({
  campaign,
  requiredTags,
}: {
  campaign: Campaign;
  /** Everything a clip's caption must contain; shown when given. */
  requiredTags?: string[];
}) {
  const terms = campaign.clipTerms;
  if (!terms) return null;
  const opens = terms.postingOpensAt
    ? formatPickedDay(terms.postingOpensAt)
    : campaign.startDate && formatDay(campaign.startDate);
  const closes = terms.postingClosesAt ?? campaign.endDate;
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="font-display text-lg font-semibold text-text">{tr("How clips earn")}</h2>
      <SummaryRow
        label={tr("Minimum views per clip")}
        value={terms.minViewsPerClip.toLocaleString("en")}
      />
      <SummaryRow
        label={tr("Most one clip can earn")}
        value={terms.maxPerClip ? formatMoney(terms.maxPerClip) : tr("No limit")}
      />
      <SummaryRow
        label={tr("Most one clipper can earn")}
        value={formatMoney(campaign.perCreatorCap)}
      />
      {opens && closes ? (
        <SummaryRow
          label={tr("Post between")}
          value={tr("{from} and {to}", { from: opens, to: formatPickedDay(closes) })}
        />
      ) : null}
      {requiredTags ? (
        <RequiredTags label={tr("Every caption must have:")} tags={requiredTags} />
      ) : (
        <>
          {terms.requiredCaption ? (
            <SummaryRow label={tr("Words every caption must have")} value={terms.requiredCaption} />
          ) : null}
          <SummaryRow
            label={tr("Approve clips automatically")}
            value={terms.autoApprove ? tr("On") : tr("Off")}
          />
        </>
      )}
    </Card>
  );
}

export function RequiredTags({ label, tags }: { label: string; tags: string[] }) {
  if (tags.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-text-muted">{label}</p>
      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <Badge key={tag}>
            <bdi>{tag}</bdi>
          </Badge>
        ))}
      </div>
    </div>
  );
}
