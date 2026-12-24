import type {
  AdminClipSource,
  Clip,
  ClipEdit,
  ClipperView,
  ClipProject,
  ClipSource,
  NewClipSource,
  SubmittedClip,
} from './clippingTypes';

/** Clipping campaigns: the source library, the clip studio and clip checks. */
export interface ClippingApi {
  getClipSources(campaignId: string): Promise<ClipSource[]>;
  addClipSource(campaignId: string, input: NewClipSource): Promise<ClipSource>;
  updateClipSource(campaignId: string, sourceId: string, input: { title?: string; notes?: string | null }): Promise<ClipSource>;
  removeClipSource(campaignId: string, sourceId: string): Promise<void>;
  /** A link that downloads the full source video. */
  getClipSourceDownload(campaignId: string, sourceId: string): Promise<string>;
  /** Every clip sent in, for the brand's team. */
  getSubmittedClips(campaignId: string): Promise<SubmittedClip[]>;

  getClipperView(campaignId: string): Promise<ClipperView>;
  agreeClipLicence(campaignId: string): Promise<void>;
  getClipProjects(campaignId: string): Promise<ClipProject[]>;
  findClips(sourceId: string, language: 'ar' | 'en'): Promise<ClipProject>;
  cutClip(sourceId: string, input: { startSeconds: number; endSeconds: number; title?: string }): Promise<Clip>;
  getMyClips(campaignId: string): Promise<Clip[]>;
  getClip(clipId: string): Promise<Clip>;
  editClip(clipId: string, input: ClipEdit): Promise<Clip>;
  removeClip(clipId: string): Promise<void>;
  exportClip(clipId: string): Promise<Clip>;
  getClipDownload(clipId: string): Promise<string>;
  /** Runs the duplicate and caption checks again. */
  recheckClip(submissionId: string): Promise<void>;

  getAdminClipSources(campaignId: string): Promise<AdminClipSource[]>;
  blockClipSource(sourceId: string, reason: string): Promise<void>;
  unblockClipSource(sourceId: string): Promise<void>;
}

type Request = <T>(method: string, path: string, body?: unknown) => Promise<T>;

export function clippingApi(request: Request): ClippingApi {
  const sources = (campaignId: string) => `/campaigns/${campaignId}/sources`;
  return {
    getClipSources: (campaignId) => request('GET', sources(campaignId)),
    addClipSource: (campaignId, input) => request('POST', sources(campaignId), input),
    updateClipSource: (campaignId, sourceId, input) => request('PATCH', `${sources(campaignId)}/${sourceId}`, input),
    removeClipSource: (campaignId, sourceId) => request('DELETE', `${sources(campaignId)}/${sourceId}`),
    async getClipSourceDownload(campaignId, sourceId) {
      return (await request<{ url: string }>('GET', `${sources(campaignId)}/${sourceId}/download`)).url;
    },
    getSubmittedClips: (campaignId) => request('GET', `/campaigns/${campaignId}/clips`),

    getClipperView: (campaignId) => request('GET', `/campaigns/${campaignId}/clipping`),
    async agreeClipLicence(campaignId) { await request('POST', `/campaigns/${campaignId}/clip-licence`); },
    getClipProjects: (campaignId) => request('GET', `/campaigns/${campaignId}/clip-projects`),
    findClips: (sourceId, language) => request('POST', `/sources/${sourceId}/find-clips`, { language }),
    cutClip: (sourceId, input) => request('POST', `/sources/${sourceId}/clips`, input),
    getMyClips: (campaignId) => request('GET', `/me/clips?campaignId=${campaignId}`),
    getClip: (clipId) => request('GET', `/clips/${clipId}`),
    editClip: (clipId, input) => request('PATCH', `/clips/${clipId}`, input),
    removeClip: (clipId) => request('DELETE', `/clips/${clipId}`),
    exportClip: (clipId) => request('POST', `/clips/${clipId}/export`),
    async getClipDownload(clipId) {
      return (await request<{ url: string }>('GET', `/clips/${clipId}/download`)).url;
    },
    async recheckClip(submissionId) { await request('POST', `/submissions/${submissionId}/clip-check`); },

    getAdminClipSources: (campaignId) => request('GET', `/admin/campaigns/${campaignId}/sources`),
    async blockClipSource(sourceId, reason) { await request('POST', `/admin/sources/${sourceId}/block`, { reason }); },
    async unblockClipSource(sourceId) { await request('DELETE', `/admin/sources/${sourceId}/block`); },
  };
}
