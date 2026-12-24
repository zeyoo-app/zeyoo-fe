"use client";

import { useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  CreditCard,
  Crown,
  FileText,
  KeyRound,
  LifeBuoy,
  Settings,
  Users,
} from "lucide-react";

import {
  AsyncContent,
  Avatar,
  Button,
  Card,
  Divider,
  ListRow,
  PageHeader,
  useConfirm,
} from "@/design-system";
import { useAuthStore } from "@/shared/auth";

import { useBrandBilling } from "../earnings/hooks";

import { useBrandProfile } from "./hooks";
import { useDeleteAccount } from "./useDeleteAccount";
import { tr } from "@/shared/i18n";

/** Profile hub: brand identity, the account list, and sign-out pinned to the bottom. */
export function BrandProfileScreen() {
  const router = useRouter();
  const session = useAuthStore((state) => state.session);
  const signOut = useAuthStore((state) => state.signOut);
  const confirm = useConfirm();
  const profile = useBrandProfile();
  const billing = useBrandBilling();

  const deletion = useDeleteAccount();

  async function onSignOut() {
    const confirmed = await confirm({
      title: tr("Sign out?"),
      confirmLabel: tr("Sign out"),
      tone: "danger",
    });
    if (!confirmed) return;
    signOut();
    router.replace("/sign-in");
  }

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title={tr("Profile")} />

      <div className="flex items-center gap-3.5">
        <Avatar
          name={session?.displayName ?? "Z"}
          src={profile.data?.logoUrl}
          size={52}
        />
        <div className="min-w-0">
          <p className="font-display text-[15px] font-semibold text-text">
            {session?.displayName ?? tr("Zeyoo user")}
          </p>
          {session?.email ? (
            <p className="truncate text-sm text-text-muted">{session.email}</p>
          ) : null}
        </div>
      </div>

      <AsyncContent
        isLoading={profile.isLoading || billing.isLoading}
        isError={profile.isError || billing.isError}
        data={profile.data}
      >
        {(data) => (
          <div className="mt-6">
            <Card className="flex flex-col px-5 py-0">
              <ListRow
                title={tr("Business info")}
                subtitle={tr("Logo, website, and industry")}
                leading={<RowIcon icon={Building2} />}
                onPress={() => router.push("/brand/business-info")}
              />
              <Divider />
              <ListRow
                title={tr("Perks Subscription")}
                subtitle={
                  billing.data
                    ? billing.data.perksPlan === "none"
                      ? tr("Get Perks")
                      : billing.data.perksPlan === "past_due"
                        ? tr("Payment failed")
                        : tr("Active")
                    : undefined
                }
                leading={<RowIcon icon={Crown} />}
                onPress={() => router.push("/brand/subscription")}
              />
              <Divider />
              <ListRow
                title={tr("Payment Method")}
                subtitle={
                  billing.data?.paymentMethodLast4
                    ? tr("Visa •••• {paymentMethodLast4}", {
                        paymentMethodLast4: billing.data.paymentMethodLast4,
                      })
                    : tr("Add a card")
                }
                leading={<RowIcon icon={CreditCard} />}
                onPress={() => router.push("/brand/payment-method")}
              />
              <Divider />
              <ListRow
                title={tr("Team")}
                subtitle={data.teamMembers.length === 1 ? tr("1 member") : tr("{count} members", { count: data.teamMembers.length })}
                leading={<RowIcon icon={Users} />}
                onPress={() => router.push("/brand/team")}
              />
              {data.teamMembers.some(
                (member) =>
                  member.userId === session?.userId && member.role === "Owner",
              ) ? (
                <>
                  <Divider />
                  <ListRow
                    title={tr("API & webhooks")}
                    subtitle={tr("Keys for your own tools, and event webhooks")}
                    leading={<RowIcon icon={KeyRound} />}
                    onPress={() => router.push("/brand/api")}
                  />
                </>
              ) : null}
              <Divider />
              <ListRow
                title={tr("Single sign-on")}
                subtitle={tr("Sign in with your company account")}
                leading={<RowIcon icon={KeyRound} />}
                onPress={() => router.push("/brand/sso")}
              />
              <Divider />
              <ListRow
                title={tr("Settings")}
                subtitle={tr("Appearance and language")}
                leading={<RowIcon icon={Settings} />}
                onPress={() => router.push("/settings")}
              />
              <Divider />
              <ListRow
                title={tr("Notifications")}
                subtitle={tr("What Zeyoo sends you, and how often")}
                leading={<RowIcon icon={Bell} />}
                onPress={() => router.push("/settings/notifications")}
              />
              <Divider />
              <ListRow
                title={tr("Legal & privacy")}
                subtitle={tr("Terms, privacy policy")}
                leading={<RowIcon icon={FileText} />}
                onPress={() => router.push("/settings/legal")}
              />
              <Divider />
              <ListRow
                title={tr("Campaign Rules")}
                subtitle={tr("What creators and brands agree to")}
                leading={<RowIcon icon={FileText} />}
                onPress={() => router.push("/campaign-rules")}
              />
              <Divider />
              <ListRow
                title={tr("Disputes")}
                subtitle={tr("Problems you have raised with support")}
                leading={<RowIcon icon={LifeBuoy} />}
                onPress={() => router.push("/disputes")}
              />
              <Divider />
              <ListRow
                title={tr("Help & support")}
                subtitle={tr("Get help or contact us")}
                leading={<RowIcon icon={LifeBuoy} />}
                onPress={() => router.push("/settings/help")}
              />
            </Card>
          </div>
        )}
      </AsyncContent>

      <div className="mt-auto pt-6">
        <Button variant="secondary" onClick={onSignOut}>
          {tr("Sign out")}
        </Button>
        {deletion.error ? (
          <p className="mt-2 text-center text-xs text-danger">
            {deletion.error}
          </p>
        ) : null}
        <Button
          variant="ghost"
          loading={deletion.isDeleting}
          onClick={deletion.requestDeletion}
        >
          {tr("Delete account")}
        </Button>
      </div>
    </div>
  );
}

function RowIcon({ icon: Icon }: { icon: typeof Settings }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-raised">
      <Icon className="size-[18px] text-text" aria-hidden />
    </span>
  );
}
