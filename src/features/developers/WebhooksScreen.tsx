"use client";

import { useState } from "react";
import { Webhook } from "lucide-react";

import {
  AsyncContent,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  MultiChoiceChips,
  SegmentedToggle,
  Switch,
  useConfirm,
  type BadgeTone,
} from "@/design-system";
import type {
  WebhookDelivery,
  WebhookDeliveryStatus,
  WebhookEndpoint,
  WebhookEventName,
} from "@/shared/api";
import { tr } from "@/shared/i18n";
import { DetailShell } from "@/shared/shell";

import { OwnerOnly } from "./ApiKeysScreen";
import { CopyField } from "./CopyField";
import {
  useCreateWebhookEndpoint,
  useDeleteWebhookEndpoint,
  useRetryWebhookDelivery,
  useRotateWebhookSecret,
  useSendWebhookTest,
  useUpdateWebhookEndpoint,
  useWebhookDeliveries,
  useWebhookEndpoints,
} from "./hooks";
import { WEBHOOK_EVENTS, eventLabel, formatDateTime } from "./labels";

/**
 * Settings → API → Webhooks: the URLs Zeyoo posts events to, their signing secrets,
 * and a log of every delivery with its outcome.
 */
export function WebhooksScreen() {
  return (
    <DetailShell
      role="brand"
      title={tr("Webhooks")}
      subtitle={tr("Zeyoo posts events to your server as they happen, signed so you can trust them.")}
    >
      <OwnerOnly>
        <EndpointsSection />
        <DeliveriesSection />
      </OwnerOnly>
    </DetailShell>
  );
}

function EndpointsSection() {
  const endpoints = useWebhookEndpoints();
  const [adding, setAdding] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="font-display text-base font-semibold text-text">{tr("Endpoints")}</p>
        <Button fullWidth={false} size="sm" onClick={() => setAdding(true)}>
          {tr("Add endpoint")}
        </Button>
      </div>
      <AsyncContent isLoading={endpoints.isLoading} isError={endpoints.isError} data={endpoints.data}>
        {(items) =>
          items.length === 0 ? (
            <EmptyState
              icon={<Webhook className="h-6 w-6" />}
              title={tr("No endpoints yet")}
              description={tr("Add an HTTPS URL to receive campaign and submission events.")}
            />
          ) : (
            <Card className="flex min-w-0 flex-col divide-y divide-border px-4 py-0 sm:px-5">
              {items.map((endpoint) => (
                <EndpointRow key={endpoint.id} endpoint={endpoint} onSecret={setSecret} />
              ))}
            </Card>
          )
        }
      </AsyncContent>
      <p className="text-xs text-text-muted">
        {tr(
          "Each delivery carries a Zeyoo-Signature header: t is the time and v1 is an HMAC-SHA256 of the time, a dot and the raw body, keyed with the endpoint's secret. Answer with any 2xx within 10 seconds; failed deliveries are retried with growing gaps for 24 hours.",
        )}
      </p>

      {adding ? (
        <AddEndpointModal
          onClose={() => setAdding(false)}
          onCreated={(value) => {
            setAdding(false);
            setSecret(value);
          }}
        />
      ) : null}
      <Modal open={secret !== null} onClose={() => setSecret(null)} title={tr("Signing secret")}>
        {secret ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-text-muted">
              {tr("Use this secret to check the signature on every delivery. It is shown only now.")}
            </p>
            <CopyField value={secret} label={tr("Signing secret")} />
            <Button onClick={() => setSecret(null)}>{tr("I've saved it")}</Button>
          </div>
        ) : null}
      </Modal>
    </>
  );
}

