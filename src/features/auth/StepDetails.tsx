"use client";

import { Button, Field } from "@/design-system";
import { isCompletePhone } from "@/shared/format/phone";

import { CHANNEL_NOUN, type AuthChannel } from "./channel";
import { PhoneInput } from "./PhoneInput";
import { tr } from "@/shared/i18n";

interface StepDetailsProps {
  fullName: string;
  onFullNameChange: (value: string) => void;
  channel: AuthChannel;
  email: string;
  onEmailChange: (value: string) => void;
  phone: string;
  onPhoneChange: (value: string) => void;
  onContinue: () => void;
  isPending: boolean;
  error?: string;
}

/**
 * Step 2 — the account details. Continuing sends the verification code; the account
 * itself is created only once that code is verified.
 */
export function StepDetails({
  fullName,
  onFullNameChange,
  channel,
  email,
  onEmailChange,
  phone,
  onPhoneChange,
  onContinue,
  isPending,
  error,
}: StepDetailsProps) {
  const isPhone = channel === "phone";
  const hasIdentifier = isPhone ? isCompletePhone(phone) : email.includes("@");
  const valid = fullName.trim().length >= 2 && hasIdentifier && !isPending;

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <Field
          label={tr("Full name")}
          autoComplete="name"
          placeholder={tr("Enter your full name")}
          value={fullName}
          onChange={(event) => onFullNameChange(event.target.value)}
        />
      </div>

      {isPhone ? (
        <PhoneInput value={phone} onChange={onPhoneChange} />
      ) : (
        <div className="flex flex-col gap-1.5">
          <Field
            label={tr("Email")}
            type="email"
            autoComplete="email"
            placeholder="you@email.com"
            value={email}
            onChange={(event) => onEmailChange(event.target.value)}
          />
          <p className="text-xs text-text-tertiary">
            {tr("We'll send a verification code to this email.")}
          </p>
        </div>
      )}

      {error ? <p className="text-xs text-danger">{error}</p> : null}

      <Button loading={isPending} disabled={!valid} onClick={onContinue}>
        {tr("Continue with your {address}", {
          address: tr(CHANNEL_NOUN[channel].address),
        })}
      </Button>
    </>
  );
}
