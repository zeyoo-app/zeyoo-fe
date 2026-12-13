/**
 * PKCE for the hand-off between the SSO redirect and this browser: the verifier never
 * leaves the tab (sessionStorage), so a code read from the URL by anyone else is useless.
 */
const STORAGE_KEY = 'zeyoo.sso.verifier';

function base64Url(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Creates and remembers a verifier; returns the S256 challenge to send to the API. */
export async function createPkceChallenge(): Promise<string> {
  const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
  sessionStorage.setItem(STORAGE_KEY, verifier);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base64Url(new Uint8Array(digest));
}

/** Returns the remembered verifier once, then forgets it. */
export function takePkceVerifier(): string | null {
  const verifier = sessionStorage.getItem(STORAGE_KEY);
  sessionStorage.removeItem(STORAGE_KEY);
  return verifier;
}
