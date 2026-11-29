import { Flame } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Only reflects the committed streak; never changes it. */
export function StreakFlame({ days, className }: { days: number; className?: string }) {
  return <Flame aria-hidden="true" className={cn('shrink-0', className, days > 0 ? 'game-flame fill-highlight text-highlight' : 'fill-none text-muted-foreground')} />;
}