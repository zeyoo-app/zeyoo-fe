"use client";

import { useEffect, useState } from "react";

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
import type { LedgerEntry, Money, WalletSummary, WithdrawalSpeed } from "@/shared/api";
import { formatMoney } from "@/shared/money/money";

import {
  useConnectPayout,
  useKycStatus,
  useLedger,
  useRequestWithdrawal,
  useWallet,
  useWithdrawalQuote,
} from "./hooks";
import { KycTierCard } from "./KycTierCard";
import { tr } from "@/shared/i18n";
import { PerksWallet } from "../perks/PerksWallet";
import { dateLocale } from '@/shared/i18n';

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
      <KycTierCard />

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
  const kyc = useKycStatus();
  const [open, setOpen] = useState(false);
  const canWithdraw = kyc.data?.canWithdraw ?? false;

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
                ).toLocaleDateString(dateLocale()),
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
            disabled={wallet.available.minorUnits <= 0 || !canWithdraw}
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
        {open ? (
          <WithdrawForm
            wallet={wallet}
            instantAllowed={kyc.data?.instantAllowed ?? false}
            onDone={() => setOpen(false)}
          />
        ) : null}
      </Modal>
    </>
  );
}

/** Waits for typing to pause before the amount is sent for a quote. */
function useDebounced<T>(value: T, delayMs = 400): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return settled;
}

function WithdrawForm({
  wallet,
  instantAllowed,
  onDone,
}: {
  wallet: WalletSummary;
  instantAllowed: boolean;
  onDone: () => void;
}) {
  const withdraw = useRequestWithdrawal();
  const [amount, setAmount] = useState("");
  const [speed, setSpeed] = useState<WithdrawalSpeed>("STANDARD");
  const currency = wallet.available.currency;
  const parsed = Number.parseFloat(amount);
  const minorUnits = Number.isFinite(parsed) ? Math.round(parsed * MINOR_UNITS_PER_MAJOR) : 0;
  const debounced = useDebounced(minorUnits);
  const money: Money | null = debounced > 0 ? { minorUnits: debounced, currency } : null;
  const quote = useWithdrawalQuote(money, speed);
  const settled = debounced === minorUnits && quote.isSuccess;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-text-muted">
        {tr("Available: {available}", {
          available: formatMoney(wallet.available),
        })}
      </p>
      <Field
        label={tr("Amount ({currency})", { currency })}
        inputMode="decimal"
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
      />
      {instantAllowed ? (
        <SegmentedToggle
          ariaLabel={tr("Withdrawal speed")}
          value={speed}
          onChange={setSpeed}
          options={[
            { value: "STANDARD", label: tr("Standard (free)") },
            { value: "INSTANT", label: tr("Instant (fee)") },
          ]}
        />
      ) : null}
      <p className="text-xs text-text-muted">
        {speed === "INSTANT"
          ? tr("Sent as soon as possible. Clearing earnings and account reviews still apply.")
          : tr("Reviewed by our team, usually within a few working days.")}
      </p>
      {quote.isError ? (
        <p className="text-sm text-danger">
          {quote.error instanceof Error ? quote.error.message : tr("This amount cannot be withdrawn.")}
        </p>
      ) : null}
      {quote.data && settled ? (
        <Card className="flex flex-col gap-1 p-3 text-sm">
          <div className="flex justify-between">
            <span className="text-text-muted">{tr("Fee")}</span>
            <span className="font-numeric text-text">{formatMoney(quote.data.fee)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-muted">{tr("You receive")}</span>
            <span className="font-numeric font-semibold text-text">{formatMoney(quote.data.net)}</span>
          </div>
        </Card>
      ) : null}
      {withdraw.error ? (
        <p className="text-sm text-danger">
          {withdraw.error instanceof Error ? withdraw.error.message : tr("Could not request the withdrawal.")}
        </p>
      ) : null}
      <Button
        loading={withdraw.isPending}
        disabled={!settled}
        onClick={() =>
          withdraw.mutate(
            { amount: { minorUnits, currency }, speed },
            { onSuccess: onDone },
          )
        }
      >
        {speed === "INSTANT" && quote.data
          ? tr("Confirm and pay {fee} fee", { fee: formatMoney(quote.data.fee) })
          : tr("Confirm withdrawal")}
      </Button>
    </div>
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
        <p className="text-sm font-medium text-text">{tr(entry.description)}</p>
        <p className="text-xs text-text-muted">
          {tr(KIND_LABEL[entry.kind])} · {new Date(entry.date).toLocaleDateString(dateLocale())}{" "}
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
