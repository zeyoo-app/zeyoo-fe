"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, KeyRound, Webhook } from "lucide-react";

import {
  AsyncContent,
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  Field,
  ListRow,
  Modal,
  cn,
  useConfirm,
} from "@/design-system";
import { useApi, type ApiAccessOverview, type ApiKeyItem, type ApiScopeName } from "@/shared/api";
import { useAuthStore } from "@/shared/auth";
import { tr } from "@/shared/i18n";
import { DetailShell } from "@/shared/shell";

import { useBrandProfile } from "../profile/hooks";
import { CopyField } from "./CopyField";
import { useApiAccess, useApiKeys, useCreateApiKey, useRevokeApiKey } from "./hooks";
import { formatDateTime, scopeLabel } from "./labels";

/**
 * Settings → API: the organization's Open API keys. Owners create keys (each shown
 * once), see when each was last used, and revoke them.
 */
export function ApiKeysScreen() {
  const router = useRouter();
  const api = useApi();
  return (
    <DetailShell
      role="brand"
      title={tr("API")}
      subtitle={tr("Connect your own tools to Zeyoo with API keys and webhooks.")}
    >
      <OwnerOnly>
        <Card className="flex min-w-0 flex-col px-4 py-0 sm:px-5">
          <ListRow
            title={tr("Webhooks")}
            subtitle={tr("Get events pushed to your server, and see every delivery")}
            leading={<RowIcon icon={<Webhook className="h-5 w-5" />} />}
            onPress={() => router.push("/brand/api/webhooks")}
          />
          <Divider />
          <ListRow
            title={tr("API reference")}
            subtitle={tr("Endpoints, scopes, limits and signature checks")}
            leading={<RowIcon icon={<BookOpen className="h-5 w-5" />} />}
            onPress={() => window.open(api.openApiDocsUrl(), "_blank", "noopener")}
          />
        </Card>
        <KeysSection />
      </OwnerOnly>
    </DetailShell>
  );
}

function RowIcon({ icon }: { icon: ReactNode }) {
  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-raised text-text-muted">
      {icon}
    </span>
  );
}

/** API keys and webhooks are managed by an owner of the organization. */
export function OwnerOnly({ children }: { children: ReactNode }) {
  const profile = useBrandProfile();
  const userId = useAuthStore((state) => state.session?.userId);
  return (
    <AsyncContent isLoading={profile.isLoading} isError={profile.isError} data={profile.data}>
      {(data) =>
        data.teamMembers.some((member) => member.userId === userId && member.role === "Owner") ? (
          <div className="flex flex-col gap-4">{children}</div>
        ) : (
          <EmptyState
            title={tr("Owners only")}
            description={tr("Ask an owner of your organization to manage API keys and webhooks.")}
          />
        )
      }
    </AsyncContent>
  );
}

function KeysSection() {
  const access = useApiAccess();
  const keys = useApiKeys();
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<{ name: string; plaintext: string } | null>(null);

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-base font-semibold text-text">{tr("API keys")}</p>
          {access.data ? (
            <p className="text-xs text-text-muted">
              {tr("{count} requests a minute per key.", { count: access.data.requestsPerMinute })}
            </p>
          ) : null}
        </div>
        <Button fullWidth={false} size="sm" onClick={() => setCreating(true)}>
          {tr("Create key")}
        </Button>
      </div>

      <AsyncContent isLoading={keys.isLoading} isError={keys.isError} data={keys.data}>
        {(items) =>
          items.length === 0 ? (
            <EmptyState
              icon={<KeyRound className="h-6 w-6" />}
              title={tr("No API keys yet")}
              description={tr("Create a key to call the Zeyoo API from your own systems.")}
            />
          ) : (
            <Card className="flex min-w-0 flex-col divide-y divide-border px-4 py-0 sm:px-5">
              {items.map((key) => (
                <KeyRow key={key.id} apiKey={key} />
              ))}
            </Card>
          )
        }
      </AsyncContent>

      {access.data && !access.data.writeAccess ? (
        <p className="text-xs text-text-muted">
          {tr(
            "Your keys can read data. Creating campaigns and reviewing submissions through the API needs write access: contact Zeyoo to turn it on.",
          )}
        </p>
      ) : null}

      {creating && access.data ? (
        <CreateKeyModal
          access={access.data}
          onClose={() => setCreating(false)}
          onCreated={(name, plaintext) => {
            setCreating(false);
            setCreated({ name, plaintext });
          }}
        />
      ) : null}

      <Modal open={created !== null} onClose={() => setCreated(null)} title={tr("Copy your new key")}>
        {created ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-text-muted">
              {tr("This is the only time the key for {name} is shown. Store it somewhere safe, such as a secrets manager.", {
                name: created.name,
              })}
            </p>
            <CopyField value={created.plaintext} label={tr("API key")} />
            <p className="text-xs text-text-muted">
              {tr("Send it as the header Authorization: Bearer followed by the key.")}
            </p>
            <Button onClick={() => setCreated(null)}>{tr("I've saved it")}</Button>
          </div>
        ) : null}
      </Modal>
    </>
  );
}

