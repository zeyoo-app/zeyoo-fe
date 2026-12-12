import { BrandDashboardScreen } from '@/features/campaigns/BrandDashboardScreen';

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return <BrandDashboardScreen initialTab={tab === 'perks' ? 'perks' : 'cash'} />;
}
