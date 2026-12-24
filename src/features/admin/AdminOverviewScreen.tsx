"use client";

import Link from "next/link";

import { AsyncContent, Card, StatCard } from "@/design-system";

import { AdminPageHeader } from "./DataTable";
import { formatTotals } from "./format";
import { useAdminOverview } from "./hooks";
import { tr } from "@/shared/i18n";

export function AdminOverviewScreen() {
  const query = useAdminOverview();

  return (
    <>
      <AdminPageHeader
        title={tr("Overview")}
        subtitle={tr("What needs attention and how the platform is doing.")}
      />
      <AsyncContent
        isLoading={query.isLoading}
        isError={query.isError}
        data={query.data}
      >
        {(overview) => {
          const { queues } = overview;
          const attention = [
            {
              href: "/admin/withdrawals",
              label: tr("Withdrawals to approve"),
              count: queues.withdrawalsRequested,
              note:
                queues.withdrawalsHeld > 0
                  ? tr("{withdrawalsHeld} more on hold", { withdrawalsHeld: queues.withdrawalsHeld })
                  : tr("Creators waiting to be paid"),
            },
            {
              href: "/admin/disputes",
              label: tr("Disputes to decide"),
              count: queues.disputesActive,
              note: tr("Appeals and complaints"),
            },
            {
              href: "/admin/fraud",
              label: tr("Earnings reviews open"),
              count: queues.fraudCasesOpen,
              note: tr("Creators with paused earnings"),
            },
            {
              href: "/admin/verifications",
              label: tr("Verifications to review"),
              count: queues.verificationsPending,
              note: tr("Creators asking for a badge"),
            },
          ];
          return (
            <div className="flex flex-col gap-8">
              <section>
                <h2 className="mb-3 font-display text-lg font-semibold text-text">
                  {tr("Needs attention")}
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {attention.map((item) => (
                    <Link key={item.href} href={item.href}>
                      <Card className="h-full p-4 transition-colors hover:bg-surface-hover">
                        <p className="font-numeric text-3xl text-text">
                          {item.count}
                        </p>
                        <p className="mt-1 text-sm font-medium text-text">
                          {tr(item.label)}
                        </p>
                        <p className="text-xs text-text-muted">{item.note}</p>
                      </Card>
                    </Link>
                  ))}
                </div>
              </section>

              <section>
                <h2 className="mb-3 font-display text-lg font-semibold text-text">
                  {tr("Money")}
                </h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  <StatCard
                    label={tr("Funded by brands")}
                    value={formatTotals(overview.money.funded)}
                  />
                  <StatCard
                    label={tr("Earned by creators")}
                    value={formatTotals(overview.money.creatorEarnings)}
                  />
                  <StatCard
                    label={tr("Paid out to creators")}
                    value={formatTotals(overview.money.paidOut)}
                  />
                </div>
              </section>

              <section>
                <h2 className="mb-3 font-display text-lg font-semibold text-text">
                  {tr("Platform")}
                </h2>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <StatCard
                    label={tr("Creators")}
                    value={String(overview.users.creators)}
                    caption={tr("{joinedLast7Days} new accounts this week", {
                      joinedLast7Days: overview.users.joinedLast7Days,
                    })}
                  />
                  <StatCard
                    label={tr("Brand users")}
                    value={String(overview.users.brands)}
                    caption={tr("{organizations} organizations", { organizations: overview.organizations })}
                  />
                  <StatCard
                    label={tr("Live campaigns")}
                    value={String(overview.campaigns.published)}
                    caption={tr("{draft} drafts · {closed} closed", {
                      draft: overview.campaigns.draft,
                      closed: overview.campaigns.closed,
                    })}
                  />
                  <StatCard
                    label={tr("Suspended accounts")}
                    value={String(overview.users.suspended)}
                  />
                </div>
              </section>
            </div>
          );
        }}
      </AsyncContent>
    </>
  );
}