function EndpointRow({
  endpoint,
  onSecret,
}: {
  endpoint: WebhookEndpoint;
  onSecret: (secret: string) => void;
}) {
  const update = useUpdateWebhookEndpoint();
  const remove = useDeleteWebhookEndpoint();
  const rotate = useRotateWebhookSecret();
  const test = useSendWebhookTest();
  const confirm = useConfirm();
  const enabled = endpoint.disabledAt === null;

  return (
    <div className="flex min-w-0 flex-col gap-3 py-4">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <p dir="ltr" className="min-w-0 break-all text-start font-mono text-[13px] text-text">
          {endpoint.url}
        </p>
        <Switch
          checked={enabled}
          onChange={(checked) => update.mutate({ endpointId: endpoint.id, enabled: checked })}
          label={tr("Send events to this endpoint")}
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {endpoint.events.map((event) => (
          <Badge key={event} tone="accent">
            {eventLabel(event)}
          </Badge>
        ))}
        {!enabled ? <Badge tone="warning">{tr("Paused")}</Badge> : null}
      </div>
      {test.isSuccess ? <p className="text-xs text-green-text">{tr("Test event sent. It appears in the log below.")}</p> : null}
      {test.error || rotate.error ? (
        <p className="text-xs text-danger">{(test.error ?? rotate.error)?.message}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          fullWidth={false}
          disabled={!enabled}
          loading={test.isPending}
          onClick={() => test.mutate(endpoint.id)}
        >
          {tr("Send test event")}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          fullWidth={false}
          loading={rotate.isPending}
          onClick={async () => {
            const ok = await confirm({
              title: tr("Replace the signing secret?"),
              message: tr("Deliveries are signed with the new secret straight away. Update your server first."),
              confirmLabel: tr("Replace secret"),
            });
            if (ok) rotate.mutate(endpoint.id, { onSuccess: (result) => onSecret(result.secret) });
          }}
        >
          {tr("Replace secret")}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          fullWidth={false}
          loading={remove.isPending}
          onClick={async () => {
            const ok = await confirm({
              title: tr("Remove this endpoint?"),
              message: tr("Zeyoo stops sending events to it, and its delivery log is deleted."),
              confirmLabel: tr("Remove"),
              tone: "danger",
            });
            if (ok) remove.mutate(endpoint.id);
          }}
        >
          {tr("Remove")}
        </Button>
      </div>
    </div>
  );
}

function AddEndpointModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (secret: string) => void;
}) {
  const create = useCreateWebhookEndpoint();
  const [url, setUrl] = useState("https://");
  const [events, setEvents] = useState<WebhookEventName[]>([...WEBHOOK_EVENTS]);
  const valid = /^https?:\/\/\S+\.\S+/.test(url.trim()) && events.length > 0;

  return (
    <Modal open onClose={onClose} title={tr("Add endpoint")}>
      <div className="flex flex-col gap-4">
        <Field
          label={tr("Endpoint URL")}
          dir="ltr"
          type="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
        />
        <div className="flex flex-col gap-2">
          <p className="text-[13px] font-medium text-text-muted">{tr("Events to send")}</p>
          <MultiChoiceChips
            choices={WEBHOOK_EVENTS.map((event) => ({ value: event, label: eventLabel(event) }))}
            value={events}
            onChange={setEvents}
            accessibilityLabel={tr("Events to send")}
          />
        </div>
        {create.error ? (
          <p className="text-xs text-danger">
            {create.error instanceof Error ? create.error.message : tr("Could not add the endpoint.")}
          </p>
        ) : null}
        <Button
          loading={create.isPending}
          disabled={!valid || create.isPending}
          onClick={() =>
            create.mutate({ url: url.trim(), events }, { onSuccess: (result) => onCreated(result.secret) })
          }
        >
          {tr("Add endpoint")}
        </Button>
      </div>
    </Modal>
  );
}

type StatusFilter = "ALL" | WebhookDeliveryStatus;

const STATUS_TONE: Record<WebhookDeliveryStatus, BadgeTone> = {
  SUCCEEDED: "success",
  PENDING: "warning",
  FAILED: "danger",
};

function statusLabel(status: WebhookDeliveryStatus): string {
  return status === "SUCCEEDED" ? tr("Delivered") : status === "PENDING" ? tr("Retrying") : tr("Failed");
}

