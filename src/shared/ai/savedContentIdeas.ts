'use client';

import type { AiIdeasRequest, AiIdeasResult } from '@/shared/api';

/**
 * Generated content ideas are kept in localStorage per user and campaign, so leaving
 * the campaign page (or reloading it) does not throw away ideas the creator already
 * spent credits on.
 */
const PREFIX = 'zeyoo.contentIdeas.';
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

interface SavedIdeas {
  input: AiIdeasRequest;
  result: AiIdeasResult;
  savedAt: number;
}

function key(userId: string, campaignId: string): string {
  return `${PREFIX}${userId}.${campaignId}`;
}

export function loadSavedIdeas(userId: string, campaignId: string): SavedIdeas | null {
  try {
    const raw = window.localStorage.getItem(key(userId, campaignId));
    if (!raw) return null;
    const saved = JSON.parse(raw) as SavedIdeas;
    if (!saved?.result?.ideas?.length || Date.now() - saved.savedAt > MAX_AGE_MS) {
      window.localStorage.removeItem(key(userId, campaignId));
      return null;
    }
    return saved;
  } catch {
    return null;
  }
}

export function saveIdeas(userId: string, campaignId: string, input: AiIdeasRequest, result: AiIdeasResult): void {
  try {
    const saved: SavedIdeas = { input, result, savedAt: Date.now() };
    window.localStorage.setItem(key(userId, campaignId), JSON.stringify(saved));
  } catch {
    // Storage full or blocked: the ideas still show for this visit.
  }
}

/** Removes every saved idea set; called on sign-out so the next user on this device can't see them. */
export function clearSavedIdeas(): void {
  try {
    const storage = window.localStorage;
    for (let index = storage.length - 1; index >= 0; index -= 1) {
      const name = storage.key(index);
      if (name?.startsWith(PREFIX)) storage.removeItem(name);
    }
  } catch {
    // Nothing to clear if storage is unavailable.
  }
}
