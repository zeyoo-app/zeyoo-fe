import { kycAr } from './catalog.ar.kyc';

/** Arabic catalog keyed by the English source text. Feature catalogs are merged in. */
export const ar: Record<string, string> = { ...kycAr };
