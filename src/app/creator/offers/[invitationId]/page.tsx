import { CreatorOfferScreen } from '@/features/outreach/CreatorOfferScreen';

export default async function Page({ params }: { params: Promise<{ invitationId: string }> }) {
  const { invitationId } = await params;
  return <CreatorOfferScreen invitationId={invitationId} />;
}
