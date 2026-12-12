import { VoucherScreen } from '@/features/perks/VoucherScreen';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <VoucherScreen voucherId={id} />;
}
