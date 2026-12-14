"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

import {
  AsyncContent,
  Badge,
  Button,
  Card,
  ChoiceChips,
  Field,
  SegmentedToggle,
  Switch,
  Textarea,
  useConfirm,
} from "@/design-system";
import type {
  OrganizationSso,
  SsoProtocol,
  SsoProviderKind,
  SsoOrgRole,
} from "@/shared/api";
import { DetailShell } from "@/shared/shell";
import { tr } from "@/shared/i18n";

import {
  useAddSsoDomain,
  useOrganizationSso,
  useRemoveSsoConnection,
  useRemoveSsoDomain,
  useSaveSsoConnection,
  useUpdateSsoPolicy,
  useVerifySsoDomain,
} from "./hooks";
import { providerGuides } from "./providerGuides";

function errorText(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

/**
 * Organization Settings -> Single sign-on (owners). Three steps: verify the company's
 * email domain, connect its identity provider, then choose who joins and whether SSO
 * is required.
 */
export function OrganizationSsoScreen() {
  const sso = useOrganizationSso();

  return (
    <DetailShell
      role="brand"
      title={tr("Single sign-on")}
      subtitle={tr("Let your team sign in with your company account.")}
    >
      {sso.isError ? (
        <Card>
          <p className="text-sm text-text-muted">
            {errorText(
              sso.error,
              tr("Only an organization owner can manage single sign-on."),
            )}
          </p>
        </Card>
      ) : (
        <AsyncContent isLoading={sso.isLoading} isError={false} data={sso.data}>
          {(data) =>
            !data.enabled || !data.serverConfigured ? (
              <NotAvailable />
            ) : (
              <div className="flex flex-col gap-4">
                <DomainsCard data={data} />
                <ConnectionCard data={data} />
                <PolicyCard data={data} />
              </div>
            )
          }
        </AsyncContent>
      )}
    </DetailShell>
  );
}

function NotAvailable() {
  return (
    <Card className="flex flex-col gap-2">
      <p className="font-display text-base font-semibold text-text">
        {tr("Single sign-on is not turned on for your organization")}
      </p>
      <p className="text-sm text-text-muted">
        {tr(
          "SSO with Microsoft Entra ID, Google Workspace, Okta or any SAML or OIDC provider is part of the Enterprise plan. Contact Zeyoo support to turn it on.",
        )}
      </p>
    </Card>
  );
}

function StepTitle({ step, title, done }: { step: number; title: string; done: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="font-display text-base font-semibold text-text">
        {tr("Step {step}", { step })} · {title}
      </p>
      {done ? <Badge tone="success">{tr("Done")}</Badge> : null}
    </div>
  );
}

function CopyValue({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="text-xs text-text-muted">{label}</p>
      <div className="flex min-w-0 items-center gap-2 rounded-lg bg-surface-hover px-3 py-2">
        <code dir="ltr" className="min-w-0 flex-1 truncate text-xs text-text">
          {value}
        </code>
        <button
          type="button"
          aria-label={tr("Copy {label}", { label })}
          className="shrink-0 text-text-muted hover:text-text"
          onClick={() => {
            void navigator.clipboard.writeText(value).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            });
          }}
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
        </button>
      </div>
    </div>
  );
}

