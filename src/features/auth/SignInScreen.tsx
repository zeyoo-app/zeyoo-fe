"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button, Field } from "@/design-system";
import { useApi } from "@/shared/api";
import { isCompletePhone, normalizePhone } from "@/shared/format/phone";

import { AuthTopShell, OrDivider } from "./AuthShell";
import { AuthChannelSwitch } from "./AuthChannelSwitch";
import type { AuthChannel } from "./channel";
import { PhoneInput } from "./PhoneInput";
import { retryAfterSeconds } from "./retryAfter";
import { handOffToSignUp } from "./signUpHandoff";
import { useCooldown } from "./useCooldown";
import { SocialAuthButtons } from "./SocialAuthButtons";
import { StepCode } from "./StepCode";
import { useSignIn } from "./hooks";
import { getTranslationLocale, tr } from "@/shared/i18n";

/**
 * Passwordless sign-in through an emailed or texted one-time code. It never creates
 * an account: an email or phone number with none goes straight on to sign-up with
 * what was typed already filled in.
 */
export function SignInScreen() {
  const api = useApi();
  const router = useRouter();
  const {
    requestCode,
    signInWithCode,
    resend,
    requestPhoneCode,
    signInWithPhoneCode,
    resendPhoneCode,
    isPending,
    error,
    notice,
    accountMissing,
    ssoRequired,
  } = useSignIn({ intent: "sign_in" });
  const [channel, setChannel] = useState<AuthChannel>("email");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [awaitingCode, setAwaitingCode] = useState(false);
  // Set while leaving for sign-up, so the "no account" message never flashes up meanwhile.
  const [redirecting, setRedirecting] = useState(false);

  const { remaining, start } = useCooldown();
  const waitSeconds = retryAfterSeconds(error);
  useEffect(() => {
    if (waitSeconds !== null) start(waitSeconds);
  }, [waitSeconds, start, error]);
  // While the server is making us wait, show the live countdown instead of the frozen message.
  const isPhone = channel === "phone";
  const identifierError = redirecting ? null : ssoRequired && !isPhone ? (
    <>
      {error}{" "}
      <Link
        href={`/sign-in/sso?email=${encodeURIComponent(email.trim())}`}
        className="font-semibold underline"
      >
        {tr("Sign in with SSO")}
      </Link>
    </>
  ) : accountMissing ? (
    <>
      {tr("No account with this")} {isPhone ? tr("number") : tr("email")}.{" "}
      <Link href="/sign-up" className="font-semibold underline">
        {tr("Create an account")}
      </Link>
    </>
  ) : waitSeconds === null ? (
    error
  ) : remaining > 0 ? (
    tr("Please wait {remaining} {seconds} before requesting another code.", { remaining, seconds: remaining === 1 ? "second" : "seconds" })
  ) : null;

  const canContinue = isPhone ? isCompletePhone(phone) : email.includes("@");

  async function usesSso(address: string): Promise<boolean> {
    try {
      return (await api.discoverSso(address.toLowerCase())).sso;
    } catch {
      return false;
    }
  }

  async function submitIdentifier() {
    const value = isPhone ? normalizePhone(phone) : email.trim();
    const result = isPhone
      ? await requestPhoneCode(value)
      : await requestCode(value);
    if (result === "sent") {
      setAwaitingCode(true);
    } else if (result === "account_missing") {
      // A first-time teammate has no account until SSO creates it, so don't offer sign-up.
      if (!isPhone && (await usesSso(value))) {
        setRedirecting(true);
        router.push(`/sign-in/sso?email=${encodeURIComponent(value)}`);
        return;
      }
      handOffToSignUp({ channel, value });
      setRedirecting(true);
      router.push("/sign-up");
    }
  }

  function switchChannel(next: AuthChannel) {
    setChannel(next);
    setAwaitingCode(false);
  }

  return (
    <AuthTopShell>
      {awaitingCode ? (
        <div className="flex flex-col gap-1.5 pt-2 pb-1">
          <h1 className="font-display text-2xl font-semibold text-text">
            {tr("Verify your")} {isPhone ? tr("phone number") : tr("email")}
          </h1>
          <p className="text-[15px] text-text-muted">
            {(getTranslationLocale() === "en" && notice) ||
              tr("We sent a 6-digit code to {value}.", {
                value: isPhone ? normalizePhone(phone) : email.trim(),
              })}{" "}
            {tr("Enter it below.")}
          </p>
        </div>
      ) : (
        <p className="pb-2 text-[15px] text-text-muted">
          {tr("Get paid to create. Get campaigns done.")}
        </p>
      )}

      {awaitingCode ? (
        <StepCode
          channel={channel}
          onVerify={(code) =>
            isPhone
              ? signInWithPhoneCode(normalizePhone(phone), code)
              : signInWithCode(email.trim(), code)
          }
          isPending={isPending}
          error={error}
          onResend={() =>
            isPhone
              ? resendPhoneCode(normalizePhone(phone))
              : resend(email.trim())
          }
          onUseDifferentIdentifier={() => setAwaitingCode(false)}
        />
      ) : (
        <>
          <div className="flex flex-col gap-2.5">
            <SocialAuthButtons />
            <AuthChannelSwitch value={channel} onChange={switchChannel} />
          </div>

          <OrDivider label="or" />

          {/* A real form, so pressing Enter in the field sends the code. */}
          <form
            className="contents"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (canContinue && !isPending && !redirecting && remaining <= 0) {
                void submitIdentifier();
              }
            }}
          >
            {isPhone ? (
              <PhoneInput
                value={phone}
                onChange={setPhone}
                error={identifierError}
              />
            ) : (
              <Field
                label={tr("Email")}
                type="email"
                autoComplete="email"
                placeholder="you@email.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                error={identifierError ?? undefined}
              />
            )}

            <Button
              type="submit"
              loading={isPending || redirecting}
              disabled={
                !canContinue || isPending || redirecting || remaining > 0
              }
            >
              {tr("Continue")}
            </Button>
          </form>
          <Link
            href="/sign-in/sso"
            className="self-center p-1 text-center text-sm font-medium text-green-text"
          >
            {tr("Sign in with SSO")}
          </Link>
        </>
      )}

      {!awaitingCode ? (
        <Link
          href="/sign-up"
          aria-label={tr(
            "New here? Creating an account takes 30 seconds. Create an account.",
          )}
          className="self-center p-2 text-center text-xs text-text-muted"
        >
          {tr("New here? Creating an account takes 30 seconds…")}{" "}
          <span className="font-medium text-green-text">
            {tr("Create an account")}
          </span>
        </Link>
      ) : null}
    </AuthTopShell>
  );
}
