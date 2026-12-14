'use client';

import { Button, Card, Switch } from '@/design-system';
import { tr } from '@/shared/i18n';

import { useMuteBrand, useMutedBrands, useOutreachSettings, useUpdateOutreachSettings } from './hooks';

/** "Receive offers from brands" and muted brands, for creators (spec §9). */
export function OutreachSettingsCard() {
  const settings = useOutreachSettings();
  const update = useUpdateOutreachSettings();
  const mutes = useMutedBrands();
  const mute = useMuteBrand();
  const receiving = settings.data?.receiveBrandOffers ?? true;

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-text">{tr('Receive offers from brands')}</p>
          <p className="text-xs text-text-muted">
            {tr('Brands can invite you to campaigns and negotiate a rate on Zeyoo. No pushes between 22:00 and 08:00 your time.')}
          </p>
        </div>
        <Switch
          checked={receiving}
          onChange={() => update.mutate({ receiveBrandOffers: !receiving })}
          label={tr('Receive offers from brands')}
        />
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-text">{tr('Muted brands')}</p>
        {(mutes.data ?? []).length === 0 ? (
          <p className="text-xs text-text-muted">{tr('You haven’t muted any brands.')}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {mutes.data!.map((brand) => (
              <li key={brand.organizationId} className="flex items-center justify-between gap-2">
                <span className="text-sm text-text">{brand.name}</span>
                <Button
                  size="sm"
                  variant="secondary"
                  fullWidth={false}
                  disabled={mute.isPending}
                  onClick={() => mute.mutate({ organizationId: brand.organizationId, mute: false })}
                >
                  {tr('Unmute')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
