import { CampaignDetailBrandScreen } from '@/features/campaigns/CampaignDetailBrandScreen';

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ subscription?: string }>;
}) {
  const { id } = await params;
  const { subscription } = await searchParams;
  return (
    <CampaignDetailBrandScreen
      campaignId={id}
      returnedFromStripe={subscription === 'success'}
      placesApiKey={process.env.GOOGLE_PLACES_API_KEY || undefined}
    />
  );
}
