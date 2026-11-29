import { Flame, Coins } from "lucide-react";
import { useXp } from "@/hooks/use-xp";
import { levelTitle } from '@/lib/gamification';
import { AnimatedProgress } from '@/components/GameEffects';

/** Barra estilo Duolingo: chama da sequência, nível e XP, no topo das páginas do app. */
export function StatPills({ className }: { className?: string }) {
  const xp = useXp();
  return <StatPillsDisplay xp={xp} {...(className ? { className } : {})} />;
}

export function StatPillsDisplay({ xp, className }: { xp: ReturnType<typeof useXp>; className?: string }) {
  return (
    <div aria-label="Seu progresso" className={`flex shrink-0 flex-wrap items-center justify-end gap-2 ${className ?? ""}`}>
      {/* Sequência */}
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 shadow-sm" aria-label={`${xp.streak} dias de sequência`}>
        <Flame aria-hidden="true" className={`game-flame h-4 w-4 ${xp.streak > 0 ? "text-highlight" : "text-muted-foreground"}`} />
        <span key={xp.streak} className="game-number-pop text-sm font-bold tabular-nums text-foreground">{xp.streak}</span>
      </span>

      {/* Nível */}
      <span className="inline-flex flex-col rounded-lg border border-border bg-card px-3 py-1.5 shadow-sm" title={`${levelTitle(xp.level)} · ${xp.xpParaProximo-xp.xpNoNivel} XP para o próximo nível`}>
        <span className="whitespace-nowrap text-sm font-bold tabular-nums text-foreground">
          Nível {xp.level} · {levelTitle(xp.level)}
        </span>
        <AnimatedProgress label="Progresso do nível" max={xp.xpParaProximo} value={xp.xpNoNivel} className="mt-1 h-1 w-full"/>
      </span>

      {/* XP */}
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 shadow-sm">
        <Coins aria-hidden="true" className="h-4 w-4 shrink-0 text-accent" />
        <span className="text-sm font-bold tabular-nums text-foreground">{xp.totalXp}</span>
      </span>
    </div>
  );
}
