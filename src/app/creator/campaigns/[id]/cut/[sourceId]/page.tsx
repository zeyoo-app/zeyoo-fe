import { CutClipScreen } from '@/features/clipping/CutClipScreen';

export default async function Page({ params }: { params: Promise<{ id: string; sourceId: string }> }) {
  const { id, sourceId } = await params;
  return <CutClipScreen campaignId={id} sourceId={sourceId} />;
}
