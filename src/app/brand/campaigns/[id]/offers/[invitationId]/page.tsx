import { BrandOfferScreen } from '@/features/outreach/BrandOfferScreen';

export default async function Page({ params }: { params: Promise<{ id: string; invitationId: string }> }) {
  const { id, invitationId } = await params;
  return <BrandOfferScreen campaignId={id} invitationId={invitationId} />;
}
