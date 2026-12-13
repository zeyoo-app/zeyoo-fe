import { connection } from 'next/server';

import { CreateCampaignScreen } from '@/features/campaigns/CreateCampaignScreen';

export default async function Page() {
  // Read at request time, so the key can be set or rotated without a rebuild. Without
  // it the optional "Where" step is hidden.
  await connection();
  return <CreateCampaignScreen placesApiKey={process.env.GOOGLE_PLACES_API_KEY || undefined} />;
}