function KeyRow({ apiKey }: { apiKey: ApiKeyItem }) {
  const revoke = useRevokeApiKey();
  const confirm = useConfirm();
  const revoked = apiKey.revokedAt !== null;
  return (
    <div className={cn("flex min-w-0 flex-col gap-2 py-4", revoked && "opacity-60")}>
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium text-text">{apiKey.name}</p>
          <p dir="ltr" className="truncate text-start font-mono text-xs text-text-muted">
            {apiKey.prefix}_••••
          </p>
        </div>
        {revoked ? (
          <Badge tone="danger">{tr("Revoked")}</Badge>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            fullWidth={false}
            loading={revoke.isPending}
            onClick={async () => {
              const ok = await confirm({
                title: tr("Revoke {name}?", { name: apiKey.name }),
                message: tr("Anything using this key stops working straight away. This cannot be undone."),
                confirmLabel: tr("Revoke"),
                tone: "danger",
              });
              if (ok) revoke.mutate(apiKey.id);
            }}
          >
            {tr("Revoke")}
          </Button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {apiKey.scopes.map((scope) => (
          <Badge key={scope} tone="neutral" dir="ltr">
            {scope}
          </Badge>
        ))}
      </div>
      <p className="text-xs text-text-tertiary">
        {tr("Created {created} · Last used {used}", {
          created: formatDateTime(apiKey.createdAt),
          used: apiKey.lastUsedAt ? formatDateTime(apiKey.lastUsedAt) : tr("never"),
        })}
      </p>
    </div>
  );
}

function CreateKeyModal({
  access,
  onClose,
  onCreated,
}: {
  access: ApiAccessOverview;
  onClose: () => void;
  onCreated: (name: string, plaintext: string) => void;
}) {
  const create = useCreateApiKey();
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<ApiScopeName[]>(["campaigns:read"]);
  const toggle = (scope: ApiScopeName) =>
    setScopes((current) =>
      current.includes(scope) ? current.filter((item) => item !== scope) : [...current, scope],
    );
  const valid = name.trim().length >= 2 && scopes.length > 0;

  return (
    <Modal open onClose={onClose} title={tr("Create API key")}>
      <div className="flex flex-col gap-4">
        <Field
          label={tr("Name")}
          placeholder={tr("e.g. Reporting dashboard")}
          value={name}
          maxLength={80}
          onChange={(event) => setName(event.target.value)}
        />
        <div className="flex flex-col gap-2">
          <p className="text-[13px] font-medium text-text-muted">{tr("What this key can do")}</p>
          {access.scopes.map(({ scope, available, requiresWriteAccess }) => {
            const label = scopeLabel(scope);
            return (
              <label
                key={scope}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3",
                  !available && "cursor-not-allowed opacity-50",
                )}
              >
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 accent-[var(--color-primary)]"
                  checked={scopes.includes(scope)}
                  disabled={!available}
                  onChange={() => toggle(scope)}
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-text">{label.title}</span>
                  <span className="block text-xs text-text-muted">{label.description}</span>
                  {requiresWriteAccess && !available ? (
                    <span className="mt-1 block text-xs text-warning">{tr("Needs write access from Zeyoo")}</span>
                  ) : null}
                </span>
              </label>
            );
          })}
        </div>
        {create.error ? (
          <p className="text-xs text-danger">
            {create.error instanceof Error ? create.error.message : tr("Could not create the key.")}
          </p>
        ) : null}
        <Button
          loading={create.isPending}
          disabled={!valid || create.isPending}
          onClick={() =>
            create.mutate(
              { name: name.trim(), scopes },
              { onSuccess: (result) => onCreated(result.apiKey.name, result.plaintext) },
            )
          }
        >
          {tr("Create key")}
        </Button>
      </div>
    </Modal>
  );
}
