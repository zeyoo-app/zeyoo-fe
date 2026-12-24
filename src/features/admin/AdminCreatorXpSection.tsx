"use client";

import { useState } from "react";

import { AsyncContent, Button, Card, SelectInput } from "@/design-system";
import type { AdminCreatorXp } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { formatNumber, LEVEL_LABEL, localized, XP_LABEL } from "../gamification/format";
import { useAdminBadges, useAdminCreatorXp, useChangeCreatorBadge } from "../gamification/hooks";
import { DataTable, type Column } from "./DataTable";
import { formatDateTime } from "./format";

const EVENT_COLUMNS: Column<AdminCreatorXp["events"][number]>[] = [
  { header: "When", cell: (event) => formatDateTime(event.earnedAt) },
  { header: "For", cell: (event) => tr(XP_LABEL[event.source]) },
  { header: "Campaign", cell: (event) => event.campaignTitle ?? "—" },
  {
    header: "XP",
    cell: (event) => (
      <span dir="ltr" className="font-numeric">
        {event.points > 0 ? "+" : ""}
        {formatNumber(event.points)}
      </span>
    ),
  },
];

/** A creator's level, the XP ledger behind it, and badges staff can give or take back. */
export function AdminCreatorXpSection({ creatorId }: { creatorId: string }) {
  const query = useAdminCreatorXp(creatorId);
  const badges = useAdminBadges();
  const change = useChangeCreatorBadge();
  const [badgeId, setBadgeId] = useState("");
  const byHand = (badges.data ?? []).filter((badge) => badge.rule === "MANUAL" && badge.active);

  return (
    <AsyncContent isLoading={query.isLoading} isError={query.isError} data={query.data}>
      {(standing) => {
        const held = new Set(standing.badges.map((badge) => badge.id));
        const toGive = byHand.filter((badge) => !held.has(badge.id));
        return (
          <div className="flex flex-col gap-4">
            <Card className="flex flex-col gap-4 p-4">
              <p className="text-sm text-text">
                {tr("{level} · {xp} XP · {weeks}-week streak", {
                  level: tr(LEVEL_LABEL[standing.level]),
                  xp: formatNumber(standing.xp),
                  weeks: formatNumber(standing.streakWeeks),
                })}
              </p>
              {standing.badges.length > 0 ? (
                <ul className="flex flex-col gap-2">
                  {standing.badges.map((badge) => (
                    <li key={badge.id} className="flex items-center justify-between gap-3 text-sm text-text">
                      {localized(badge.nameEn, badge.nameAr)}
                      {byHand.some((item) => item.id === badge.id) ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          fullWidth={false}
                          disabled={change.isPending}
                          onClick={() => change.mutate({ badgeId: badge.id, creatorId, give: false })}
                        >
                          {tr("Take back")}
                        </Button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-text-muted">{tr("No badges yet.")}</p>
              )}
              {toGive.length > 0 ? (
                <div className="flex flex-wrap items-end gap-3">
                  <SelectInput
                    label={tr("Give a badge")}
                    className="min-w-52"
                    options={[
                      { value: "", label: tr("Choose a badge") },
                      ...toGive.map((badge) => ({ value: badge.id, label: localized(badge.nameEn, badge.nameAr) })),
                    ]}
                    value={badgeId}
                    onChange={setBadgeId}
                  />
                  <Button
                    fullWidth={false}
                    disabled={!badgeId || change.isPending}
                    onClick={() =>
                      change.mutate({ badgeId, creatorId, give: true }, { onSuccess: () => setBadgeId("") })
                    }
                  >
                    {tr("Give")}
                  </Button>
                </div>
              ) : null}
              {change.error instanceof Error ? <p className="text-xs text-danger">{change.error.message}</p> : null}
            </Card>
            <DataTable
              columns={EVENT_COLUMNS}
              rows={standing.events}
              rowKey={(event) => event.id}
              emptyTitle={tr("No XP yet")}
            />
          </div>
        );
      }}
    </AsyncContent>
  );
}
