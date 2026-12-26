"use client";

import { CreditCard } from "lucide-react";
import Link from "next/link";

import { AsyncContent, Badge, Button, Card, useConfirm } from "@/design-system";
import type { BrandBilling } from "@/shared/api";
import { tr } from "@/shared/i18n";
import { DetailShell } from "@/shared/shell";

import {
  useBrandBilling,
  useCancelBillingPlan,
  useResumeBillingPlan,
  useSubscribeToPerks,
} from "../earnings/hooks";
import {
  PerksPlanCard,
  PerksPlanFeatures,
  ResultPanel,
  formatDay,
  formatWholeMoney,
} from "../perks/ui";

/**
 * Zeyoo Perks: the one paid plan, which covers Perk campaigns. Subscribing opens Stripe
 * Checkout, which returns here with ?checkout=success; the plan is read again until
 * Stripe has confirmed it, then the "You're on Zeyoo Perks!" confirmation shows.
 */
export function SubscriptionScreen({ returnedFromCheckout = false }: { returnedFromCheckout?: boolean }) {
  const billing = useBrandBilling({ pollUntilPerks: returnedFromCheckout });
  const subscribe = useSubscribeToPerks();
  const plan = billing.data?.perksPlan;

  if (returnedFromCheckout && plan === "active") {
    return (
      <DetailShell role="brand" title={tr("Zeyoo Perks")}>
        <ResultPanel
          title={tr("You're on Zeyoo Perks!")}
          body={tr(
            "Your plan is active. Create unlimited perk campaigns and reward creators with in-store perks.",
          )}
          actions={
            <>
              <Button href="/brand/campaigns/new/perk">{tr("Create Perk Campaign")}</Button>
              <Button href="/brand/dashboard?tab=perks" variant="secondary">
                {tr("Go to Dashboard")}
              </Button>
            </>
          }
        />
      </DetailShell>
    );
  }

  return (
    <DetailShell
      role="brand"
      title={tr("Zeyoo Perks")}
      subtitle={tr("Unlimited Perk campaigns for one monthly price.")}
    >
      <AsyncContent isLoading={billing.isLoading} isError={billing.isError} data={billing.data}>
        {(data) => (
          <>
            <div className="relative">
              <PerksPlanCard price={data.perksPrice} />
              {data.perksPlan !== "none" ? (
                <Badge tone="success" className="absolute end-4 top-4">
                  {tr("Active")}
                </Badge>
              ) : null}
            </div>
            <PerksPlanFeatures />
            {data.perksPlan === "none" || data.paymentMethodLast4 ? <PaymentCardRow billing={data} /> : null}
            {data.perksPlan === "none" ? (
              <>
                {returnedFromCheckout ? (
                  <p className="text-center text-xs text-text-muted">
                    {tr("Finishing your payment — your plan turns on as soon as Stripe confirms it.")}
                  </p>
                ) : null}
                <Button loading={subscribe.isPending} onClick={() => subscribe.mutate()}>
                  {tr("Subscribe — {price} / month", { price: formatWholeMoney(data.perksPrice) })}
                </Button>
                <p className="text-center text-xs text-text-muted">
                  {tr("Renews monthly. Cancel anytime from Profile › Perks Subscription.")}
                </p>
              </>
            ) : (
              <ManagePlan billing={data} />
            )}
            {subscribe.error ? (
              <p className="text-xs text-danger">
                {subscribe.error instanceof Error
                  ? subscribe.error.message
                  : tr("Couldn't update your plan. Try again.")}
              </p>
            ) : null}
          </>
        )}
      </AsyncContent>
    </DetailShell>
  );
}

/** "[card] Visa •••• 4242 [Change]": the card the plan is charged to, or a button to add one. */
export function PaymentCardRow({ billing }: { billing: BrandBilling }) {
  const brand = billing.paymentMethodBrand
    ? billing.paymentMethodBrand.charAt(0).toUpperCase() + billing.paymentMethodBrand.slice(1)
    : tr("Card");
  return (
    <div className="flex items-center gap-3 rounded-xl bg-surface-raised px-4 py-3">
      <CreditCard className="size-[18px] text-text-muted" aria-hidden />
      <span className="min-w-0 flex-1 text-[15px] text-text">
        {billing.paymentMethodLast4
          ? `${brand} •••• ${billing.paymentMethodLast4}`
          : tr("No card saved — you'll enter one on Stripe.")}
      </span>
      <Link href="/brand/payment-method" className="shrink-0 rounded-lg border border-green-text bg-bg px-3.5 py-2 text-sm font-medium text-green-text hover:bg-surface-hover">
        {billing.paymentMethodLast4 ? tr("Change") : tr("Add a card")}
      </Link>
    </div>
  );
}

/** A subscribed company: when the plan ends, keeping it, or cancelling it. */
function ManagePlan({ billing }: { billing: BrandBilling }) {
  const confirm = useConfirm();
  const cancelPlan = useCancelBillingPlan();
  const resumePlan = useResumeBillingPlan();
  const error = cancelPlan.error ?? resumePlan.error;

  async function cancel() {
    const confirmed = await confirm({
      title: tr("Cancel Zeyoo Perks?"),
      message: tr(
        "Your Perk campaigns stay live until the end of the period you've paid for, then they're paused. Vouchers already sent stay valid.",
      ),
      confirmLabel: tr("Cancel plan"),
      tone: "danger",
    });
    if (confirmed) cancelPlan.mutate();
  }

  return (
    <Card className="flex flex-col gap-3">
      {billing.perksPlan === "past_due" ? (
        <p className="text-sm text-danger">
          {tr("Your last payment failed. Update your card to keep your Perk campaigns live.")}
        </p>
      ) : null}
      {billing.planEndsAt ? (
        <>
          <p className="text-sm text-text-muted">
            {tr("Ends on {date}. Your Perk campaigns pause after that.", {
              date: formatDay(billing.planEndsAt),
            })}
          </p>
          <Button variant="secondary" loading={resumePlan.isPending} onClick={() => resumePlan.mutate()}>
            {tr("Keep my plan")}
          </Button>
        </>
      ) : (
        <Button variant="secondary" loading={cancelPlan.isPending} onClick={() => void cancel()}>
          {tr("Cancel subscription")}
        </Button>
      )}
      {error ? (
        <p className="text-xs text-danger">
          {error instanceof Error ? error.message : tr("Couldn't update your plan. Try again.")}
        </p>
      ) : null}
    </Card>
  );
}
