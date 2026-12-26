import type { UploadedVideo, VideoContentType, VideoPurpose, ZeyooApi } from '@/shared/api';
import { tr } from '@/shared/i18n/translate';

/** Mirrors the server's VIDEO_MAX_BYTES so an oversized pick fails before uploading. */
export const VIDEO_MAX_BYTES = 500 * 1024 * 1024;
/** A brand's long source video for clippers may be much larger. */
export const SOURCE_VIDEO_MAX_BYTES = 4 * 1024 * 1024 * 1024;

const VIDEO_TYPES: Record<string, VideoContentType> = {
  'video/mp4': 'video/mp4',
  'video/quicktime': 'video/quicktime',
  'video/webm': 'video/webm',
};

/** Checks a chosen file before anything is sent; returns the content type to declare. */
export function checkVideoFile(file: File, purpose: VideoPurpose = 'SUBMISSION'): VideoContentType {
  const contentType = VIDEO_TYPES[file.type];
  if (!contentType) throw new Error(tr("Choose an MP4, MOV or WebM video."));
  if (purpose === 'SOURCE') {
    if (file.size > SOURCE_VIDEO_MAX_BYTES) throw new Error(tr("That video is over 4 GB. Add it by link instead."));
    return contentType;
  }
  if (file.size > VIDEO_MAX_BYTES) throw new Error(tr("That video is over 500 MB. Trim it or choose a shorter one."));
  return contentType;
}

/**
 * Uploads straight to storage: reserve → PUT the file to the signed URL (with progress)
 * → confirm. Resolves to the URL to submit. XHR rather than fetch, for upload progress.
 */
export async function uploadVideo(
  api: ZeyooApi,
  file: File,
  onProgress: (fraction: number) => void,
  purpose: VideoPurpose = 'SUBMISSION',
): Promise<UploadedVideo> {
  const contentType = checkVideoFile(file, purpose);
  const ticket = await api.startVideoUpload({ contentType, size: file.size, purpose });
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', ticket.uploadUrl);
    Object.entries(ticket.uploadHeaders).forEach(([name, value]) => xhr.setRequestHeader(name, value));
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error(tr("The upload did not finish (status {status}). Try again.", { status: xhr.status })));
    xhr.onerror = () => reject(new Error(tr("The upload was interrupted. Check your connection and try again.")));
    xhr.send(file);
  });
  onProgress(1);
  return api.completeVideoUpload(ticket.id);
}
