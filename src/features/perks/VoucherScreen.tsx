"use client";

import { useEffect, useState } from "react";
import { Gift, MapPin } from "lucide-react";

import { AsyncContent, Button, useConfirm } from "@/design-system";
import type { PerkVoucher } from "@/shared/api";
import { tr } from "@/shared/i18n";
import { DetailShell } from "@/shared/shell";

import { DirectionsLink } from "./PerkCampaignParts";
import { useRedeemVoucher, useVoucher } from "./hooks";
import { ResultPanel, directionsUrl, formatClock, formatDay } from "./ui";
import { dateLocale } from '@/shared/i18n';

const STEPS = [
  "Come back to the store on your next visit, before it expires.",
  "At the counter, click “Redeem now” in front of the staff.",
  "Show the confirmation screen — each voucher works once.",
];

/** One voucher: the code, where to use it, and Redeem now (done at the counter). */
export function VoucherScreen({ voucherId }: { voucherId: string }) {
  const voucher = useVoucher(voucherId);
  const redeem = useRedeemVoucher(voucherId);
  const confirm = useConfirm();
  const [proof, setProof] = useState<PerkVoucher | null>(null);

  async function onRedeem() {
    const confirmed = await confirm({
      title: tr("Redeem now?"),
      message: tr("Only do this at the counter, in front of the staff. Each voucher works once."),
      confirmLabel: tr("Redeem"),
    });
    if (confirmed) redeem.mutate(undefined, { onSuccess: setProof });
  }

  if (proof) {
    return (
      <DetailShell role="creator" title={tr("Your Perk")}>
        <RedeemedProof voucher={proof} />
      </DetailShell>
    );
  }

  return (
    <DetailShell
      role="creator"
      title={tr("Your Perk")}
      subtitle={tr("Enjoy it on your next visit — show this at the counter.")}
    >
      <AsyncContent isLoading={voucher.isLoading} isError={voucher.isError} data={voucher.data}>
        {(data) => (
          <VoucherBody
            voucher={data}
            redeeming={redeem.isPending}
            error={redeem.error instanceof Error ? redeem.error.message : null}
            onRedeem={() => void onRedeem()}
          />
        )}
      </AsyncContent>
    </DetailShell>
  );
}

function VoucherBody({
  voucher,
  redeeming,
  error,
  onRedeem,
}: {
  voucher: PerkVoucher;
  redeeming: boolean;
  error: string | null;
  onRedeem: () => void;
}) {
  const active = voucher.status === "active";
  return (
    <>
      <div className="flex flex-col gap-2 rounded-[18px] bg-[#0B0D0C] p-5">
        <p className="text-xs font-medium uppercase tracking-wide text-[#A9AFB5]">{voucher.brandName}</p>
        <p className="flex items-center gap-2 font-display text-2xl font-semibold text-white">
          <Gift className="size-6 shrink-0" aria-hidden />
          {voucher.perkTitle}
        </p>
        <p className="text-sm text-[#A9AFB5]">
          {tr("From your {campaign} post", { campaign: voucher.campaignTitle })} ·{" "}
          {formatDay(voucher.issuedAt, false)}
        </p>
        <div className="my-2 border-t border-dashed border-[#3A3F44]" />
        <p className="text-xs text-[#A9AFB5]">{tr("Voucher code")}</p>
        <p
          className={`break-all font-mono text-3xl font-semibold tracking-wider ${active ? "text-primary" : "text-[#A9AFB5]"}`}
        >
          {voucher.code}
        </p>
        <div className="flex items-center justify-between">
          <span className="text-xs text-[#A9AFB5]">{tr("Valid until")}</span>
          <span className="text-sm font-medium text-white">{formatDay(voucher.expiresAt)}</span>
        </div>
      </div>

      {voucher.store ? (
        <div className="flex items-center gap-3 rounded-2xl bg-surface-raised px-[18px] py-4">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[15px] font-semibold text-text">
              <MapPin className="size-4 shrink-0" aria-hidden />
              {voucher.brandName}
            </p>
            <p className="text-sm text-text-muted">
              {voucher.store.address}, {voucher.store.city}
            </p>
          </div>
          <DirectionsLink href={directionsUrl(voucher.store)} />
        </div>
      ) : null}

      {active ? (
        <>
          <section className="flex flex-col gap-3">
            <h2 className="font-display text-lg font-semibold text-text">{tr("How to redeem")}</h2>
            {STEPS.map((step, index) => (
              <div key={step} className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-green-text">
                  {index + 1}
                </span>
                <p className="text-sm text-text-muted">{tr(step)}</p>
              </div>
            ))}
          </section>
          {error ? <p className="text-xs text-danger">{error}</p> : null}
          <Button loading={redeeming} onClick={onRedeem}>
            {tr("Redeem now")}
          </Button>
          <p className="text-center text-xs text-text-muted">{tr("Only click when you're at the counter.")}</p>
        </>
      ) : (
        <p className="text-center text-sm text-text-muted">
          {voucher.status === "redeemed" && voucher.redeemedAt
            ? tr("This voucher was used on {date}.", { date: formatDay(voucher.redeemedAt) })
            : voucher.status === "expired"
              ? tr("This voucher expired on {date}.", { date: formatDay(voucher.expiresAt) })
              : tr("This voucher was cancelled.")}
        </p>
      )}
    </>
  );
}

/**
 * Perk Redeemed!: the proof the staff look at. A live clock ticks under the code so a
 * screenshot of an earlier redemption is easy to tell from the real thing.
 */
function RedeemedProof({ voucher }: { voucher: PerkVoucher }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <ResultPanel
      title={tr("Perk Redeemed!")}
      body={tr("{perk} at {brand}. Show this screen to the staff to collect it.", {
        perk: voucher.perkTitle,
        brand: voucher.brandName,
      })}
      actions={<Button href="/creator/wallet?tab=perks">{tr("Back to Wallet")}</Button>}
    >
      <div className="mt-2 flex w-full flex-col items-center gap-1 rounded-2xl bg-surface-raised px-5 py-4">
        <p className="font-mono text-2xl font-semibold tracking-wider text-text">{voucher.code}</p>
        <p className="text-sm text-text-muted">
          {voucher.redeemedAt
            ? tr("Redeemed today · {time}", { time: formatClock(voucher.redeemedAt) })
            : null}
        </p>
        <p className="font-numeric text-lg text-green-text" aria-live="off">
          {now.toLocaleTimeString(dateLocale(), { hour: "numeric", minute: "2-digit", second: "2-digit" })}
        </p>
      </div>
    </ResultPanel>
  );
}