function DomainsCard({ data }: { data: OrganizationSso }) {
  const add = useAddSsoDomain();
  const verify = useVerifySsoDomain();
  const remove = useRemoveSsoDomain();
  const confirm = useConfirm();
  const [domain, setDomain] = useState("");
  const anyVerified = data.domains.some((item) => item.verified);
  const error = add.error ?? verify.error ?? remove.error;

  return (
    <Card className="flex min-w-0 flex-col gap-4">
      <StepTitle step={1} title={tr("Verify your email domain")} done={anyVerified} />
      <p className="text-sm text-text-muted">
        {tr(
          "Add the domain your team's emails use, then publish the TXT record at your DNS provider. DNS changes can take a few minutes to show.",
        )}
      </p>

      {data.domains.map((item) => (
        <div key={item.id} className="flex min-w-0 flex-col gap-3 rounded-xl border border-border p-3">
          <div className="flex items-center justify-between gap-2">
            <p dir="ltr" className="truncate font-medium text-text">
              {item.domain}
            </p>
            <Badge tone={item.verified ? "success" : "warning"}>
              {item.verified ? tr("Verified") : tr("Not verified")}
            </Badge>
          </div>
          {!item.verified ? (
            <>
              <CopyValue label={tr("TXT record name (host)")} value={item.txtRecordName} />
              <CopyValue label={tr("TXT record value")} value={item.txtRecordValue} />
              {item.lastCheckedAt ? (
                <p className="text-xs text-text-muted">
                  {tr("We could not find the record yet. Check it is published, then try again.")}
                </p>
              ) : null}
            </>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {!item.verified ? (
              <Button
                size="sm"
                fullWidth={false}
                loading={verify.isPending && verify.variables === item.id}
                disabled={verify.isPending}
                onClick={() => verify.mutate(item.id)}
              >
                {tr("Check now")}
              </Button>
            ) : null}
            <Button
              size="sm"
              variant="ghost"
              fullWidth={false}
              disabled={remove.isPending}
              onClick={async () => {
                const ok = await confirm({
                  title: tr("Remove {domain}?", { domain: item.domain }),
                  message: tr(
                    "People on this domain will no longer be sent to your identity provider.",
                  ),
                  confirmLabel: tr("Remove"),
                  tone: "danger",
                });
                if (ok) remove.mutate(item.id);
              }}
            >
              {tr("Remove")}
            </Button>
          </div>
        </div>
      ))}

      <form
        className="flex flex-col gap-2 sm:flex-row sm:items-start"
        onSubmit={(event) => {
          event.preventDefault();
          if (!domain.trim()) return;
          add.mutate(domain.trim(), { onSuccess: () => setDomain("") });
        }}
      >
        <div className="min-w-0 flex-1">
          <Field
            dir="ltr"
            placeholder="acme.com"
            value={domain}
            onChange={(event) => setDomain(event.target.value)}
            aria-label={tr("Domain")}
          />
        </div>
        <Button
          type="submit"
          variant="secondary"
          fullWidth={false}
          loading={add.isPending}
          disabled={!domain.trim() || add.isPending}
        >
          {tr("Add domain")}
        </Button>
      </form>
      {error ? (
        <p className="text-xs text-danger">{errorText(error, tr("Something went wrong. Please try again."))}</p>
      ) : null}
    </Card>
  );
}

function ConnectionCard({ data }: { data: OrganizationSso }) {
  const remove = useRemoveSsoConnection();
  const confirm = useConfirm();
  const [editing, setEditing] = useState(data.connection === null);
  const guides = providerGuides();
  const connected = data.connection;

  if (connected && !editing) {
    const label = guides.find((guide) => guide.kind === connected.providerKind)?.label ?? connected.protocol;
    return (
      <Card className="flex min-w-0 flex-col gap-3">
        <StepTitle step={2} title={tr("Connect your identity provider")} done />
        <p className="text-sm text-text">
          {tr("Connected to {provider} with {protocol}.", { provider: label, protocol: connected.protocol })}
        </p>
        {connected.samlMetadataUrl ? (
          <p dir="ltr" className="truncate text-xs text-text-muted">{connected.samlMetadataUrl}</p>
        ) : null}
        {connected.oidcIssuer ? (
          <p dir="ltr" className="truncate text-xs text-text-muted">{connected.oidcIssuer}</p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" fullWidth={false} onClick={() => setEditing(true)}>
            {tr("Replace")}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            fullWidth={false}
            loading={remove.isPending}
            onClick={async () => {
              const ok = await confirm({
                title: tr("Disconnect your identity provider?"),
                message: tr("SSO sign-in stops working and SSO is no longer required."),
                confirmLabel: tr("Disconnect"),
                tone: "danger",
              });
              if (ok) remove.mutate(undefined);
            }}
          >
            {tr("Disconnect")}
          </Button>
        </div>
        {remove.error ? <p className="text-xs text-danger">{errorText(remove.error, "")}</p> : null}
      </Card>
    );
  }

  return (
    <ConnectionForm
      data={data}
      onDone={() => setEditing(false)}
      onCancel={connected ? () => setEditing(false) : undefined}
    />
  );
}

function ConnectionForm({
  data,
  onDone,
  onCancel,
}: {
  data: OrganizationSso;
  onDone: () => void;
  onCancel?: () => void;
}) {
  const save = useSaveSsoConnection();
  const guides = providerGuides();
  const [kind, setKind] = useState<SsoProviderKind>(data.connection?.providerKind ?? "ENTRA_ID");
  const guide = guides.find((item) => item.kind === kind) ?? guides[0];
  const [protocolChoice, setProtocol] = useState<SsoProtocol>(data.connection?.protocol ?? "SAML");
  const protocol = guide.protocols.includes(protocolChoice) ? protocolChoice : guide.protocols[0];
  const [metadataUrl, setMetadataUrl] = useState("");
  const [metadataXml, setMetadataXml] = useState("");
  const [issuer, setIssuer] = useState("");
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const usesXml = protocol === "SAML" && guide.samlMetadata === "xml";
  const [pasteXml, setPasteXml] = useState(false);
  const xml = usesXml || pasteXml;

  const ready =
    protocol === "SAML"
      ? xml
        ? metadataXml.trim().length > 50
        : /^https?:\/\//.test(metadataUrl.trim())
      : /^https?:\/\//.test(issuer.trim()) && clientId.trim() !== "" && clientSecret !== "";

  function submit() {
    save.mutate(
      protocol === "SAML"
        ? {
            protocol,
            providerKind: kind,
            ...(xml ? { metadataXml: metadataXml.trim() } : { metadataUrl: metadataUrl.trim() }),
          }
        : { protocol, providerKind: kind, issuer: issuer.trim(), clientId: clientId.trim(), clientSecret },
      { onSuccess: onDone },
    );
  }

  return (
    <Card className="flex min-w-0 flex-col gap-4">
      <StepTitle step={2} title={tr("Connect your identity provider")} done={false} />
      <ChoiceChips
        choices={guides.map((item) => ({ value: item.kind, label: item.label }))}
        value={kind}
        onChange={setKind}
        accessibilityLabel={tr("Identity provider")}
      />
      {guide.protocols.length > 1 ? (
        <div className="max-w-xs">
          <SegmentedToggle
            options={guide.protocols.map((value) => ({ value, label: value }))}
            value={protocol}
            onChange={setProtocol}
            ariaLabel={tr("Protocol")}
          />
        </div>
      ) : null}

      <ol className="flex list-decimal flex-col gap-1.5 ps-5 text-sm text-text">
        {(guide.steps[protocol] ?? []).map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      {protocol === "SAML" ? (
        <>
          <CopyValue label={tr("ACS URL (Reply URL)")} value={data.serviceProvider.acsUrl} />
          <CopyValue label={tr("Entity ID (Audience)")} value={data.serviceProvider.entityId} />
        </>
      ) : (
        <CopyValue label={tr("Redirect URI")} value={data.serviceProvider.oidcRedirectUrl} />
      )}

      {protocol === "SAML" ? (
        xml ? (
          <Textarea
            dir="ltr"
            label={tr("Identity provider metadata (XML)")}
            rows={6}
            placeholder='<?xml version="1.0"?><md:EntityDescriptor …'
            value={metadataXml}
            onChange={(event) => setMetadataXml(event.target.value)}
          />
        ) : (
          <Field
            dir="ltr"
            label={tr("Identity provider metadata URL")}
            placeholder="https://…/metadata"
            value={metadataUrl}
            onChange={(event) => setMetadataUrl(event.target.value)}
          />
        )
      ) : (
        <>
          <Field
            dir="ltr"
            label={tr("Issuer URL")}
            placeholder="https://login.microsoftonline.com/…/v2.0"
            value={issuer}
            onChange={(event) => setIssuer(event.target.value)}
          />
          <Field dir="ltr" label={tr("Client ID")} value={clientId} onChange={(event) => setClientId(event.target.value)} />
          <Field
            dir="ltr"
            type="password"
            autoComplete="off"
            label={tr("Client secret")}
            value={clientSecret}
            onChange={(event) => setClientSecret(event.target.value)}
          />
        </>
      )}
      {protocol === "SAML" && !usesXml ? (
        <button
          type="button"
          className="self-start text-xs font-medium text-green-text"
          onClick={() => setPasteXml((value) => !value)}
        >
          {pasteXml ? tr("Use a metadata URL instead") : tr("Paste metadata XML instead")}
        </button>
      ) : null}

      {save.error ? (
        <p className="text-xs text-danger">{errorText(save.error, tr("Could not save. Check the details and try again."))}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button fullWidth={false} loading={save.isPending} disabled={!ready || save.isPending} onClick={submit}>
          {tr("Save connection")}
        </Button>
        {onCancel ? (
          <Button variant="ghost" fullWidth={false} onClick={onCancel}>
            {tr("Cancel")}
          </Button>
        ) : null}
      </div>
    </Card>
  );
}

const ROLE_OPTIONS: { value: SsoOrgRole; label: string }[] = [
  { value: "MEMBER", label: "Member" },
  { value: "OWNER", label: "Owner" },
];

function PolicyCard({ data }: { data: OrganizationSso }) {
  const update = useUpdateSsoPolicy();
  const confirm = useConfirm();
  const canEnforce = data.connection !== null && data.domains.some((item) => item.verified);

  return (
    <Card className="flex min-w-0 flex-col gap-4">
      <StepTitle step={3} title={tr("Choose how people join")} done={false} />
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-text">{tr("Role for people joining through SSO")}</p>
        <div className="max-w-xs">
          <SegmentedToggle
            options={ROLE_OPTIONS.map((option) => ({ ...option, label: tr(option.label) }))}
            value={data.defaultRole}
            onChange={(defaultRole) => update.mutate({ defaultRole })}
            ariaLabel={tr("Default role")}
          />
        </div>
        <p className="text-xs text-text-muted">
          {tr("The first time someone signs in with SSO, their account is created and joins your organization with this role.")}
        </p>
      </div>

      <div className="flex items-start justify-between gap-4 border-t border-border pt-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-text">{tr("Require SSO")}</p>
          <p className="text-xs text-text-muted">
            {tr(
              "People on your verified domains can only sign in with SSO: email codes, phone codes and Google or Apple sign-in are turned off for them. Owners can still sign in with an email code, in case your provider has a problem.",
            )}
          </p>
          {!canEnforce ? (
            <p className="mt-1 text-xs text-warning">
              {tr("Verify a domain and connect your provider first.")}
            </p>
          ) : null}
        </div>
        <Switch
          checked={data.enforced}
          label={tr("Require SSO")}
          onChange={async (enforced) => {
            if (!canEnforce && enforced) return;
            if (enforced) {
              const ok = await confirm({
                title: tr("Require SSO for your team?"),
                message: tr("Test SSO sign-in with one teammate before turning this on."),
                confirmLabel: tr("Require SSO"),
              });
              if (!ok) return;
            }
            update.mutate({ enforced });
          }}
        />
      </div>
      {update.error ? (
        <p className="text-xs text-danger">{errorText(update.error, tr("Something went wrong. Please try again."))}</p>
      ) : null}
    </Card>
  );
}
