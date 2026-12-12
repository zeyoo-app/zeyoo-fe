"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin } from "lucide-react";

import {
  AsyncContent,
  Button,
  Field,
  ImageUpload,
  type PickedImage,
} from "@/design-system";
import type { BrandProfile } from "@/shared/api";
import { normalizeWebsite, websiteError } from "@/shared/format/website";
import { DetailShell } from "@/shared/shell";

import { IndustrySelect } from "./IndustrySelect";
import { useBrandProfile, useUpdateBrandProfile } from "./hooks";
import { useBrowserLocation, useUpdateStoreLocation } from "../perks/hooks";
import { tr } from "@/shared/i18n";

/** Company business details, matching the Figma Business Info screen. */
export function BusinessInfoScreen() {
  const profile = useBrandProfile();

  return (
    <DetailShell
      role="brand"
      title={tr("Business Info")}
      subtitle={tr("Update your business details. Creators use your address to redeem perks.")}
    >
      <AsyncContent
        isLoading={profile.isLoading}
        isError={profile.isError}
        data={profile.data}
      >
        {(data) => (
          // The form owns the fields, so it is mounted per profile rather than
          // copying the profile into state after the fact.
          <BusinessInfoForm key={data.organizationName} profile={data} />
        )}
      </AsyncContent>
    </DetailShell>
  );
}

function BusinessInfoForm({ profile }: { profile: BrandProfile }) {
  const router = useRouter();
  const update = useUpdateBrandProfile();
  const [logo, setLogo] = useState<PickedImage | null>(() =>
    profile.logoUrl
      ? { previewUrl: profile.logoUrl, url: profile.logoUrl }
      : null,
  );
  const [name, setName] = useState(profile.organizationName);
  const [website, setWebsite] = useState(profile.website ?? "");
  const [industry, setIndustry] = useState(profile.industry ?? "");
  const [imageError, setImageError] = useState<string | undefined>();
  const updateStore = useUpdateStoreLocation();
  const here = useBrowserLocation();
  const store = profile.store;
  const [address, setAddress] = useState(store?.address ?? "");
  const [city, setCity] = useState(store?.city ?? "");
  const [country, setCountry] = useState(store?.countryCode ?? "SA");
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);

  const storeChanged =
    pin !== null ||
    address.trim() !== (store?.address ?? "") ||
    city.trim() !== (store?.city ?? "") ||
    country.trim().toUpperCase() !== (store?.countryCode ?? "SA");
  const storeStarted = Boolean(address.trim() || city.trim());
  const storeIncomplete =
    storeStarted && (!address.trim() || !city.trim() || country.trim().length !== 2);

  async function save() {
    await update.mutateAsync({
      name: name.trim(),
      website: normalizeWebsite(website) || undefined,
      industry: industry.trim() || undefined,
      logoUrl: logo?.url,
    });
    // The store is where creators redeem perks; the backend places it on the map.
    if (storeStarted && storeChanged) {
      await updateStore.mutateAsync({
        address: address.trim(),
        city: city.trim(),
        countryCode: country.trim().toUpperCase(),
        ...(pin ?? {}),
      });
    }
    router.back();
  }

  const websiteInvalid = websiteError(website);
  const valid =
    name.trim().length >= 2 &&
    industry.trim().length >= 2 &&
    !websiteInvalid &&
    !storeIncomplete;
  const saveError = update.error ?? updateStore.error;

  return (
    <>
      <ImageUpload
        value={logo}
        onChange={setLogo}
        onError={setImageError}
        label={tr("Change logo")}
        height={105}
        dashed
        radius={14}
      />
      {imageError ? <p className="text-xs text-danger">{imageError}</p> : null}
      <Field
        label={tr("Brand name")}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Field
        label={tr("Website")}
        type="url"
        inputMode="url"
        autoCapitalize="none"
        value={website}
        onChange={(event) => setWebsite(event.target.value)}
        error={websiteInvalid}
      />
      <IndustrySelect value={industry} onChange={setIndustry} />
      <Field
        label={tr("Store address (for in-store perks)")}
        placeholder={tr("King Fahd Rd, Al Olaya")}
        value={address}
        onChange={(event) => setAddress(event.target.value)}
        error={storeIncomplete && !address.trim() ? tr("Add the street and the city.") : undefined}
      />
      <div className="grid grid-cols-[1fr_7rem] gap-3">
        <Field
          label={tr("City")}
          placeholder={tr("Riyadh")}
          value={city}
          onChange={(event) => setCity(event.target.value)}
          error={storeIncomplete && !city.trim() ? tr("Add the street and the city.") : undefined}
        />
        <Field
          label={tr("Country")}
          value={country}
          maxLength={2}
          autoCapitalize="characters"
          onChange={(event) =>
            setCountry(event.target.value.replace(/[^a-zA-Z]/g, "").toUpperCase())
          }
        />
      </div>
      <button
        type="button"
        disabled={here.locating}
        onClick={async () => {
          const found = await here.locate();
          if (found) setPin(found);
        }}
        className="flex items-center gap-1.5 self-start text-sm font-medium text-green-text hover:underline disabled:opacity-60"
      >
        <MapPin className="size-4" aria-hidden />
        {pin ? tr("Pinned to your current location") : tr("Use my current location")}
      </button>
      {here.denied ? (
        <p className="-mt-2 text-xs text-text-muted">
          {tr("Location access is off — we'll place the store from the address instead.")}
        </p>
      ) : null}
      {saveError ? (
        <p className="text-xs text-danger">
          {saveError instanceof Error
            ? saveError.message
            : tr("Could not save your business.")}
        </p>
      ) : null}
      <Button loading={update.isPending || updateStore.isPending} disabled={!valid} onClick={save}>
        {tr("Save Changes")}
      </Button>
    </>
  );
}
