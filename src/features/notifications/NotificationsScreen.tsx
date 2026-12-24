"use client";

import Link from "next/link";

import {
  AsyncContent,
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
} from "@/design-system";
import type { AppNotification } from "@/shared/api";

import { useMarkNotificationsRead, useNotifications } from "./hooks";
import { tr } from "@/shared/i18n";
import { dateLocale } from '@/shared/i18n';

export function NotificationsScreen() {
  const query = useNotifications();
  const markRead = useMarkNotificationsRead();
  const hasUnread = (query.data ?? []).some(
    (notification) => !notification.read,
  );

  return (
    <>
      <PageHeader
        title={tr("Notifications")}
        action={
          hasUnread ? (
            <Button
              size="sm"
              variant="secondary"
              fullWidth={false}
              loading={markRead.isPending}
              onClick={() => markRead.mutate()}
            >
              {tr("Mark all read")}
            </Button>
          ) : undefined
        }
      />
      <AsyncContent
        isLoading={query.isLoading}
        isError={query.isError}
        data={query.data}
      >
        {(notifications) =>
          notifications.length === 0 ? (
            <EmptyState title={tr("You're all caught up")} />
          ) : (
            <div className="flex flex-col gap-2">
              {notifications.map((notification) => (
                <NotificationRow
                  key={notification.id}
                  notification={notification}
                />
              ))}
            </div>
          )
        }
      </AsyncContent>
    </>
  );
}

/** A row opens the page the notification is about, when it names one. */
function NotificationRow({ notification }: { notification: AppNotification }) {
  const row = <NotificationCard notification={notification} />;
  return notification.link ? (
    <Link
      href={notification.link}
      className="block rounded-2xl transition-opacity hover:opacity-80"
    >
      {row}
    </Link>
  ) : (
    row
  );
}

function NotificationCard({ notification }: { notification: AppNotification }) {
  return (
    <Card className="flex items-start gap-3 p-4">
      {!notification.read ? (
        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
      ) : (
        <span className="mt-1.5 size-2 shrink-0" />
      )}
      <div className="flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium text-text">{notification.title}</p>
          <span className="text-xs text-text-tertiary">
            {new Date(notification.date).toLocaleDateString(dateLocale())}
          </span>
        </div>
        <p className="mt-0.5 text-sm text-text-muted">{notification.body}</p>
      </div>
      {!notification.read ? <Badge tone="accent">{tr("New")}</Badge> : null}
    </Card>
  );
}
