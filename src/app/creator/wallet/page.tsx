import { CreatorWalletScreen } from '@/features/earnings/CreatorWalletScreen';

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return <CreatorWalletScreen initialTab={tab === 'perks' ? 'perks' : 'cash'} />;
}
