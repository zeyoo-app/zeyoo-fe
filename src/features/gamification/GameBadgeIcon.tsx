import {
  BadgeCheck,
  Crown,
  Eye,
  Flame,
  Gift,
  Heart,
  MapPin,
  Rocket,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  type LucideIcon,
} from 'lucide-react';

import { cn } from '@/design-system';

const ICONS: Record<string, LucideIcon> = {
  sparkles: Sparkles,
  shield: ShieldCheck,
  trophy: Trophy,
  eye: Eye,
  rocket: Rocket,
  check: BadgeCheck,
  pin: MapPin,
  star: Star,
  heart: Heart,
  flame: Flame,
  crown: Crown,
  gift: Gift,
};

export const BADGE_ICONS = Object.keys(ICONS);

/** A badge's picture; dimmed until it is earned. */
export function GameBadgeIcon({ icon, earned = true, size = 'md' }: { icon: string; earned?: boolean; size?: 'sm' | 'md' }) {
  const Icon = ICONS[icon] ?? Star;
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full',
        size === 'sm' ? 'size-7' : 'size-12',
        earned ? 'bg-primary/15 text-green-text' : 'bg-surface-raised text-text-tertiary',
      )}
    >
      <Icon className={size === 'sm' ? 'size-4' : 'size-6'} aria-hidden />
    </span>
  );
}
