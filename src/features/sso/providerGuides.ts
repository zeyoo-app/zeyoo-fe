import type { SsoProtocol, SsoProviderKind } from '@/shared/api';
import { tr } from '@/shared/i18n';

export interface ProviderGuide {
  kind: SsoProviderKind;
  label: string;
  /** Protocols this provider is set up with here; the first is suggested. */
  protocols: SsoProtocol[];
  /** Numbered steps at the provider, per protocol. `{acs}` etc. are shown with copy buttons. */
  steps: Partial<Record<SsoProtocol, string[]>>;
  /** SAML: whether the provider gives a metadata URL or a file to paste. */
  samlMetadata: 'url' | 'xml';
}

/**
 * Guided setup copy for the common identity providers. Labels in the admin consoles
 * move around; keep these to the stable names each vendor documents.
 */
export function providerGuides(): ProviderGuide[] {
  return [
    {
      kind: 'ENTRA_ID',
      label: 'Microsoft Entra ID',
      protocols: ['SAML', 'OIDC'],
      samlMetadata: 'url',
      steps: {
        SAML: [
          tr('In the Microsoft Entra admin center, open Enterprise applications and choose New application, then Create your own application (non-gallery).'),
          tr('Open Single sign-on and choose SAML.'),
          tr('Under Basic SAML Configuration, set Identifier (Entity ID) and Reply URL (Assertion Consumer Service URL) to the values below.'),
          tr('Under Attributes & Claims, keep the email address as the Unique User Identifier (Name ID).'),
          tr('Assign the users or groups who should use Zeyoo.'),
          tr('Copy the App Federation Metadata Url from SAML Certificates and paste it here.'),
        ],
        OIDC: [
          tr('In the Microsoft Entra admin center, open App registrations and choose New registration.'),
          tr('Add a Web redirect URI with the value below.'),
          tr('Under Certificates & secrets, create a client secret.'),
          tr('Paste the issuer https://login.microsoftonline.com/<tenant-id>/v2.0, the Application (client) ID and the secret here.'),
        ],
      },
    },
    {
      kind: 'GOOGLE_WORKSPACE',
      label: 'Google Workspace',
      protocols: ['SAML'],
      samlMetadata: 'xml',
      steps: {
        SAML: [
          tr('In the Google Admin console, go to Apps, then Web and mobile apps, and choose Add custom SAML app.'),
          tr('On the Google Identity Provider details page, choose Download metadata.'),
          tr('Set ACS URL and Entity ID to the values below, and Name ID format to EMAIL with Primary email.'),
          tr('Turn the app on for the organizational units or groups who should use Zeyoo.'),
          tr('Open the metadata file you downloaded in a text editor and paste its contents here.'),
        ],
      },
    },
    {
      kind: 'OKTA',
      label: 'Okta',
      protocols: ['SAML', 'OIDC'],
      samlMetadata: 'url',
      steps: {
        SAML: [
          tr('In the Okta Admin Console, go to Applications and choose Create App Integration, then SAML 2.0.'),
          tr('Set Single sign-on URL and Audience URI (SP Entity ID) to the values below.'),
          tr('Set Name ID format to EmailAddress and Application username to Email.'),
          tr('Assign the people or groups who should use Zeyoo.'),
          tr('On the Sign On tab, copy the Metadata URL and paste it here.'),
        ],
        OIDC: [
          tr('In the Okta Admin Console, choose Create App Integration, then OIDC and Web Application.'),
          tr('Add the sign-in redirect URI below.'),
          tr('Paste your Okta issuer (for example https://your-company.okta.com), the client ID and the client secret here.'),
        ],
      },
    },
    {
      kind: 'OTHER',
      label: tr('Other SAML or OIDC provider'),
      protocols: ['SAML', 'OIDC'],
      samlMetadata: 'url',
      steps: {
        SAML: [
          tr('Create a SAML 2.0 application at your identity provider.'),
          tr('Use the ACS URL and Entity ID below. Send the email address as the Name ID.'),
          tr('Paste the identity provider metadata URL here, or its metadata XML.'),
        ],
        OIDC: [
          tr('Create an OpenID Connect web application at your identity provider.'),
          tr('Use the redirect URI below.'),
          tr('Paste the issuer URL, client ID and client secret here.'),
        ],
      },
    },
  ];
}
