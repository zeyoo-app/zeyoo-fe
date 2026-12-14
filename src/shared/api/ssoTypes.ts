/** Enterprise single sign-on (SAML/OIDC) for brand organizations. */

export type SsoProtocol = 'SAML' | 'OIDC';
export type SsoProviderKind = 'ENTRA_ID' | 'GOOGLE_WORKSPACE' | 'OKTA' | 'OTHER';
export type SsoOrgRole = 'OWNER' | 'MEMBER';

/** Home-realm discovery for a work email. */
export interface SsoDiscovery {
  sso: boolean;
  enforced: boolean;
}

export interface SsoDomain {
  id: string;
  domain: string;
  verified: boolean;
  verifiedAt: string | null;
  lastCheckedAt: string | null;
  txtRecordName: string;
  txtRecordValue: string;
}

export interface SsoConnection {
  protocol: SsoProtocol;
  providerKind: SsoProviderKind | null;
  samlMetadataUrl: string | null;
  oidcIssuer: string | null;
  oidcClientId: string | null;
  connectedAt: string | null;
}

export interface OrganizationSso {
  /** Zeyoo staff have switched SSO on for this organization. */
  enabled: boolean;
  serverConfigured: boolean;
  enforced: boolean;
  defaultRole: SsoOrgRole;
  connection: SsoConnection | null;
  domains: SsoDomain[];
  serviceProvider: { acsUrl: string; entityId: string; oidcRedirectUrl: string };
}

export interface SaveSsoConnectionInput {
  protocol: SsoProtocol;
  providerKind: SsoProviderKind;
  metadataUrl?: string;
  metadataXml?: string;
  issuer?: string;
  clientId?: string;
  clientSecret?: string;
}
