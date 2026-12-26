"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { AsyncContent, Card, Divider, Switch } from "@/design-system";
import { queryKeys, useApi } from "@/shared/api";
import type { NotificationPreferences } from "@/shared/api";
import { DetailShell } from "@/shared/shell";
import { tr } from "@/shared/i18n";

type PreferenceKey = keyof NotificationPreferences;

const PUSH_ROW: { key: PreferenceKey; title: string; hint: string } = {
  key: "pushEnabled",
  title: "Push notifications",
  hint: "Also send these to your phone, when you use the mobile app.",
};

const EMAIL_ROW: { key: PreferenceKey; title: string; hint: string } = {
  key: "emailEnabled",
  title: "Email notifications",
  hint: "Also send these to your email address.",
};

const PREFERENCE_ROWS: { key: PreferenceKey; title: string; hint: string }[] = [
  {
    key: "submissionUpdates",
    title: "Submission updates",
    hint: "Approvals, rejections, and views on your content.",
  },
  {
    key: "payoutUpdates",
    title: "Payout updates",
    hint: "Earnings released, holds, and withdrawals.",
  },
  {
    key: "campaignInvites",
    title: "Campaign invites",
    hint: "Brands inviting you to a campaign.",
  },
  {
    key: "perkUpdates",
    title: "Perk updates",
    hint: "Joins, deadlines, and vouchers",
  },
  {
    key: "productNews",
    title: "Product news",
    hint: "Occasional news from Zeyoo.",
  },
];

/**
 * What Zeyoo is allowed to notify this reader about. A pushed screen rather than a
 * section of Settings, because both roles reach it from their own profile list.
 */
export function NotificationPreferencesScreen() {
  const api = useApi();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.notificationPreferences,
    queryFn: () => api.getNotificationPreferences(),
  });
  const update = useMutation({
    mutationFn: (prefs: NotificationPreferences) =>
      api.updateNotificationPreferences(prefs),
    onSuccess: (prefs) =>
      queryClient.setQueryData(queryKeys.notificationPreferences, prefs),
  });

  return (
    <DetailShell
      title={tr("Notifications")}
      subtitle={tr("Choose what Zeyoo sends you.")}
    >
      <AsyncContent
        isLoading={query.isLoading}
        isError={query.isError}
        data={query.data}
      >
        {(prefs) => (
          <div className="flex flex-col gap-4">
            <Card className="flex flex-col px-5 py-0">
              <div className="flex items-center justify-between gap-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-[15px] text-text">{tr(PUSH_ROW.title)}</p>
                  <p className="text-xs text-text-muted">{tr(PUSH_ROW.hint)}</p>
                </div>
                <Switch
                  checked={prefs.pushEnabled}
                  onChange={(value) =>
                    update.mutate({ ...prefs, pushEnabled: value })
                  }
                  label={tr(PUSH_ROW.title)}
                />
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-border py-3.5">
                <div className="min-w-0">
                  <p className="text-[15px] text-text">{tr(EMAIL_ROW.title)}</p>
                  <p className="text-xs text-text-muted">{tr(EMAIL_ROW.hint)}</p>
                </div>
                <Switch
                  checked={prefs.emailEnabled}
                  onChange={(value) =>
                    update.mutate({ ...prefs, emailEnabled: value })
                  }
                  label={tr(EMAIL_ROW.title)}
                />
              </div>
            </Card>
            <Card className="flex flex-col px-5 py-0">
              {PREFERENCE_ROWS.map((row, index) => (
                <div key={row.key}>
                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <div className="min-w-0">
                      <p className="text-[15px] text-text">{tr(row.title)}</p>
                      <p className="text-xs text-text-muted">{tr(row.hint)}</p>
                    </div>
                    <Switch
                      checked={prefs[row.key]}
                      onChange={(value) =>
                        update.mutate({ ...prefs, [row.key]: value })
                      }
                      label={tr(row.title)}
                    />
                  </div>
                  {index < PREFERENCE_ROWS.length - 1 ? <Divider /> : null}
                </div>
              ))}
            </Card>
          </div>
        )}
      </AsyncContent>
    </DetailShell>
  );
}