function DeliveriesSection() {
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [page, setPage] = useState(1);
  const deliveries = useWebhookDeliveries({ status: filter === "ALL" ? undefined : filter, page });
  const [open, setOpen] = useState<WebhookDelivery | null>(null);

  return (
    <>
      <p className="mt-2 font-display text-base font-semibold text-text">{tr("Delivery log")}</p>
      <SegmentedToggle
        options={[
          { value: "ALL", label: tr("All") },
          { value: "SUCCEEDED", label: tr("Delivered") },
          { value: "PENDING", label: tr("Retrying") },
          { value: "FAILED", label: tr("Failed") },
        ]}
        value={filter}
        onChange={(value: StatusFilter) => {
          setFilter(value);
          setPage(1);
        }}
        ariaLabel={tr("Filter deliveries")}
      />
      <AsyncContent isLoading={deliveries.isLoading} isError={deliveries.isError} data={deliveries.data}>
        {(result) =>
          result.items.length === 0 ? (
            <EmptyState title={tr("No deliveries yet")} description={tr("Events sent to your endpoints show up here.")} />
          ) : (
            <>
              <Card className="flex min-w-0 flex-col divide-y divide-border px-4 py-0 sm:px-5">
                {result.items.map((delivery) => (
                  <button
                    key={delivery.id}
                    type="button"
                    onClick={() => setOpen(delivery)}
                    className="flex min-w-0 items-center justify-between gap-3 py-3 text-start"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-text">{eventLabel(delivery.eventType)}</span>
                      <span className="block truncate text-xs text-text-muted">
                        {formatDateTime(delivery.createdAt)} ·{" "}
                        {delivery.attempts === 1
                          ? tr("1 attempt")
                          : tr("{count} attempts", { count: delivery.attempts })}
                        {delivery.responseStatus ? ` · HTTP ${delivery.responseStatus}` : ""}
                      </span>
                    </span>
                    <Badge tone={STATUS_TONE[delivery.status]}>{statusLabel(delivery.status)}</Badge>
                  </button>
                ))}
              </Card>
              {result.total > result.pageSize ? (
                <div className="flex justify-between gap-2">
                  <Button variant="secondary" size="sm" fullWidth={false} disabled={page <= 1} onClick={() => setPage(page - 1)}>
                    {tr("Newer")}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    fullWidth={false}
                    disabled={page * result.pageSize >= result.total}
                    onClick={() => setPage(page + 1)}
                  >
                    {tr("Older")}
                  </Button>
                </div>
              ) : null}
            </>
          )
        }
      </AsyncContent>
      {open ? <DeliveryModal delivery={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

function DeliveryModal({ delivery, onClose }: { delivery: WebhookDelivery; onClose: () => void }) {
  const retry = useRetryWebhookDelivery();
  return (
    <Modal open onClose={onClose} title={eventLabel(delivery.eventType)} wide>
      <div className="flex min-w-0 flex-col gap-3 text-sm">
        <div className="flex items-center gap-2">
          <Badge tone={STATUS_TONE[delivery.status]}>{statusLabel(delivery.status)}</Badge>
          <span dir="ltr" className="font-mono text-xs text-text-muted">
            {delivery.eventId}
          </span>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
          <dt className="text-text-muted">{tr("Created")}</dt>
          <dd>{formatDateTime(delivery.createdAt)}</dd>
          <dt className="text-text-muted">{tr("Last attempt")}</dt>
          <dd>{formatDateTime(delivery.lastAttemptAt)}</dd>
          <dt className="text-text-muted">{tr("Attempts")}</dt>
          <dd>{delivery.attempts}</dd>
          {delivery.status === "PENDING" ? (
            <>
              <dt className="text-text-muted">{tr("Next attempt")}</dt>
              <dd>{formatDateTime(delivery.nextAttemptAt)}</dd>
            </>
          ) : null}
          <dt className="text-text-muted">{tr("Response")}</dt>
          <dd>{delivery.responseStatus ? `HTTP ${delivery.responseStatus}` : "—"}</dd>
        </dl>
        {delivery.lastError ? (
          <pre dir="ltr" className="max-h-32 overflow-auto whitespace-pre-wrap rounded-xl bg-surface-raised p-3 text-xs text-danger">
            {delivery.lastError}
          </pre>
        ) : null}
        <p className="text-[13px] font-medium text-text-muted">{tr("Payload")}</p>
        <pre dir="ltr" className="max-h-72 overflow-auto rounded-xl bg-surface-raised p-3 text-start text-xs text-text">
          {JSON.stringify(delivery.payload, null, 2)}
        </pre>
        {delivery.status === "FAILED" ? (
          <Button loading={retry.isPending} onClick={() => retry.mutate(delivery.id, { onSuccess: onClose })}>
            {tr("Send again")}
          </Button>
        ) : null}
      </div>
    </Modal>
  );
}
