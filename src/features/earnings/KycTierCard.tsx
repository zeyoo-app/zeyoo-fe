"use client";

import Link from "next/link";

import { AsyncContent, Badge, Card, ProgressBar, type BadgeTone } from "@/design-system";
import type { KycRequirementKey, KycStatus, KycTier } from "@/shared/api";
import { tr } from "@/shared/i18n";
import { formatMoney } from "@/shared/money/money";

import { useKycStatus } from "./hooks";

export const TIER_LABEL: Record<KycTier, string> = {
  0: "Basic",
  1: "Verified",
  2: "Trusted",
};

export const TIER_TONE: Record<KycTier, BadgeTone> = {
  0: "neutral",
  1: "accent",
  2: "success",
};

/** One line per requirement, in the creator's words. */
export function requirementLabel(key: KycRequirementKey, status: KycStatus): string {
  switch (key) {
    case "EMAIL_VERIFIED":
      return tr("Verify your email");
    case "PHONE_VERIFIED":
      return tr("Verify your phone number");
    case "PAYOUT_ACCOUNT_READY":
      return tr("Finish payout setup");
    case "IDENTITY_APPROVED":
      return tr("Get your Zeyoo identity check approved");
    case "ID_DOCUMENT_CHECKED":
      return tr("National ID (Nafath) or passport checked by our team");
    case "ACCOUNT_AGE":
      return tr("{required} days on Zeyoo ({current} so far)", {
        required: status.requiredAccountDays,
        current: status.accountAgeDays,
      });
    case "APPROVED_SUBMISSIONS":
      return tr("{required} approved submissions ({current} so far)", {
        required: status.requiredApprovedSubmissions,
        current: status.approvedSubmissions,
      });
    case "NO_OPEN_FRAUD_CASE":
      return tr("No open fraud review");
  }
}

/** Where the creator can act on a requirement, when there is a page for it. */
const REQUIREMENT_LINK: Partial<Record<KycRequirementKey, string>> = {
  PAYOUT_ACCOUNT_READY: "/creator/payout-method",
  IDENTITY_APPROVED: "/creator/profile",
};

function tierSummary(status: KycStatus): string {
  if (status.tier === 0) return tr("You can earn, but withdrawals unlock at Verified.");
  if (status.tier === 1)
    return tr("Standard withdrawals up to {limit} a month.", {
      limit: formatMoney(status.monthlyLimit),
    });
  return tr("Up to {limit} a month, plus instant withdrawals.", {
    limit: formatMoney(status.monthlyLimit),
  });
}

/** The creator's withdrawal tier, what unlocks the next one and what is left to withdraw. */
export function KycTierCard() {
  const query = useKycStatus();
  return (
    <AsyncContent isLoading={query.isLoading} isError={query.isError} data={query.data}>
      {(status) => <KycTierBody status={status} />}
    </AsyncContent>
  );
}

function KycTierBody({ status }: { status: KycStatus }) {
  const monthlyShare =
    status.monthlyLimit.minorUnits > 0
      ? status.monthlyUsed.minorUnits / status.monthlyLimit.minorUnits
      : 0;
  const instantShare =
    status.instantDailyLimit.minorUnits > 0
      ? status.instantUsedToday.minorUnits / status.instantDailyLimit.minorUnits
      : 0;

  return (
    <Card className="mt-6 flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-wide text-text-tertiary">
            {tr("Withdrawal tier")}
          </p>
          <p className="mt-0.5 font-display text-lg font-semibold text-text">
            {tr("Tier {tier}: {name}", { tier: status.tier, name: tr(TIER_LABEL[status.tier]) })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {status.overridden ? <Badge tone="warning">{tr("Custom limits")}</Badge> : null}
          <Badge tone={TIER_TONE[status.tier]}>{tr(TIER_LABEL[status.tier])}</Badge>
        </div>
      </div>
      <p className="text-sm text-text-muted">{tierSummary(status)}</p>

      {status.canWithdraw ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <p className="text-sm text-text">
              {tr("{remaining} left this month", {
                remaining: formatMoney(status.monthlyRemaining),
              })}
            </p>
            <ProgressBar
              value={monthlyShare}
              tone={monthlyShare >= 0.9 ? "warning" : "accent"}
              label={tr("Monthly withdrawal limit used")}
            />
            <p className="text-xs text-text-muted">
              {tr("{used} of {limit} used", {
                used: formatMoney(status.monthlyUsed),
                limit: formatMoney(status.monthlyLimit),
              })}
            </p>
          </div>
          {status.instantAllowed ? (
            <div className="flex flex-col gap-1.5">
              <p className="text-sm text-text">
                {tr("{remaining} instant left today", {
                  remaining: formatMoney(status.instantRemainingToday),
                })}
              </p>
              <ProgressBar
                value={instantShare}
                tone={instantShare >= 0.9 ? "warning" : "accent"}
                label={tr("Daily instant limit used")}
              />
              <p className="text-xs text-text-muted">
                {tr("Instant fee: {percent}%, at least {minimum}", {
                  percent: (status.instantFee.bps / 100).toFixed(1),
                  minimum: formatMoney(status.instantFee.minimum),
                })}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      {status.nextTier !== null && status.missingForNextTier.length > 0 ? (
        <div>
          <p className="mb-2 text-sm font-medium text-text">
            {tr("To reach {name}:", { name: tr(TIER_LABEL[status.nextTier]) })}
          </p>
          <ul className="flex flex-col gap-1.5">
            {status.requirements
              .filter((requirement) => requirement.tier <= status.nextTier!)
              .map((requirement) => {
                const link = !requirement.met ? REQUIREMENT_LINK[requirement.key] : undefined;
                return (
                  <li key={requirement.key} className="flex items-start gap-2 text-sm">
                    <span
                      aria-hidden
                      className={requirement.met ? "text-green-text" : "text-text-tertiary"}
                    >
                      {requirement.met ? "✓" : "○"}
                    </span>
                    <span className={requirement.met ? "text-text-muted" : "text-text"}>
                      {link ? (
                        <Link href={link} className="underline underline-offset-2">
                          {requirementLabel(requirement.key, status)}
                        </Link>
                      ) : (
                        requirementLabel(requirement.key, status)
                      )}
                      <span className="sr-only">
                        {requirement.met ? tr("Done") : tr("Not done yet")}
                      </span>
                    </span>
                  </li>
                );
              })}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}
