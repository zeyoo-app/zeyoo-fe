"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useApi } from "@/shared/api";
import { routeAfterSignIn, useAuthStore } from "@/shared/auth";
import { tr } from "@/shared/i18n";

import { ssoErrorMessage } from "./messages";
import { takePkceVerifier } from "./pkce";

/**
 * Where the API sends the browser after the company's identity provider. Trades the
 * single-use code (with this tab's PKCE verifier) for a normal Zeyoo session.
 */
export function SsoCallbackScreen() {
  const api = useApi();
  const router = useRouter();
  const persistSession = useAuthStore((state) => state.signIn);
  const [failure, setFailure] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const verifier = takePkceVerifier();
    const error = ssoErrorMessage(params.get("error"));

    (async () => {
      if (error || !code || !verifier) {
        setFailure(error ?? ssoErrorMessage("sso_expired"));
        return;
      }
      try {
        const session = await api.exchangeSso({ code, codeVerifier: verifier });
        persistSession(session);
        router.replace(routeAfterSignIn(session));
      } catch (cause) {
        setFailure(
          cause instanceof Error && cause.message
            ? cause.message
            : ssoErrorMessage("sso_failed"),
        );
      }
    })();
    // Runs once per redirect; the callbacks only close over stable values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="flex min-h-dvh items-center justify-center p-6 text-center text-sm text-text">
      {failure ? (
        <div className="flex max-w-sm flex-col gap-3">
          <p>{failure}</p>
          <Link href="/sign-in/sso" className="font-semibold underline">
            {tr("Try SSO again")}
          </Link>
          <Link href="/sign-in" className="text-text-muted underline">
            {tr("Back to sign in")}
          </Link>
        </div>
      ) : (
        <p>{tr("Signing you in…")}</p>
      )}
    </main>
  );
}
