import type { Campaign } from './types';

/** The ranges a creator can pick for Nearby, in km. */
export const NEARBY_RANGES_KM = [5, 10, 25, 50] as const;
export type NearbyRangeKm = (typeof NEARBY_RANGES_KM)[number];

/** The radii a brand can give a place, in km. */
export const PLACE_RADII_KM = [1, 5, 10, 25, 50] as const;
export const MAX_CAMPAIGN_PLACES = 20;

/** A city or district found by name; exactly one id is set. */
export interface AreaMatch {
  cityId: string | null;
  placeId: string | null;
  name: string;
  detail: string;
}

export interface AreaResults {
  /** Google's results must carry its name; `list` is our own list of cities. */
  provider: 'google' | 'list';
  results: AreaMatch[];
}

/** A home city or district. */
export interface City {
  id: string;
  nameEn: string;
  nameAr: string;
  countryCode: string;
}

/** What the server keeps of where the creator is: a coarse cell or a home city or district. */
export interface MyLocation {
  saved: boolean;
  source: 'device' | 'city' | null;
  city: City | null;
  rangeKm: NearbyRangeKm;
  alertsEnabled: boolean;
  updatedAt?: string;
}

export interface CampaignPlace {
  id?: string;
  label: string;
  address: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  googlePlaceId?: string;
}

export interface CampaignPlaces {
  localOnly: boolean;
  places: CampaignPlace[];
  /** Local-only campaigns: whether the creator's saved location is inside a place. */
  inArea: boolean | null;
}

export type NearbyCampaign = Campaign & {
  /** Rounded distance to the nearest place, for "about N km". */
  approxDistanceKm: number;
  /** Local-only campaigns: whether the creator is in the area. */
  inArea: boolean | null;
};

export interface NearbyFeed {
  rangeKm: NearbyRangeKm;
  source: 'device' | 'city';
  city: City | null;
  campaigns: NearbyCampaign[];
}

export interface LocalCheckResult {
  passed: boolean;
  reason: 'in_area' | 'out_of_area' | 'mocked' | 'not_local_only';
  attemptsLeft: number;
  validUntil?: string;
}
