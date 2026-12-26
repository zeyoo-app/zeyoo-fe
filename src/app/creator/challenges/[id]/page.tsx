import { ChallengeScreen } from '@/features/gamification/ChallengeScreen';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ChallengeScreen challengeId={id} />;
}
