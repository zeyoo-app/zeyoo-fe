import { SubscriptionScreen } from '@/features/profile/SubscriptionScreen';

export default async function Page({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  const { checkout } = await searchParams;
  return <SubscriptionScreen returnedFromCheckout={checkout === 'success'} />;
}
