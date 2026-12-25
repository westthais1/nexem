import { useEffect, useRef, useState } from 'react';
import { Check, Shield, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { dailyWeek, showStreakExtras } from './daily-week';

type Props = {
  history: readonly string[];
  streak: number;
  bestStreak: number;
  shields: number;
  shieldDay?: string | null;
};

/** Receives committed values only; never awards or changes account progress. */
export function DailyWeekTracker({ history, streak, bestStreak, shields, shieldDay }: Props) {
  const [today, setToday] = useState<string | null>(null);
  const [tip, setTip] = useState<'shields' | 'milestones' | null>(null);
  const introduced = useRef(false);
  const extrasVisible = showStreakExtras(streak);
  useEffect(() => {
    setToday(new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date()));
  }, []);
  useEffect(() => {
    if (!extrasVisible || introduced.current) return;
    introduced.current = true;
    // Apresenta os escudos uma única vez por navegador, não a cada visita.
    try {
      if (window.localStorage.getItem('nexem-streak-intro')) return;
      window.localStorage.setItem('nexem-streak-intro', '1');
    } catch { return; }
    setTip('shields');
    const milestones = setTimeout(() => setTip('milestones'), 4000);
    const close = setTimeout(() => setTip(null), 8000);
    return () => { clearTimeout(milestones); clearTimeout(close); };
  }, [extrasVisible]);

  return <section className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-border py-4" aria-label="Sua semana de estudos">
    <div className="flex gap-1 sm:gap-2">
      {today && dailyWeek(history, today).map(day => <div key={day.day} className="flex w-10 flex-col items-center gap-1">
        <span className="text-xs text-muted-foreground">{day.label}</span>
        <div className="flex h-11 items-center justify-center">
          <span role="img" aria-label={`${day.day}: ${day.today ? 'hoje, ' : ''}${day.completed ? 'concluído' : day.future ? 'dia futuro' : day.today ? 'a fazer' : shieldDay === day.day ? 'protegido por escudo' : 'sem atividade'}`} aria-current={day.today ? 'date' : undefined}
            className={`flex shrink-0 items-center justify-center rounded-full border ${day.today ? 'h-10 w-10 border-2 border-primary ring-2 ring-primary/15 ring-offset-2 ring-offset-background' : 'h-8 w-8'} ${day.completed ? 'bg-highlight text-highlight-foreground' : day.future ? 'border-border/40 bg-transparent' : day.today ? 'bg-background' : 'border-muted bg-muted'} ${day.completed && !day.today ? 'border-highlight' : ''}`}>
            {day.completed && <Check aria-hidden="true" className="h-4 w-4" />}
          </span>
        </div>
        <span className={`h-4 text-xs font-semibold ${day.today ? 'text-primary' : 'text-muted-foreground'}`}>{day.today ? 'Hoje' : ''}</span>
      </div>)}
    </div>
    {extrasVisible && <TooltipProvider delayDuration={150}>
      <div className="flex flex-col gap-2">
        <Tooltip open={tip === 'shields'} onOpenChange={open => setTip(open ? 'shields' : null)}>
          <TooltipTrigger asChild><Button variant="ghost" size="sm" className="h-8 justify-start px-1 text-primary" onClick={() => setTip(tip === 'shields' ? null : 'shields')} aria-label="Sobre os escudos">
            <Shield aria-hidden="true" className="game-shield h-4 w-4" />{shields} {shields === 1 ? 'escudo' : 'escudos'}<Info aria-hidden="true" className="h-3 w-3" />
          </Button></TooltipTrigger>
          <TooltipContent side="bottom" collisionPadding={16} className="max-w-64">Um escudo protege sua sequência se você perder um dia.</TooltipContent>
        </Tooltip>
        <Tooltip open={tip === 'milestones'} onOpenChange={open => setTip(open ? 'milestones' : null)}>
          <TooltipTrigger asChild><Button variant="ghost" size="sm" className="h-8 justify-start gap-2 px-1" onClick={() => setTip(tip === 'milestones' ? null : 'milestones')} aria-label="Sobre os marcos da sequência">
            <span className="text-xs text-muted-foreground">Marcos</span>
            {[3, 7, 14, 30].map(days => <span key={days} className={`inline-flex items-center gap-0.5 text-xs ${bestStreak >= days ? 'text-primary' : 'text-muted-foreground'}`}>{days}{bestStreak >= days && <Check aria-hidden="true" className="h-3 w-3" />}</span>)}
            <Info aria-hidden="true" className="h-3 w-3" />
          </Button></TooltipTrigger>
          <TooltipContent side="bottom" collisionPadding={16} className="max-w-64">Chegue a 3, 7, 14 e 30 dias seguidos para ganhar recompensas.</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>}
  </section>;
}