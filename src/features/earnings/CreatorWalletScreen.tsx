"use client";

import { useState } from "react";

import {
  AsyncContent,
  Button,
  Card,
  Field,
  Modal,
  PageHeader,
  SegmentedToggle,
  StatCard,
} from "@/design-system";
import type { LedgerEntry, WalletSummary } from "@/shared/api";
import { formatMoney } from "@/shared/money/money";

import {
  useConnectPayout,
  useLedger,
  useRequestWithdrawal,
  useWallet,
} from "./hooks";
import { tr } from "@/shared/i18n";
import { PerksWallet } from "../perks/PerksWallet";

const MINOR_UNITS_PER_MAJOR = 100;

type WalletTab = "cash" | "perks";

/** Creators see their earnings (Cash) and their in-store vouchers (Perks). */
export function CreatorWalletScreen({ initialTab = "cash" }: { initialTab?: WalletTab }) {
  const [tab, setTab] = useState<WalletTab>(initialTab);
  return (
    <>
      <PageHeader
        title={tr("Wallet")}
        subtitle={tab === "cash" ? tr("Your earnings and payouts.") : tr("Your perks from Perk campaigns.")}
      />
      <div className="mb-6 max-w-xs">
        <SegmentedToggle
          ariaLabel={tr("Wallet")}
          value={tab}
          onChange={setTab}
          options={[
            { value: "cash", label: tr("Cash") },
            { value: "perks", label: tr("Perks") },
          ]}
        />
      </div>
      {tab === "cash" ? <CashWallet /> : <PerksWallet />}
    </>
  );
}

function CashWallet() {
  const walletQuery = useWallet();
  const ledgerQuery = useLedger();

  return (
    <>
      <AsyncContent
        isLoading={walletQuery.isLoading}
        isError={walletQuery.isError}
        data={walletQuery.data}
      >
        {(wallet) => <WalletBody wallet={wallet} />}
      </AsyncContent>

      <h2 className="mb-3 mt-8 font-display text-lg font-semibold text-text">
        {tr("Earnings history")}
      </h2>
      <AsyncContent
        isLoading={ledgerQuery.isLoading}
        isError={ledgerQuery.isError}
        data={ledgerQuery.data}
      >
        {(entries) => (
          <div className="flex flex-col gap-2">
            {entries.map((entry) => (
              <LedgerRow key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </AsyncContent>
    </>
  );
}

function WalletBody({ wallet }: { wallet: WalletSummary }) {
  const connect = useConnectPayout();
  const withdraw = useRequestWithdrawal();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          value={formatMoney(wallet.available)}
          label={tr("Available")}
        />
        <StatCard value={formatMoney(wallet.pending)} label={tr("Pending")} />
        <StatCard value={formatMoney(wallet.held)} label={tr("On hold")} />
        <StatCard
          value={formatMoney(wallet.lifetimeEarned)}
          label={tr("Total earnings")}
        />
      </div>
      {wallet.clearing && wallet.clearing.minorUnits > 0 ? (
        <p className="mt-3 text-sm text-text-muted">
          {tr("{clearing} of recent earnings is still clearing", {
            clearing: formatMoney(wallet.clearing),
          })}
          {wallet.clearingUntil
            ? tr("; the next part is available on {toLocaleDateString}", {
                toLocaleDateString: new Date(
                  wallet.clearingUntil,
                ).toLocaleDateString(),
              })
            : ""}
          {tr(
            ". New earnings wait a few days before withdrawal while we check them.",
          )}
        </p>
      ) : null}

      <div className="mt-4">
        {wallet.payoutConnected ? (
          <Button
            fullWidth={false}
            disabled={wallet.available.minorUnits <= 0}
            onClick={() => setOpen(true)}
          >
            {tr("Withdraw")}
          </Button>
        ) : (
          <div className="flex flex-col items-start gap-2">
            <Button
              fullWidth={false}
              loading={connect.isPending}
              onClick={() => connect.mutate()}
            >
              {tr("Connect payouts to withdraw")}
            </Button>
            {connect.error ? (
              <p className="text-xs text-danger">
                {connect.error instanceof Error
                  ? connect.error.message
                  : tr("Could not start payout setup. Please try again.")}
              </p>
            ) : null}
          </div>
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={tr("Withdraw to bank")}
      >
        <p className="text-sm text-text-muted">
          {tr("Available: {available}", {
            available: formatMoney(wallet.available),
          })}
        </p>
        <Field
          label={tr("Amount ($)")}
          inputMode="decimal"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
        <Button
          loading={withdraw.isPending}
          disabled={!Number.parseFloat(amount)}
          onClick={() => {
            const minorUnits = Math.round(
              Number.parseFloat(amount) * MINOR_UNITS_PER_MAJOR,
            );
            withdraw.mutate(
              { amount: { minorUnits, currency: wallet.available.currency } },
              { onSuccess: () => setOpen(false) },
            );
          }}
        >
          {tr("Confirm withdrawal")}
        </Button>
      </Modal>
    </>
  );
}

const KIND_LABEL: Record<LedgerEntry["kind"], string> = {
  earning: "Earning",
  withdrawal: "Withdrawal",
  funding: "Funding",
  hold: "Hold",
  release: "Release",
};

function LedgerRow({ entry }: { entry: LedgerEntry }) {
  const positive = entry.amount.minorUnits >= 0;
  return (
    <Card className="flex items-center justify-between p-4">
      <div>
        <p className="text-sm font-medium text-text">{entry.description}</p>
        <p className="text-xs text-text-muted">
          {KIND_LABEL[entry.kind]} · {new Date(entry.date).toLocaleDateString()}{" "}
          · {entry.status}
        </p>
      </div>
      <span
        className={`font-numeric text-sm ${positive ? "text-green-text" : "text-text"}`}
      >
        {formatMoney(entry.amount)}
      </span>
    </Card>
  );
}
