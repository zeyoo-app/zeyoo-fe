'use client';

import { useState } from 'react';

import { AsyncContent, Button, Card, EmptyState, Field, SelectInput, Switch } from '@/design-system';
import type { PlatformSettings } from '@/shared/api';

import { AdminPageHeader } from './DataTable';
import {
  useAdminOrganizations,
  useClearFeeOverride,
  useFeeOverrides,
  usePlatformSettings,
  useSetFeeOverride,
  useUpdatePlatformSettings,
} from './hooks';
import { tr } from '@/shared/i18n';

type Draft = Record<Exclude<keyof PlatformSettings, 'updatedAt' | 'clipMonthlyMinutes' | 'clipWatermark'>, string>;

const percentFromBps = (bps: number) => String(bps / 100);
const bpsFromPercent = (percent: string) => Math.round(Number(percent) * 100);
const isPercent = (value: string) => value !== '' && Number(value) >= 0 && Number(value) <= 30;
const isDays = (value: string) => /^\d+$/.test(value) && Number(value) <= 90;

function errorText(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function AdminFeesScreen() {
  return (
    <>
      <AdminPageHeader
        title={tr("Fees & payout timing")}
        subtitle={tr("Zeyoo's fee on Cash campaigns and how long creators' new earnings wait by risk level. Changes apply to the next payment; money already paid keeps its fee.")}
      />
      <PlatformSettingsCard />
      <ClippingSettingsCard />
      <FeeOverridesCard />
    </>
  );
}

function PlatformSettingsCard() {
  const query = usePlatformSettings();
  return (
    <AsyncContent isLoading={query.isLoading} isError={query.isError} data={query.data}>
      {(settings) => <PlatformSettingsForm key={settings.updatedAt} settings={settings} />}
    </AsyncContent>
  );
}

function PlatformSettingsForm({ settings }: { settings: PlatformSettings }) {
  const update = useUpdatePlatformSettings();
  const [values, setValues] = useState<Draft>(() => ({
    cashFeeBps: percentFromBps(settings.cashFeeBps),
    riskDelayLowDays: String(settings.riskDelayLowDays),
    riskDelayMediumDays: String(settings.riskDelayMediumDays),
    riskDelayHighDays: String(settings.riskDelayHighDays),
  }));

  const valid =
    isPercent(values.cashFeeBps) &&
    isDays(values.riskDelayLowDays) &&
    isDays(values.riskDelayMediumDays) &&
    isDays(values.riskDelayHighDays);

  const set = (key: keyof Draft) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  return (
    <Card className="mb-5 flex flex-col gap-4 p-4">
      <h2 className="text-sm font-semibold text-text">{tr("Platform defaults")}</h2>
      <Field
        label={tr("Cash campaign fee (%)")}
        inputMode="decimal"
        value={values.cashFeeBps}
        onChange={set('cashFeeBps')}
      />
      <p className="-mt-2 text-xs text-text-muted">{tr("Added on top of each Cash campaign budget. 0–30%.")}</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={tr("Low risk: days to clear")} inputMode="numeric" value={values.riskDelayLowDays} onChange={set('riskDelayLowDays')} />
        <Field label={tr("Medium risk: days to clear")} inputMode="numeric" value={values.riskDelayMediumDays} onChange={set('riskDelayMediumDays')} />
        <Field label={tr("High risk: days to clear")} inputMode="numeric" value={values.riskDelayHighDays} onChange={set('riskDelayHighDays')} />
      </div>
      <p className="text-xs text-text-muted">
        {tr("High-risk creators' withdrawals also wait on hold for a staff review.")}
      </p>
      {update.error ? <p className="text-xs text-danger">{errorText(update.error, tr("Could not save the settings."))}</p> : null}
      {update.isSuccess ? <p className="text-xs text-success">{tr("Saved.")}</p> : null}
      <Button
        size="sm"
        fullWidth={false}
        disabled={!valid}
        loading={update.isPending}
        onClick={() =>
          update.mutate({
            cashFeeBps: bpsFromPercent(values.cashFeeBps),
            riskDelayLowDays: Number(values.riskDelayLowDays),
            riskDelayMediumDays: Number(values.riskDelayMediumDays),
            riskDelayHighDays: Number(values.riskDelayHighDays),
          })
        }
      >
        {tr("Save defaults")}
      </Button>
    </Card>
  );
}

function ClippingSettingsCard() {
  const settings = usePlatformSettings().data;
  return settings ? <ClippingSettingsForm key={settings.updatedAt} settings={settings} /> : null;
}

const MAX_CLIP_MINUTES = 100_000;

function ClippingSettingsForm({ settings }: { settings: PlatformSettings }) {
  const update = useUpdatePlatformSettings();
  const [minutes, setMinutes] = useState(String(settings.clipMonthlyMinutes));
  const [watermark, setWatermark] = useState(settings.clipWatermark);
  const valid = /^\d+$/.test(minutes) && Number(minutes) <= MAX_CLIP_MINUTES;
  return (
    <Card className="mb-5 flex flex-col gap-4 p-4">
      <h2 className="text-sm font-semibold text-text">{tr("Clips made in Zeyoo")}</h2>
      <Field
        label={tr("Find clips: minutes of video per creator each month")}
        inputMode="numeric"
        value={minutes}
        onChange={(event) => setMinutes(event.target.value)}
      />
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-text">{tr("Put a small Zeyoo mark on clips made in Zeyoo")}</p>
        <Switch
          checked={watermark}
          onChange={setWatermark}
          label={tr("Put a small Zeyoo mark on clips made in Zeyoo")}
        />
      </div>
      {update.error ? <p className="text-xs text-danger">{errorText(update.error, tr("Could not save the settings."))}</p> : null}
      <Button
        size="sm"
        fullWidth={false}
        disabled={!valid}
        loading={update.isPending}
        onClick={() => update.mutate({ clipMonthlyMinutes: Number(minutes), clipWatermark: watermark })}
      >
        {tr("Save clip settings")}
      </Button>
    </Card>
  );
}

function FeeOverridesCard() {
  const overrides = useFeeOverrides();
  const organizations = useAdminOrganizations(1);
  const setOverride = useSetFeeOverride();
  const clearOverride = useClearFeeOverride();
  const [organizationId, setOrganizationId] = useState('');
  const [percent, setPercent] = useState('');
  const [reason, setReason] = useState('');

  const options = [
    { value: '', label: tr("Choose a company") },
    ...(organizations.data?.items ?? []).map((org) => ({ value: org.id, label: org.name })),
  ];
  const valid = organizationId !== '' && isPercent(percent) && reason.trim().length >= 3;

  return (
    <Card className="flex flex-col gap-4 p-4">
      <div>
        <h2 className="text-sm font-semibold text-text">{tr("Company fee agreements")}</h2>
        <p className="text-xs text-text-muted">{tr("A negotiated Cash campaign fee for one company, in place of the default.")}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <SelectInput label={tr("Company")} options={options} value={organizationId} onChange={setOrganizationId} />
        <Field label={tr("Fee (%)")} inputMode="decimal" value={percent} onChange={(event) => setPercent(event.target.value)} />
        <Field label={tr("Reason")} placeholder={tr("e.g. Annual partner agreement")} value={reason} onChange={(event) => setReason(event.target.value)} />
      </div>
      {setOverride.error ? <p className="text-xs text-danger">{errorText(setOverride.error, tr("Could not save the agreement."))}</p> : null}
      <Button
        size="sm"
        fullWidth={false}
        disabled={!valid}
        loading={setOverride.isPending}
        onClick={() =>
          setOverride.mutate(
            { organizationId, cashFeeBps: bpsFromPercent(percent), reason: reason.trim() },
            { onSuccess: () => { setOrganizationId(''); setPercent(''); setReason(''); } },
          )
        }
      >
        {tr("Save agreement")}
      </Button>
      <AsyncContent isLoading={overrides.isLoading} isError={overrides.isError} data={overrides.data}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState title={tr("No agreements")} description={tr("Every company pays the default fee.")} />
          ) : (
            <div className="divide-y divide-border rounded-lg border border-border">
              {rows.map((row) => (
                <div key={row.organizationId} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-text">
                      {row.organizationName} · {row.cashFeeBps / 100}%
                    </p>
                    <p className="text-xs text-text-muted">{row.reason}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    fullWidth={false}
                    loading={clearOverride.isPending && clearOverride.variables === row.organizationId}
                    onClick={() => clearOverride.mutate(row.organizationId)}
                  >
                    {tr("Remove")}
                  </Button>
                </div>
              ))}
            </div>
          )
        }
      </AsyncContent>
    </Card>
  );
}
