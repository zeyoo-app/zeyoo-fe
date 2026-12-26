import { Suspense } from 'react';

import { ProgressScreen } from '@/features/gamification/ProgressScreen';

export default function Page() {
  return (
    <Suspense>
      <ProgressScreen />
    </Suspense>
  );
}
