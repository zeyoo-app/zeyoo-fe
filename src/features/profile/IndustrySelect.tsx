"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { Button, Modal, SelectField } from "@/design-system";
import { useCampaignCategories } from "@/features/campaigns/hooks";
import { tr } from "@/shared/i18n";

interface IndustrySelectProps {
  /** The industry name, as stored on the brand. */
  value: string;
  onChange: (industry: string) => void;
  label?: string;
  error?: string;
}

/**
 * Industry picker, shaped like the campaign category select: a `SelectField` that
 * opens a sheet of options. The taxonomy is shared with campaign categories so a
 * brand's industry and the campaigns it runs stay in the same vocabulary.
 */
export function IndustrySelect({
  value,
  onChange,
  label = tr("Industry"),
  error,
}: IndustrySelectProps) {
  const { data, isLoading } = useCampaignCategories();
  const [open, setOpen] = useState(false);

  return (
    <>
      <SelectField
        label={label}
        value={value}
        placeholder={tr("Select industry")}
        onPress={() => setOpen(true)}
        accessibilityLabel={tr("Select industry")}
        error={error}
        trailing={
          <ChevronDown
            className="size-4 shrink-0 text-text-muted"
            aria-hidden
          />
        }
      />
      <Modal open={open} onClose={() => setOpen(false)} title={tr("Industry")}>
        {data?.map((category) => (
          <Button
            key={category.id}
            variant={category.name === value ? "primary" : "secondary"}
            onClick={() => {
              onChange(category.name);
              setOpen(false);
            }}
          >
            {tr(category.name)}
          </Button>
        ))}
        {!isLoading && data?.length === 0 ? (
          <p className="text-sm text-text-muted">
            {tr("No industries are available yet.")}
          </p>
        ) : null}
      </Modal>
    </>
  );
}
