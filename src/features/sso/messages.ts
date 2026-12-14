import { tr } from '@/shared/i18n';

/** People-facing text for the error codes the API appends to the SSO redirect. */
export function ssoErrorMessage(code: string | null): string | null {
  switch (code) {
    case null:
    case '':
      return null;
    case 'sso_expired':
      return tr('That sign-in took too long or was already used. Please try again.');
    case 'sso_domain_mismatch':
      return tr("Your company's sign-in returned an email outside its verified domains. Ask your IT admin to check the SSO setup.");
    case 'sso_creator_account':
      return tr('This email belongs to a creator account. Sign in with your email code instead.');
    case 'sso_account_suspended':
      return tr('This account is suspended.');
    default:
      return tr('Single sign-on could not be completed. Please try again or contact your IT admin.');
  }
}
