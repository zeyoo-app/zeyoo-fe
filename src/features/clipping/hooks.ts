'use client';

import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { queryKeys, useApi } from '@/shared/api';
import type { Clip, ClipEdit, ClipProject, ClipSource, NewClipSource } from '@/shared/api';

/** How often to look again while the server is working on something. */
const POLL_MS = 4_000;
/** A check asked for again starts and ends on the server's own time. */
const RECHECK_LOOKS_MS = [2_000, 8_000, 20_000];

/** A video still being uploaded, copied or measured. */
export function isPreparing(source: ClipSource): boolean {
  return (
    source.status === 'PROCESSING' ||
    (source.kind === 'VIDEO' && source.status === 'READY' && source.durationSeconds === null)
  );
}

export function isFinding(project: ClipProject): boolean {
  return project.stage !== 'DONE' && project.stage !== 'FAILED';
}

/** The preview or the export is being made. */
export function isRendering(clip: Clip): boolean {
  return clip.preview.status === 'PENDING' || clip.export.status === 'PENDING';
}

/** A campaign's long videos for clippers to cut from. */
export function useClipSources(campaignId: string, enabled = true) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.clipSources(campaignId),
    queryFn: () => api.getClipSources(campaignId),
    enabled,
    refetchInterval: ({ state }) => (state.data?.some(isPreparing) ? POLL_MS : false),
  });
}

function useSourceChange<TInput>(
  campaignId: string,
  mutationFn: (input: TInput) => Promise<unknown>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.clipSources(campaignId) }),
  });
}

export function useAddClipSource(campaignId: string) {
  const api = useApi();
  return useSourceChange(campaignId, (input: NewClipSource) =>
    api.addClipSource(campaignId, input),
  );
}

export function useUpdateClipSource(campaignId: string) {
  const api = useApi();
  return useSourceChange(
    campaignId,
    ({ sourceId, ...input }: { sourceId: string; title: string; notes: string | null }) =>
      api.updateClipSource(campaignId, sourceId, input),
  );
}

export function useRemoveClipSource(campaignId: string) {
  const api = useApi();
  return useSourceChange(campaignId, (sourceId: string) =>
    api.removeClipSource(campaignId, sourceId),
  );
}

/** Every clip sent in to the campaign, for the brand to review. */
export function useSubmittedClips(campaignId: string, enabled = true) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.submittedClips(campaignId),
    queryFn: () => api.getSubmittedClips(campaignId),
    enabled,
    refetchOnMount: 'always',
    refetchInterval: ({ state }) =>
      state.data?.some((clip) => clip.check?.duplicate === 'PENDING') ? POLL_MS : false,
  });
}

/** The rules, the clipper's agreement, their "Find clips" minutes and the clips they sent. */
export function useClipperView(campaignId: string, enabled = true) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.clipperView(campaignId),
    queryFn: () => api.getClipperView(campaignId),
    enabled,
    refetchOnMount: 'always',
    refetchInterval: ({ state }) =>
      state.data?.clips.some((clip) => clip.check?.duplicate === 'PENDING') ? POLL_MS : false,
  });
}

export function useAgreeClipLicence(campaignId: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.agreeClipLicence(campaignId),
    onSuccess: async () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.myApplications });
      await queryClient.invalidateQueries({ queryKey: queryKeys.clipperView(campaignId) });
    },
  });
}

/** The clipper's "Find clips" runs on a campaign, newest first. */
export function useClipProjects(campaignId: string, enabled = true) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.clipProjects(campaignId),
    queryFn: () => api.getClipProjects(campaignId),
    enabled,
    refetchInterval: ({ state }) => (state.data?.some(isFinding) ? POLL_MS : false),
  });
}

export function useFindClips(campaignId: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ sourceId, language }: { sourceId: string; language: 'ar' | 'en' }) =>
      api.findClips(sourceId, language),
    onSuccess: async () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.clipperView(campaignId) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.clipProjects(campaignId) });
    },
  });
}

/** Clips the clipper is making for a campaign, submitted ones included. */
export function useMyClips(campaignId: string, enabled = true) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.myClips(campaignId),
    queryFn: () => api.getMyClips(campaignId),
    enabled,
    refetchOnMount: 'always',
    refetchInterval: ({ state }) => (state.data?.some(isRendering) ? POLL_MS : false),
  });
}

export function useClip(clipId: string) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.clip(clipId),
    queryFn: () => api.getClip(clipId),
    refetchOnMount: 'always',
    refetchInterval: ({ state }) => (state.data && isRendering(state.data) ? POLL_MS : false),
  });
}

function keepClip(queryClient: QueryClient, clip: Clip): void {
  queryClient.setQueryData(queryKeys.clip(clip.id), clip);
  void queryClient.invalidateQueries({ queryKey: queryKeys.myClips(clip.campaignId) });
}

export function useCutClip() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      sourceId,
      ...input
    }: {
      sourceId: string;
      startSeconds: number;
      endSeconds: number;
      title?: string;
    }) => api.cutClip(sourceId, input),
    onSuccess: (clip) => keepClip(queryClient, clip),
  });
}

export function useEditClip(clipId: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ClipEdit) => api.editClip(clipId, input),
    onSuccess: (clip) => keepClip(queryClient, clip),
  });
}

export function useExportClip(clipId: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.exportClip(clipId),
    onSuccess: (clip) => keepClip(queryClient, clip),
  });
}

export function useRemoveClip(campaignId: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (clipId: string) => api.removeClip(clipId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.myClips(campaignId) }),
  });
}

/** Everything a sent-in clip changes, on either side of the campaign. */
export function refreshSubmittedClips(queryClient: QueryClient, campaignId: string): void {
  void queryClient.invalidateQueries({ queryKey: queryKeys.submittedClips(campaignId) });
  void queryClient.invalidateQueries({ queryKey: queryKeys.clipperView(campaignId) });
}

/** Runs a clip's checks again, e.g. after its caption was fixed on the platform. */
export function useRecheckClip(campaignId: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (submissionId: string) => api.recheckClip(submissionId),
    onSuccess: () => {
      for (const delay of RECHECK_LOOKS_MS) {
        setTimeout(() => refreshSubmittedClips(queryClient, campaignId), delay);
      }
    },
  });
}
