'use client';

import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';

import { Badge, Button, Card, Field, Modal, SelectInput, Textarea } from '@/design-system';
import type { Campaign } from '@/shared/api';
import { formatMoney } from '@/shared/money/money';

import {
  useBrandCampaigns,
  useBudgetTransfers,
  useCampaignRiskAlerts,
  useMovableBudget,
  useMoveCampaignBudget,
} from './hooks';
import { tr } from '@/shared/i18n';
import { riskSignalLabel } from '@/shared/views/countedViews';
import { dateLocale } from '@/shared/i18n';

const WALLET = 'wallet';

/** Live fraud alerts for the brand: creators whose engagement risk has risen. */
export function RiskAlertsBanner({ campaignId }: { campaignId: string }) {
  const alerts = useCampaignRiskAlerts(campaignId);
  const rows = alerts.data ?? [];
  if (rows.length === 0) return null;
  return (
    <Card className="mb-4 flex flex-col gap-2 border-warning/40 bg-warning/5" role="status" aria-live="polite">
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-warning" aria-hidden />
        <p className="text-sm font-semibold text-text">{tr("Possible fake engagement")}</p>
      </div>
      <p className="text-xs text-text-muted">
        {tr("Check these creators' posts before approving or paying more. You can flag a creator from their submission.")}
      </p>
      <ul className="flex flex-col gap-1.5">
        {rows.map((alert) => (
          <li key={alert.creatorUserId} className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0">
              <span className="block text-text">{alert.creatorName}</span>
              {alert.signals && alert.signals.length > 0 ? (
                <span className="block text-xs text-text-muted">
                  {alert.signals.map(riskSignalLabel).join(' · ')}
                </span>
              ) : null}
            </span>
            <Badge tone={alert.level === 'high' ? 'danger' : 'warning'}>
              {alert.score !== undefined
                ? tr("Risk {score}/100", { score: alert.score })
                : alert.level === 'high'
                  ? tr("High risk")
                  : tr("Medium risk")}
            </Badge>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Where moved budget went or came from, newest first. */
export function BudgetTransfersList({ campaignId }: { campaignId: string }) {
  const transfers = useBudgetTransfers(campaignId);
  const rows = transfers.data ?? [];
  if (rows.length === 0) return null;
  return (
    <Card className="mt-4 flex flex-col gap-2">
      <p className="text-xs font-medium uppercase tracking-wide text-text-muted">{tr("Budget moves")}</p>
      {rows.map((row) => {
        const outgoing = row.fromCampaignId === campaignId;
        const other = outgoing ? (row.toCampaignTitle ?? tr("Wallet")) : row.fromCampaignTitle;
        return (
          <div key={row.id} className="flex items-start justify-between gap-3 border-t border-border pt-2 first:border-0 first:pt-0">
            <div className="min-w-0">
              <p className="text-sm text-text">{outgoing ? tr("To {other}", { other }) : tr("From {other}", { other })}</p>
              <p className="text-xs text-text-muted">
                {row.reason} · {new Date(row.createdAt).toLocaleDateString(dateLocale())}
              </p>
            </div>
            <span className={`font-numeric text-sm ${outgoing ? 'text-text-muted' : 'text-green-text'}`}>
              {outgoing ? '−' : '+'}
              {formatMoney(row.amount)}
            </span>
          </div>
        );
      })}
    </Card>
  );
}

/** Moves unspent budget to another of the brand's campaigns, or back to the wallet. */
export function MoveBudgetModal({
  campaign,
  open,
  onClose,
}: {
  campaign: Campaign;
  open: boolean;
  onClose: () => void;
}) {
  const movable = useMovableBudget(campaign.id, open);
  const campaigns = useBrandCampaigns();
  const move = useMoveCampaignBudget(campaign.id);
  const [target, setTarget] = useState<string>(WALLET);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');

  const available = movable.data;
  const amountMinor = Math.round(Number(amount) * 100);
  const options = [
    { value: WALLET, label: tr("Back to my wallet") },
    ...(campaigns.data ?? [])
      .filter(
        (other) =>
          other.id !== campaign.id &&
          other.status !== 'closed' &&
          other.budget.currency === campaign.budget.currency,
      )
      .map((other) => ({ value: other.id, label: other.title })),
  ];
  const valid =
    available !== undefined &&
    Number.isFinite(amountMinor) &&
    amountMinor > 0 &&
    amountMinor <= available.minorUnits &&
    reason.trim().length >= 3;

  const reset = () => {
    setAmount('');
    setReason('');
    setTarget(WALLET);
    move.reset();
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title={tr("Move budget")}
    >
      <p className="text-sm text-text-muted">
        {tr("Move unspent budget to another campaign or back to your wallet. No new fee is charged. Only the company owner can do this, and every move is recorded.")}
      </p>
      <p className="text-sm text-text">
        {tr("Available to move:")}{' '}
        <span className="font-numeric font-semibold">{available ? formatMoney(available) : '…'}</span>
      </p>
      <SelectInput label={tr("Move to")} options={options} value={target} onChange={setTarget} />
      <Field
        label={tr("Amount ({currency})", { currency: campaign.budget.currency })}
        inputMode="decimal"
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
      />
      <Textarea
        placeholder={tr("Why are you moving it? e.g. this campaign is ending early")}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
      {move.error ? (
        <p className="text-xs text-danger">
          {move.error instanceof Error ? move.error.message : tr("Could not move the budget.")}
        </p>
      ) : null}
      <Button
        disabled={!valid}
        loading={move.isPending}
        onClick={() =>
          move.mutate(
            {
              amount: { minorUnits: amountMinor, currency: campaign.budget.currency },
              toCampaignId: target === WALLET ? undefined : target,
              reason: reason.trim(),
            },
            {
              onSuccess: () => {
                reset();
                onClose();
              },
            },
          )
        }
      >
        {tr("Move budget")}
      </Button>
    </Modal>
  );
}
