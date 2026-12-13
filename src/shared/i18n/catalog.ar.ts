import { arOpenApi } from './catalog.ar.openApi';

/** Arabic catalog keyed by the English source text. Feature catalogs are spread in. */
export const ar: Record<string, string> = { ...arOpenApi };
