import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Award } from 'lucide-react';
import { DailyMissionCard } from '@/components/DailyMissionCard';
import { getGameState, setWeeklyGoal } from '@/lib/gamification.functions';
import { ACHIEVEMENTS } from '@/lib/gamification';
import { useXp } from '@/hooks/use-xp';
import { XP_EVENT, readXpState, syncXpFromAccount } from '@/lib/xp';
import { DailyWeekTracker } from '@/components/DailyWeekTracker';
import { Button } from '@/components/ui/button';

export const GAME_QUERY_KEY = ['student-game'];
export function useGameState() {
  const get = useServerFn(getGameState);
  return useQuery({queryKey:GAME_QUERY_KEY,queryFn:() => get(),staleTime:30_000,retry:false});
}
/** Um só ouvinte para o app todo: atualiza o jogo quando o XP da conta muda de verdade. */
export function GameSync() {
  const client = useQueryClient();
  useEffect(() => {
    let total = readXpState().totalXp;
    const changed = () => { void client.invalidateQueries({queryKey:GAME_QUERY_KEY}); void client.invalidateQueries({queryKey:['dashboard-data']}); void client.invalidateQueries({queryKey:['student-stats']}); void syncXpFromAccount(true); };
    const xpChanged = () => { const now = readXpState().totalXp; if (now === total) return; total = now; void client.invalidateQueries({queryKey:GAME_QUERY_KEY}); };
    window.addEventListener('nexem-game-change',changed);
    window.addEventListener(XP_EVENT,xpChanged);
    return () => { window.removeEventListener('nexem-game-change',changed); window.removeEventListener(XP_EVENT,xpChanged); };
  },[client]);
  return null;
}
const missions = [
  {key:'combo3',title:'Acerte 3 seguidas',target:3},
  {key:'boss',title:'Conclua o chefe final',target:2},
  {key:'review',title:'Revise 1 erro no Tutor',target:1},
];
export function DailyMissions() {
  const game = useGameState();
  if (!game.data) return null;
  return <section className="mt-6 border-t border-border pt-5" aria-label="Missões do dia"><h2 className="text-base font-semibold">Missões do dia</h2><ul className="mt-3 grid gap-3 sm:grid-cols-3">{missions.map(m => {
    const saved = game.data.missions.find(s => s.mission_key===m.key);
    return <DailyMissionCard key={m.key} title={m.title} progress={saved?.progress ?? 0} target={m.target} completed={Boolean(saved?.rewarded_at)} />;
  })}</ul></section>;
}
export function StreakWeek() {
  const xp = useXp();
  const game = useGameState();
  return <DailyWeekTracker history={xp.history} streak={xp.streak} bestStreak={xp.bestStreak} shields={game.data?.shields ?? 0} shieldDay={game.data?.shieldDay ?? null} />;
}
/** Meta semanal e medalhas, mostradas só no perfil. */
export function GameOverview() {
  const game = useGameState();
  const save = useServerFn(setWeeklyGoal);
  const client = useQueryClient();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [seenMedals,setSeenMedals] = useState<string[] | null>(null);
  const [newMedals,setNewMedals] = useState<string[]>([]);
  useEffect(() => {
    if (!game.data) return;
    const keys = game.data.achievements.map(a => a.achievement_key);
    if (seenMedals === null) { setSeenMedals(keys); return; }
    const added = keys.filter(key => !seenMedals.includes(key));
    if (added.length) { setNewMedals(added); setSeenMedals(keys); }
  }, [game.data,seenMedals]);
  useEffect(() => {
    if (!newMedals.length) return;
    const timer = setTimeout(() => setNewMedals([]),1500);
    return () => clearTimeout(timer);
  }, [newMedals]);
  if (game.isError) return <p role="alert" className="mt-6 text-sm text-destructive">Não conseguimos carregar suas conquistas. <Button variant="link" onClick={() => void game.refetch()}>Tenta de novo</Button></p>;
  if (!game.data) return <p role="status" className="mt-6 text-sm text-muted-foreground">Buscando suas conquistas…</p>;
  const d = game.data;
  const ratio = Math.min(1,d.weeklyXp/d.weeklyGoal);
  async function changeGoal(goal:100|200|300) {
    setBusy(true); setError('');
    try { await save({data:{goal}}); await client.invalidateQueries({queryKey:GAME_QUERY_KEY}); } catch { setError('Sua meta não salvou. Tenta de novo?'); } finally { setBusy(false); }
  }
  const earned = new Map(d.achievements.map(a => [a.achievement_key,a.earned_at]));
  return <section aria-labelledby="conquistas" className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-center gap-4"><svg role="img" aria-label={`Meta semanal: ${d.weeklyXp} de ${d.weeklyGoal} XP`} width="72" height="72" viewBox="0 0 72 72"><circle cx="36" cy="36" r="29" fill="none" strokeWidth="7" className="stroke-secondary"/><circle cx="36" cy="36" r="29" fill="none" strokeWidth="7" className="game-ring-fill stroke-primary" strokeDasharray={182.2} strokeDashoffset={182.2*(1-ratio)} transform="rotate(-90 36 36)"/><text x="36" y="41" textAnchor="middle" className="fill-foreground text-sm font-semibold">{Math.round(ratio*100)}%</text></svg><div><h2 className="text-lg font-semibold">Meta da semana</h2><p className="text-sm text-muted-foreground">{d.weeklyXp} de {d.weeklyGoal} XP desde segunda</p></div></div>
      <div className="flex gap-2" role="group" aria-label="Escolher meta semanal">{([100,200,300] as const).map(goal => <Button key={goal} variant={d.weeklyGoal===goal ? 'default':'outline'} disabled={busy} aria-pressed={d.weeklyGoal===goal} onClick={() => void changeGoal(goal)}>{goal} XP</Button>)}</div>
      {error && <p role="alert" className="w-full text-sm text-destructive">{error}</p>}
    </div>
    <div><h2 id="conquistas" className="text-xl font-semibold">Conquistas <span className="font-normal text-muted-foreground tabular-nums">{d.achievements.length} de {Object.keys(ACHIEVEMENTS).length}</span></h2>
    <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(ACHIEVEMENTS).map(([key,medal]) => {
      const at = earned.get(key);
      return <li key={key} className={`relative flex items-start gap-3 overflow-hidden rounded-2xl border p-4 ${newMedals.includes(key) ? 'medal-new game-pop' : ''} ${at ? 'border-highlight/50 bg-highlight/10' : 'border-border bg-card'}`}><Award aria-hidden="true" className={`h-7 w-7 shrink-0 ${at ? 'text-accent' : 'text-muted-foreground/60'}`}/><div><p className="text-sm font-semibold">{medal.title}</p><p className="mt-0.5 text-sm text-muted-foreground">{at ? `Conquistada em ${new Date(at).toLocaleDateString('pt-BR')}` : medal.description}</p></div></li>;
    })}</ul></div>
  </section>;
}
