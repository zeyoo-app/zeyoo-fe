"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, X } from "lucide-react";

import {
  Button,
  Card,
  Field,
  ImageUpload,
  MultiChoiceChips,
  PageHeader,
  Textarea,
  cn,
  type PickedImage,
} from "@/design-system";
import type { Campaign, SocialPlatform } from "@/shared/api";
import { platformLabel, platformsLabel } from "@/shared/format/platform";
import { dayEnd } from '@/shared/format/pickedDay';
import { tr } from "@/shared/i18n";

import { appendTags, parseReferences, TagsField } from "../campaigns/CreateCampaignScreen";
import { BRIEF_MAX, TITLE_MAX, validateRequirements } from "../campaigns/campaignValidation";
import { useCampaignCategories } from "../campaigns/hooks";
import { useBrandBilling } from "../earnings/hooks";
import { useBrandProfile } from "../profile/hooks";
import { PaymentCardRow } from "../profile/SubscriptionScreen";
import { useCreatePerkCampaign, useSubscribeAndPublish } from "./hooks";
import { PerksPlanCard, PerksPlanFeatures, ResultPanel, SummaryRow, formatWholeMoney } from "./ui";

const PLATFORMS: { value: SocialPlatform; label: string }[] = (
  ["instagram", "tiktok", "youtube", "facebook", "snapchat", "x"] as const
).map((value) => ({ value, label: value === "x" ? "X (Twitter)" : platformLabel(value) }));

type Step = "details" | "review" | "subscribe" | "live";
type DetailsField =
  | "title"
  | "category"
  | "perk"
  | "quantity"
  | "endDate"
  | "redeemBy"
  | "minViews"
  | "platforms"
  | "brief"
  | "references";

const today = () => new Date().toISOString().slice(0, 10);

/**
 * Creating a Perk campaign: the details and brief on one page → Review → Subscribe &
 * Publish (only without a Zeyoo Perks plan) → Campaign live. Creating is free; the draft
 * is saved when the brand publishes, and goes live once the plan is active. When Stripe
 * needs the brand, the browser goes there and comes back to the campaign page.
 */
