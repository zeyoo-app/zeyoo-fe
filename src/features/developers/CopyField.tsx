"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { tr } from "@/shared/i18n";

/** A secret shown once, with a copy button. Kept left-to-right in Arabic too. */
export function CopyField({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-surface-raised px-3 py-2">
      <code dir="ltr" className="min-w-0 flex-1 break-all font-mono text-[13px] text-text" aria-label={label}>
        {value}
      </code>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard.writeText(value).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          });
        }}
        className="shrink-0 rounded-lg p-2 text-text-muted hover:bg-surface-hover"
        aria-label={copied ? tr("Copied") : tr("Copy")}
      >
        {copied ? <Check className="h-4 w-4 text-green-text" /> : <Copy className="h-4 w-4" />}
      </button>
    </div>
  );
}
