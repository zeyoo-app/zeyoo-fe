"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { Button, Field } from "@/design-system";
import { AuthTopShell } from "@/features/auth/AuthShell";
import { useApi } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { ssoErrorMessage } from "./messages";
import { createPkceChallenge } from "./pkce";

/** Where the API sends the browser back with the single-use code. */
export const SSO_CALLBACK_PATH = "/sso/callback";

/**
 * "Sign in with SSO": the person types their work email, we find their company from
 * its domain and send the browser to the company's sign-in page.
 */
export function SsoSignInScreen() {
  const api = useApi();
  const [email, setEmail] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Prefill from ?email= (the sign-in screen links here when SSO is required) and
  // show an error the callback page sent back.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const prefill = params.get("email");
    // Reading the URL once on load; there is nothing to subscribe to.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (prefill) setEmail(prefill);
    const failure = ssoErrorMessage(params.get("error"));
    if (failure) setError(failure);
  }, []);

  const valid = /^\S+@\S+\.\S+$/.test(email.trim());

  async function submit() {
    setIsPending(true);
    setError(null);
    try {
      const address = email.trim().toLowerCase();
      const discovery = await api.discoverSso(address);
      if (!discovery.sso) {
        setError(
          tr(
            "Single sign-on is not set up for this email's company. Sign in with your email code instead.",
          ),
        );
        setIsPending(false);
        return;
      }
      const { authorizeUrl } = await api.startSso({
        email: address,
        redirectUri: `${window.location.origin}${SSO_CALLBACK_PATH}`,
        codeChallenge: await createPkceChallenge(),
      });
      window.location.assign(authorizeUrl);
    } catch (cause) {
      setError(
        cause instanceof Error && cause.message
          ? cause.message
          : tr("Could not start single sign-on. Please try again."),
      );
      setIsPending(false);
    }
  }

  return (
    <AuthTopShell>
      <div className="flex flex-col gap-1.5 pt-2 pb-1">
        <h1 className="font-display text-2xl font-semibold text-text">
          {tr("Sign in with SSO")}
        </h1>
        <p className="text-[15px] text-text-muted">
          {tr(
            "Use your work email. We'll send you to your company's sign-in page.",
          )}
        </p>
      </div>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid && !isPending) void submit();
        }}
      >
        <Field
          label={tr("Work email")}
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={error ?? undefined}
        />
        <Button type="submit" loading={isPending} disabled={!valid || isPending}>
          {tr("Continue")}
        </Button>
      </form>
      <Link
        href="/sign-in"
        className="self-center p-2 text-center text-xs text-text-muted"
      >
        {tr("Back to sign in")}
      </Link>
    </AuthTopShell>
  );
}
