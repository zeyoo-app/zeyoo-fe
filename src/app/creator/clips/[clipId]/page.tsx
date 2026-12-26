import { ClipEditorScreen } from '@/features/clipping/ClipEditorScreen';

export default async function Page({ params }: { params: Promise<{ clipId: string }> }) {
  const { clipId } = await params;
  return <ClipEditorScreen clipId={clipId} />;
}
