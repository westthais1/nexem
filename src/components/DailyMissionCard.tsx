import { useEffect, useRef, useState } from 'react';
import { Check, Target } from 'lucide-react';
import { AnimatedProgress } from '@/components/GameEffects';

/** Animation follows a confirmed reward transition, never a client score. */
export function DailyMissionCard({ title, progress, target, completed }: { title: string; progress: number; target: number; completed: boolean }) {
  const previous = useRef(completed);
  const [celebrate, setCelebrate] = useState(false);
  useEffect(() => {
    const newlyCompleted = completed && !previous.current;
    previous.current = completed;
    if (!newlyCompleted) return;
    setCelebrate(true);
    const timer = setTimeout(() => setCelebrate(false), 1100);
    return () => clearTimeout(timer);
  }, [completed]);

  return <li className={`relative rounded-lg border bg-card p-3 ${completed ? 'border-highlight/40' : 'border-border'}`}>
    <div className="flex items-center justify-between gap-2">
      <span className="text-sm font-medium">{title}</span>
      {completed ? <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-highlight text-highlight-foreground"><Check aria-label="Missão concluída" className={`h-4 w-4 ${celebrate ? 'mission-check' : ''}`} /></span> : <Target aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />}
    </div>
    <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground"><span>{progress}/{target}</span><span className={completed ? 'font-semibold text-foreground' : ''}>{completed ? '+10 XP recebido' : '+10 XP'}</span></div>
    <AnimatedProgress label={title} className="mission-progress mt-2 h-1.5 w-full" value={progress} max={target} />
    {celebrate && <span aria-hidden="true" className="mission-xp pointer-events-none absolute right-3 top-1 rounded-full bg-highlight px-2 py-1 text-xs font-bold text-highlight-foreground">+10 XP</span>}
  </li>;
}