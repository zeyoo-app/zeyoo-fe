'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { API_ERROR, errorCodeOf, useApi } from '@/shared/api';
import type { OAuthProvider, Role, SignInIntent } from '@/shared/api';
import { routeAfterSignIn, useAuthStore } from '@/shared/auth';

import { acquireIdToken, startGoogleSignIn } from './socialAuth';
import { tr } from '@/shared/i18n/translate';

/** The backend's own message when it has one, so users see what actually went wrong. */
function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** How a code request ended; `account_missing` lets sign-in send the person to sign-up. */
export type SendResult = 'sent' | 'account_missing' | 'failed';

/**
 * Drives passwordless sign-in and sign-up through an emailed or texted one-time
 * code. Sign-up creates the account once the code is verified; sign-in never does,
 * and an unknown address comes back as `accountMissing` so the screen can offer to
 * create one. Routing follows the resulting session, so a new account lands on
 * onboarding and a returning one goes straight in.
 */
export function useSignIn({ navigate = true, intent }: { navigate?: boolean; intent?: SignInIntent } = {}) {
  const api = useApi();
  const router = useRouter();
  const persistSession = useAuthStore((state) => state.signIn);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [accountMissing, setAccountMissing] = useState(false);
  // The person's company requires SSO: the screen offers "Sign in with SSO" instead.
  const [ssoRequired, setSsoRequired] = useState(false);

  async function send(request: () => Promise<{ message: string }>, fallback: string): Promise<SendResult> {
    setIsPending(true);
    setError(null);
    setAccountMissing(false);
    setSsoRequired(false);
    try {
      setNotice((await request()).message);
      return 'sent';
    } catch (cause) {
      setSsoRequired(errorCodeOf(cause) === API_ERROR.ssoRequired);
      const missing = errorCodeOf(cause) === API_ERROR.accountNotFound;
      setAccountMissing(missing);
      setError(messageOf(cause, fallback));
      return missing ? 'account_missing' : 'failed';
    } finally {
      setIsPending(false);
    }
  }

  async function verify(exchange: () => ReturnType<typeof api.verifyEmailCode>) {
    setIsPending(true);
    setError(null);
    setAccountMissing(false);
    try {
      const session = await exchange();
      persistSession(session);
      if (navigate) router.replace(routeAfterSignIn(session));
      return session;
    } catch (cause) {
      setAccountMissing(errorCodeOf(cause) === API_ERROR.accountNotFound);
      setSsoRequired(errorCodeOf(cause) === API_ERROR.ssoRequired);
      setError(messageOf(cause, tr("That code is invalid or has expired. Check it and try again.")));
      return null;
    } finally {
      setIsPending(false);
    }
  }

  const requestCode = (email: string) =>
    send(() => api.requestEmailCode({ email, intent }), tr("Could not send a code to that email. Please try again."));
  const requestPhoneCode = (phone: string) =>
    send(() => api.requestPhoneCode({ phone, intent }), tr("Could not send a code to that number. Please try again."));
  const signInWithCode = (email: string, code: string, role?: Role) =>
    verify(() => api.verifyEmailCode({ email, code, role }));
  const signInWithPhoneCode = (phone: string, code: string, role?: Role) =>
    verify(() => api.verifyPhoneCode({ phone, code, role }));

  return {
    requestCode,
    resend: requestCode,
    signInWithCode,
    requestPhoneCode,
    resendPhoneCode: requestPhoneCode,
    signInWithPhoneCode,
    isPending,
    error,
    notice,
    accountMissing,
    ssoRequired,
  };
}

export function useOAuthSignIn() {
  const api = useApi();
  const router = useRouter();
  const persistSession = useAuthStore((state) => state.signIn);
  const [pendingProvider, setPendingProvider] = useState<OAuthProvider | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signInWith(provider: OAuthProvider, role?: Role) {
    setPendingProvider(provider);
    setError(null);
    try {
      if (provider === 'google') {
        // Full-page redirect; the session is completed on /google-callback.
        startGoogleSignIn(role);
        return;
      }
      const idToken = await acquireIdToken(provider);
      const session = await api.oauthSignIn({ provider, idToken, role });
      persistSession(session);
      router.replace(routeAfterSignIn(session));
    } catch (cause) {
      setError(
        errorCodeOf(cause) === API_ERROR.ssoRequired
          ? messageOf(cause, tr("Your company requires you to sign in with SSO."))
          : tr("Could not sign in with {Google}. Please try again.", { Google: provider === 'apple' ? 'Apple' : 'Google' }),
      );
    } finally {
      setPendingProvider(null);
    }
  }

  return { signInWith, pendingProvider, error };
}