export function CreatePerkCampaignScreen() {
  const router = useRouter();
  const categories = useCampaignCategories();
  const billing = useBrandBilling();
  const profile = useBrandProfile();
  const create = useCreatePerkCampaign();
  const publish = useSubscribeAndPublish();

  const [step, setStep] = useState<Step>("details");
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [cover, setCover] = useState<PickedImage | null>(null);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [perkTitle, setPerkTitle] = useState("");
  const [quantity, setQuantity] = useState("");
  const [endDate, setEndDate] = useState("");
  const [redeemBy, setRedeemBy] = useState("");
  const [minViews, setMinViews] = useState("");
  const [platforms, setPlatforms] = useState<SocialPlatform[]>(["instagram"]);
  const [brief, setBrief] = useState("");
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [hashtagDraft, setHashtagDraft] = useState("");
  const [mentions, setMentions] = useState<string[]>([]);
  const [mentionDraft, setMentionDraft] = useState("");
  const [contentRules, setContentRules] = useState<string[]>([]);
  const [ruleDraft, setRuleDraft] = useState("");
  const [references, setReferences] = useState("");
  const [checked, setChecked] = useState(false);
  const [draft, setDraft] = useState<Campaign | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const subscribed = billing.data?.perksPlan === "active" || billing.data?.perksPlan === "past_due";
  const hasStore = Boolean(profile.data?.store);
  const errors = validate();
  const shown = checked ? errors : {};

  function validate(): Partial<Record<DetailsField, string>> {
    const found: Partial<Record<DetailsField, string>> = {};
    if (!title.trim()) found.title = tr("Give the campaign a title.");
    if (!categoryId) found.category = tr("Choose a category.");
    if (perkTitle.trim().length < 2) found.perk = tr("Say what creators get.");
    const count = Number(quantity);
    if (!Number.isInteger(count) || count <= 0) found.quantity = tr("Enter how many perks you're offering.");
    if (!endDate) found.endDate = tr("Pick when the campaign ends.");
    if (!redeemBy) found.redeemBy = tr("Pick the last day the perk can be used.");
    else if (endDate && redeemBy < endDate) found.redeemBy = tr("Must be on or after the campaign end date.");
    const views = Number(minViews.replace(/,/g, ""));
    if (minViews.trim() && (!Number.isInteger(views) || views <= 0)) {
      found.minViews = tr("Enter a whole number of views, or leave it empty.");
    }
    if (platforms.length === 0) found.platforms = tr("Choose at least one platform.");
    return { ...found, ...validateRequirements({ brief, references }) };
  }

  function goTo(next: Step) {
    setError(null);
    setStep(next);
    window.scrollTo({ top: 0 });
  }

  function onDetailsContinue() {
    setChecked(true);
    const first = Object.keys(errors)[0];
    if (first) {
      document.getElementById(`perk-${first}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    goTo("review");
  }

  /** Saves the draft once, so a retried publish never creates a second campaign. */
  async function ensureDraft(): Promise<Campaign | null> {
    if (draft) return draft;
    try {
      const created = await create.mutateAsync({
        title: title.trim(),
        platforms,
        categoryId: categoryId || undefined,
        endDate: dayEnd(endDate),
        coverImageUrl: cover?.url,
        brief: brief.trim(),
        requirements: {
          hashtags: appendTags(hashtags, hashtagDraft, "#"),
          mentions: appendTags(mentions, mentionDraft, "@"),
          contentRules,
        },
        referenceMaterials: parseReferences(references),
        perk: {
          title: perkTitle.trim(),
          quantity: Number(quantity),
          redeemBy,
          minViews: minViews.trim() ? Number(minViews.replace(/,/g, "")) : undefined,
        },
      });
      setDraft(created);
      return created;
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : tr("Couldn't save the campaign"));
      return null;
    }
  }

  async function publishCampaign(campaign: Campaign) {
    try {
      // Without a usable card this leaves for Stripe and returns to the campaign page.
      const result = await publish.mutateAsync(campaign.id);
      if (result.status === "published") goTo("live");
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : tr("Couldn't subscribe"));
    }
  }

  /** Review's button: publish straight away with a plan, otherwise show the plan first. */
  async function onReviewContinue() {
    if (busy) return;
    setBusy(true);
    try {
      const campaign = await ensureDraft();
      if (!campaign) return;
      if (subscribed) await publishCampaign(campaign);
      else goTo("subscribe");
    } finally {
      setBusy(false);
    }
  }

  async function onSubscribe() {
    if (busy || !draft) return;
    setBusy(true);
    try {
      await publishCampaign(draft);
    } finally {
      setBusy(false);
    }
  }

  if (step === "live" && draft) {
    return (
      <div className="mx-auto max-w-xl">
        <ResultPanel
          title={tr("Your campaign is live!")}
          body={tr("Your Zeyoo Perks plan is active. Creators nearby can now discover it and visit your store.")}
          actions={
            <>
              <Button href={`/brand/campaigns/${draft.id}`}>{tr("View Campaign")}</Button>
              <Button href="/brand/dashboard?tab=perks" variant="secondary">
                {tr("Go to Dashboard")}
              </Button>
            </>
          }
        >
          <Card className="flex w-full flex-col gap-2 text-start">
            <h3 className="font-display text-lg font-semibold text-text">{draft.title}</h3>
            <SummaryRow label={tr("Perk")} value={perkTitle.trim()} />
            <SummaryRow label={tr("Platforms")} value={platformsLabel(platforms)} />
            <SummaryRow label={tr("Perks available")} value={quantity} />
          </Card>
        </ResultPanel>
      </div>
    );
  }

  const back = () => {
    if (step === "details") router.back();
    else if (step === "review") goTo("details");
    else goTo("review");
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <button
        type="button"
        onClick={back}
        className="self-start text-sm font-medium text-text-muted hover:text-text"
      >
        <span className="inline-block rtl:-scale-x-100" aria-hidden>←</span> {tr("Back")}
      </button>

      {step === "details" ? (
        <>
          <PageHeader
            eyebrow={tr("Perk campaign")}
            title={tr("Perk Details")}
            subtitle={tr("Tell creators what they'll get on their next visit for posting about you.")}
          />
          {!profile.isLoading && !hasStore ? <NeedStoreNotice /> : null}

          <Card className="flex flex-col gap-4">
            <Field
              id="perk-title"
              label={tr("Campaign title")}
              placeholder={tr("Glow Store Visit")}
              maxLength={TITLE_MAX}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              error={shown.title}
            />
            <label className="flex flex-col gap-1.5 text-[13px] font-medium text-text-muted">
              {tr("Campaign Category")}
              <select
                id="perk-category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                aria-invalid={shown.category ? true : undefined}
                className={cn(
                  "h-12 rounded-xl border bg-surface-raised px-4 text-[15px] text-text",
                  shown.category ? "border-danger" : "border-border",
                )}
              >
                <option value="">{categories.isLoading ? tr("Loading categories…") : tr("Select category")}</option>
                {(categories.data ?? []).map((category) => (
                  <option key={category.id} value={category.id}>
                    {tr(category.name)}
                  </option>
                ))}
              </select>
              {shown.category ? <span className="text-xs text-danger">{shown.category}</span> : null}
            </label>
            <Field
              id="perk-perk"
              label={tr("What's the perk?")}
              placeholder={tr("20% off any in-store purchase")}
              maxLength={120}
              value={perkTitle}
              onChange={(event) => setPerkTitle(event.target.value)}
              error={shown.perk}
            />
            <div className="flex flex-col gap-1.5">
              <Field
                id="perk-quantity"
                label={tr("Perks available")}
                inputMode="numeric"
                placeholder="20"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value.replace(/\D/g, ""))}
                error={shown.quantity}
              />
              <p className="text-xs text-text-muted">
                {tr(
                  "Each creator who joins holds one perk for 7 days while they visit and post. Unused spots are released automatically.",
                )}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="perk-endDate"
                label={tr("Campaign end date")}
                type="date"
                min={today()}
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                error={shown.endDate}
              />
              <Field
                id="perk-redeemBy"
                label={tr("Redeem by")}
                type="date"
                min={endDate || today()}
                value={redeemBy}
                onChange={(event) => setRedeemBy(event.target.value)}
                error={shown.redeemBy}
              />
            </div>
            <Field
              id="perk-minViews"
              label={tr("Minimum views to earn (optional)")}
              inputMode="numeric"
              placeholder={tr("1,000 views")}
              value={minViews}
              onChange={(event) => setMinViews(event.target.value)}
              error={shown.minViews}
            />
            <div id="perk-platforms" className="flex flex-col gap-2">
              <p className="text-[13px] font-medium text-text-muted">{tr("Platform")}</p>
              <MultiChoiceChips
                accessibilityLabel={tr("Platform")}
                choices={PLATFORMS}
                value={platforms}
                onChange={setPlatforms}
              />
              {shown.platforms ? <span className="text-xs text-danger">{shown.platforms}</span> : null}
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-[13px] font-medium text-text-muted">{tr("Cover Image")}</p>
              <ImageUpload
                value={cover}
                onChange={(image) => {
                  setCoverError(null);
                  setCover(image);
                }}
                onError={setCoverError}
                label={tr("Upload cover image")}
                height={180}
              />
              {coverError ? <p className="text-xs text-danger">{coverError}</p> : null}
            </div>
          </Card>

          <Card className="flex flex-col gap-4">
            <h2 className="font-display text-lg font-semibold text-text">{tr("Content Requirements")}</h2>
            <Textarea
              id="perk-brief"
              label={tr("Campaign Brief")}
              placeholder={tr("Describe the visit and what creators should post…")}
              maxLength={BRIEF_MAX}
              value={brief}
              onChange={(event) => setBrief(event.target.value)}
              error={shown.brief}
            />
            <RulesField
              rules={contentRules}
              draft={ruleDraft}
              onDraftChange={setRuleDraft}
              onRulesChange={setContentRules}
            />
            <TagsField
              label={tr("Required Hashtags")}
              prefix="#"
              placeholder={tr("#GlowWithNimbus")}
              tags={hashtags}
              draft={hashtagDraft}
              onTagsChange={setHashtags}
              onDraftChange={setHashtagDraft}
            />
            <TagsField
              label={tr("Required Mentions")}
              prefix="@"
              placeholder="@glowbeauty"
              tags={mentions}
              draft={mentionDraft}
              onTagsChange={setMentions}
              onDraftChange={setMentionDraft}
            />
            <Textarea
              id="perk-references"
              label={tr("Reference Materials (Optional)")}
              placeholder={"https://…/store-photos.zip"}
              value={references}
              onChange={(event) => setReferences(event.target.value)}
              error={shown.references}
            />
          </Card>
          <Button onClick={onDetailsContinue}>{tr("Review Campaign")}</Button>
        </>
      ) : null}

      {step === "review" ? (
        <>
          <PageHeader title={tr("Review your campaign")} subtitle={tr("Check everything before it goes live.")} />
          <Card className="flex flex-col gap-2">
            <h2 className="font-display text-lg font-semibold text-text">{title.trim()}</h2>
            <SummaryRow
              label={tr("Category")}
              value={categories.data?.find((item) => item.id === categoryId)?.name ?? "—"}
            />
            <SummaryRow label={tr("Ends")} value={endDate} />
          </Card>
          <Card className="flex flex-col gap-2">
            <h2 className="font-display text-lg font-semibold text-text">{tr("Perk & Platforms")}</h2>
            <SummaryRow label={tr("Perk")} value={perkTitle.trim()} />
            <SummaryRow label={tr("Perks available")} value={quantity} />
            <SummaryRow label={tr("Redeem by")} value={redeemBy} />
            <SummaryRow
              label={tr("Min. views")}
              value={minViews.trim() ? Number(minViews.replace(/,/g, "")).toLocaleString('en') : tr("None")}
            />
            <SummaryRow label={tr("Platforms")} value={platformsLabel(platforms)} />
          </Card>
          <Card className="flex flex-col gap-2">
            <h2 className="font-display text-lg font-semibold text-text">{tr("Brief")}</h2>
            <p className="whitespace-pre-wrap break-words text-sm text-text-muted">{brief.trim()}</p>
          </Card>
          <div className="rounded-2xl bg-primary/15 px-[18px] py-4">
            <p className="font-semibold text-text">{tr("How perks work")}</p>
            <p className="mt-1 text-sm text-text-muted">
              {tr(
                "Each approved creator gets a one-time voucher for {perk} to use on their next visit to your store. Perk campaigns are included in Zeyoo Perks ({price}/month, unlimited) — nothing to fund.",
                {
                  perk: perkTitle.trim(),
                  price: billing.data ? formatWholeMoney(billing.data.perksPrice) : "$49",
                },
              )}
            </p>
          </div>
          {!hasStore ? <NeedStoreNotice /> : null}
          {error ? <p className="text-xs text-danger">{error}</p> : null}
          <Button loading={busy} disabled={!hasStore || busy} onClick={() => void onReviewContinue()}>
            {subscribed ? tr("Publish Campaign") : tr("Subscribe & Publish")}
          </Button>
        </>
      ) : null}

      {step === "subscribe" && draft ? (
        <>
          <PageHeader
            title={tr("Subscribe to publish")}
            subtitle={tr(
              "{campaign} is ready. Subscribe to Zeyoo Perks to take it live — and publish unlimited Perk campaigns after it.",
              { campaign: draft.title },
            )}
          />
          {billing.data ? <PerksPlanCard price={billing.data.perksPrice} /> : null}
          <PerksPlanFeatures />
          {billing.data ? <PaymentCardRow billing={billing.data} /> : null}
          {error ? <p className="text-xs text-danger">{error}</p> : null}
          <Button loading={busy} onClick={() => void onSubscribe()}>
            {billing.data
              ? tr("Subscribe & Publish — {price} / month", { price: formatWholeMoney(billing.data.perksPrice) })
              : tr("Subscribe & Publish")}
          </Button>
          <p className="text-center text-xs text-text-muted">
            {tr("Renews monthly. Cancel anytime from Profile › Perks Subscription.")}
          </p>
          <Link href={`/brand/campaigns/${draft.id}`} className="text-center text-sm text-green-text hover:underline">
            {tr("View draft")}
          </Link>
        </>
      ) : null}
    </div>
  );
}

function NeedStoreNotice() {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-warning/40 bg-warning/10 px-4 py-3 sm:flex-row sm:items-center">
      <MapPin className="size-5 shrink-0 text-warning" aria-hidden />
      <p className="min-w-0 flex-1 text-sm text-text">
        {tr("Add your store address in Business Info first — creators use it to find you and redeem perks.")}
      </p>
      <Button href="/brand/business-info" variant="secondary" size="sm" fullWidth={false}>
        {tr("Add store address")}
      </Button>
    </div>
  );
}

function RulesField({
  rules,
  draft,
  onDraftChange,
  onRulesChange,
}: {
  rules: string[];
  draft: string;
  onDraftChange: (value: string) => void;
  onRulesChange: (rules: string[]) => void;
}) {
  const add = () => {
    const rule = draft.trim();
    if (rule && !rules.includes(rule)) onRulesChange([...rules, rule]);
    onDraftChange("");
  };
  return (
    <div className="flex flex-col gap-2">
      <p className="text-[13px] font-medium text-text-muted">{tr("Content Rules")}</p>
      <div className="flex gap-2">
        <Field
          className="flex-1"
          placeholder={tr("Show the storefront in the first 3 seconds")}
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              add();
            }
          }}
          aria-label={tr("New content rule")}
        />
        <Button fullWidth={false} variant="secondary" onClick={add}>
          {tr("Add")}
        </Button>
      </div>
      {rules.map((rule) => (
        <div
          key={rule}
          className="flex items-center justify-between rounded-xl border border-border bg-surface-raised px-3 py-2 text-sm"
        >
          <span>{rule}</span>
          <button
            type="button"
            aria-label={tr("Remove rule: {rule}", { rule })}
            onClick={() => onRulesChange(rules.filter((entry) => entry !== rule))}
          >
            <X className="size-4 text-text-muted" />
          </button>
        </div>
      ))}
    </div>
  );
}
