"use client";

import { Field, Switch } from "@/design-system";
import { tr } from "@/shared/i18n";

import type { ClipTermsDraft, ClipTermsProblems } from "./clipTerms";

/** What each clip must do to earn, on the create and edit forms of a Clipping campaign. */
export function ClipTermsFields({
  value,
  onChange,
  problems,
  startDate,
  endDate,
}: {
  value: ClipTermsDraft;
  onChange: (value: ClipTermsDraft) => void;
  problems: ClipTermsProblems;
  /** The campaign's own days (yyyy-mm-dd), when chosen. */
  startDate?: string;
  endDate?: string;
}) {
  const set = (change: Partial<ClipTermsDraft>) => onChange({ ...value, ...change });
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border p-4">
      <h2 className="font-display text-lg font-semibold text-text">{tr("How clips earn")}</h2>
      <div className="flex flex-col gap-1.5">
        <Field
          id="campaign-clipTerms"
          label={tr("Minimum views per clip")}
          inputMode="numeric"
          value={value.minViews}
          onChange={(event) => set({ minViews: event.target.value.replace(/[^0-9]/g, "") })}
          error={problems.minViews}
        />
        <Hint>{tr("A clip earns nothing until it reaches this. Then every view counts.")}</Hint>
      </div>
      <div className="flex flex-col gap-1.5">
        <Field
          label={tr("Most one clip can earn")}
          inputMode="decimal"
          placeholder="0.00"
          value={value.maxPerClip}
          onChange={(event) => set({ maxPerClip: event.target.value })}
          error={problems.maxPerClip}
        />
        <Hint>{tr("Optional. Leave it empty for no limit.")}</Hint>
      </div>
      <div className="flex flex-col gap-1.5">
        <Field
          label={tr("Words every caption must have")}
          placeholder={tr("For example: Paid partnership")}
          maxLength={200}
          value={value.requiredCaption}
          onChange={(event) => set({ requiredCaption: event.target.value })}
        />
        <Hint>{tr("Optional. The campaign's hashtags and mentions are always required.")}</Hint>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={tr("Posting opens (optional)")}
          type="date"
          min={startDate || undefined}
          max={endDate || undefined}
          value={value.postingOpens}
          onChange={(event) => set({ postingOpens: event.target.value })}
        />
        <Field
          label={tr("Posting closes (optional)")}
          type="date"
          min={value.postingOpens || startDate || undefined}
          max={endDate || undefined}
          value={value.postingCloses}
          onChange={(event) => set({ postingCloses: event.target.value })}
        />
      </div>
      {problems.posting ? (
        <p role="alert" className="-mt-2 text-xs text-danger">
          {tr(problems.posting)}
        </p>
      ) : (
        <Hint>{tr("Leave the dates empty to follow the campaign's own.")}</Hint>
      )}
      <AutoApproveField value={value.autoApprove} onChange={(autoApprove) => set({ autoApprove })} />
    </div>
  );
}

/** The one clip term that can still change on a live campaign. */
export function AutoApproveField({
  value,
  onChange,
}: {
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-4">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-text">{tr("Approve clips automatically")}</p>
        <p className="text-xs text-text-muted">
          {tr("Clips that pass every check are approved without you. The rest wait for your review.")}
        </p>
      </div>
      <Switch checked={value} onChange={onChange} label={tr("Approve clips automatically")} />
    </div>
  );
}

function Hint({ children }: { children: string }) {
  return <p className="text-xs text-text-muted">{children}</p>;
}
