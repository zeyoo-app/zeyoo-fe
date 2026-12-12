"use client";

import Link from "next/link";
import { ChevronRight, Gift } from "lucide-react";

import { AsyncContent, Badge, EmptyState, cn } from "@/design-system";
import type { PerkVoucher } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { useMyVouchers } from "./hooks";
import { formatDay } from "./ui";

/** Wallet › Perks: active vouchers, then used and expired ones. */
export function PerksWallet() {
  const vouchers = useMyVouchers();
  return (
    <AsyncContent isLoading={vouchers.isLoading} isError={vouchers.isError} data={vouchers.data}>
      {(all) => {
        if (all.length === 0) {
          return (
            <EmptyState
              spacious
              icon={<Gift className="size-8 text-green-text" aria-hidden />}
              title={tr("No perks yet")}
              description={tr("Join a Perk campaign near you and get a voucher when your post is approved.")}
            />
          );
        }
        const active = all.filter((voucher) => voucher.status === "active");
        const history = all.filter((voucher) => voucher.status !== "active");
        return (
          <div className="flex flex-col gap-6">
            {active.length > 0 ? <VoucherList title={tr("Active")} vouchers={active} /> : null}
            {history.length > 0 ? <VoucherList title={tr("History")} vouchers={history} /> : null}
            <p className="text-xs text-text-muted">
              {tr("Perks are one-time vouchers for your next visit. Redeem them before they expire.")}
            </p>
          </div>
        );
      }}
    </AsyncContent>
  );
}

function VoucherList({ title, vouchers }: { title: string; vouchers: PerkVoucher[] }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="font-display text-lg font-semibold text-text">{title}</h2>
      {vouchers.map((voucher) => (
        <VoucherCard key={voucher.id} voucher={voucher} />
      ))}
    </section>
  );
}

function VoucherCard({ voucher }: { voucher: PerkVoucher }) {
  const active = voucher.status === "active";
  const line = active
    ? tr("Expires {date}", { date: formatDay(voucher.expiresAt) })
    : voucher.status === "redeemed" && voucher.redeemedAt
      ? tr("Redeemed {date}", { date: formatDay(voucher.redeemedAt, false) })
      : tr("Expired {date}", { date: formatDay(voucher.expiresAt, false) });
  const status =
    voucher.status === "redeemed" ? tr("Used") : voucher.status === "void" ? tr("Cancelled") : tr("Expired");
  return (
    <Link
      href={`/creator/vouchers/${voucher.id}`}
      className={cn(
        "flex items-center gap-3 rounded-2xl px-[18px] py-4 transition-opacity hover:opacity-85",
        active ? "bg-primary/15" : "bg-surface-raised",
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-[15px] font-semibold text-text">
          <Gift className="size-4 shrink-0" aria-hidden />
          <span className="truncate">{voucher.perkTitle}</span>
        </p>
        <p className="mt-0.5 truncate text-sm text-text-muted">{voucher.brandName}</p>
        <p className="mt-0.5 text-xs text-text-muted">{line}</p>
      </div>
      {active ? (
        <span className="flex items-center gap-0.5 text-sm font-medium text-green-text">
          {tr("View")}
          <ChevronRight className="size-4 rtl:-scale-x-100" aria-hidden />
        </span>
      ) : (
        <Badge tone="neutral">{status}</Badge>
      )}
    </Link>
  );
}
