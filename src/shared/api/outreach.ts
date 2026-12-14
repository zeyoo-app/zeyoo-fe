/**
 * Templated outreach and negotiation (spec §9), as the API returns it. Amounts are
 * integer minor units in the campaign currency; dates are ISO strings.
 */

export type OfferParty = 'BRAND' | 'CREATOR';
export type OfferStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'COUNTERED' | 'EXPIRED';
export type OfferAction = 'ACCEPT' | 'DECLINE' | 'COUNTER';
export type OutreachThreadStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'REVOKED' | 'EXPIRED';
export type OutreachMessageKind =
  | 'INVITATION'
  | 'FOLLOW_UP'
  | 'COUNTER_OFFER'
  | 'BRAND_COUNTER'
  | 'OFFER_ACCEPTED'
  | 'OFFER_DECLINED'
  | 'OFFER_EXPIRED'
  | 'EMAIL_INVITE';

export interface OutreachOffer {
  id: string;
  round: number;
  proposedBy: OfferParty;
  /** Per post, or per 1,000 views on a per-view campaign; null on Perk campaigns. */
  rewardAmount: number | null;
  postCount: number;
  currencyCode: string;
  status: OfferStatus;
  expiresAt: string;
  respondedAt: string | null;
  createdAt: string;
}

export interface OutreachMessage {
  id: string;
  kind: OutreachMessageKind;
  senderParty: OfferParty | null;
  /** In the viewer's language (the creator's chosen language, English for brands). */
  body: string;
  bodyEn: string;
  bodyAr: string;
  brandNote: string | null;
  offerId: string | null;
  createdAt: string;
}

export interface OutreachThread {
  invitationId: string;
  status: OutreachThreadStatus;
  createdAt: string;
  campaign: {
    id: string;
    title: string;
    kind: 'CASH' | 'PERK';
    status: string;
    platforms: string[];
    currencyCode: string;
    rewardType: 'FIXED_PER_ITEM' | 'PER_VIEW' | null;
    rewardAmount: number | null;
    startDate: string;
    endDate: string;
  };
  organization: { id: string; name: string; logoUrl: string | null };
  creator: { userId: string; displayName: string; username: string; avatarUrl: string | null };
  currentOffer: OutreachOffer | null;
  offers: OutreachOffer[];
  agreedTerms: { rewardAmount: number | null; postCount: number; agreedAt: string } | null;
  messages: OutreachMessage[];
  followUpsSent: number;
  nextFollowUpAt: string | null;
  allowedActions: OfferAction[];
}

export interface OfferResponseInput {
  invitationId: string;
  offerId: string;
  action: OfferAction;
  rewardAmount?: number;
  postCount?: number;
}

export interface OutreachQuota {
  limit: number;
  used: number;
  remaining: number;
  nextSlotAt: string | null;
}

export interface OutreachSettings {
  receiveBrandOffers: boolean;
  timeZone: string | null;
  locale: 'en' | 'ar' | null;
}

export interface MutedBrand {
  organizationId: string;
  name: string;
  logoUrl: string | null;
  mutedAt: string;
}

export interface InviteOutcome {
  invitationId: string | null;
  /** Set when the address has no Zeyoo account and got the one email invite. */
  emailedTo: string | null;
}

export interface AdminOutreachMessage {
  id: string;
  campaignId: string;
  campaignTitle: string;
  organizationId: string;
  organizationName: string;
  invitationId: string | null;
  creatorUserId: string | null;
  recipientEmail: string | null;
  senderParty: OfferParty | null;
  kind: OutreachMessageKind;
  bodyEn: string;
  bodyAr: string;
  brandNote: string | null;
  pushSent: boolean;
  pushHeldReason: string | null;
  createdAt: string;
}

export interface AdminOutreachFilter {
  campaignId?: string;
  organizationId?: string;
  creatorUserId?: string;
  kind?: OutreachMessageKind;
  page?: number;
}

/** The brand note's limit and the client-side hint of what the server filter blocks. */
export const BRAND_NOTE_MAX_LENGTH = 300;
