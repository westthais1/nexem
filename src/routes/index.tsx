import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MissionPanel } from "@/components/MissionPanel";
import { StreakWeek, useGameState } from "@/components/GameProgress";
import { useMistakeCounts } from "@/hooks/use-mistakes";
import { DailyFoxPath } from "@/components/DailyFoxPath";
import { MASTERY_QUERY_KEY, fetchMasteryProgress } from "@/lib/mastery-progress";
import { useSubscription } from '@/hooks/use-subscription';
import { Button } from '@/components/ui/button';
import { Lock, CalendarDays, NotebookPen, Target, PenLine, BookOpen, History, TrendingDown } from 'lucide-react';
import { useServerFn } from '@tanstack/react-start';
import { getDashboardData, type DashboardData } from '@/lib/stats.functions';
import { planToday, weekdayNamePt } from '@/lib/next-steps';
import { AREA_INFO } from '@/lib/stats-areas';
import { AREA_LABELS } from '@/lib/student-onboarding';
import { XP_LABELS, type XpSource } from '@/lib/xp';
import { subjectOf } from '@/lib/mastery';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

function useFirstName() {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void supabase.auth.getUser().then(async ({ data }) => {
      const user = data.user;
      if (!user || !alive) return;
      const { data: prof } = await supabase.from('profiles').select('display_name').eq('id', user.id).maybeSingle();
      const meta = user.user_metadata as Record<string, unknown> | null;
      const full = (prof?.display_name || meta?.['full_name'] || meta?.['name'] || (user.email ?? '').split('@')[0]) as string;
      if (alive) setName(full.trim().split(/\s+/)[0] || null);
    });
    return () => { alive = false; };
  }, []);
  return name;
}


export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Nexem" },
      {
        name: "description",
        content: "Desafio diário, metas de domínio e progresso adaptativo no seu tutor de IA para o ENEM.",
      },
      { property: "og:title", content: "Dashboard — Nexem" },
      {
        property: "og:description",
        content: "Desafio diário, metas de domínio e progresso adaptativo no Nexem.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <main className="w-full flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 md:px-10 md:py-12">
        <TodaySection />
        <DailyFoxPath className="mt-8" />
        <TutorNexCard />
        <QuickActions />
      </div>
    </main>
  );
}

/** Card "Treine com Tutor Nex" — entrada para os Níveis de Maestria por matéria, com barra de progresso total. */
function TutorNexCard() {
  const { isPremium, openUpgrade } = useSubscription();
  const masteryQuery = useQuery({ queryKey: MASTERY_QUERY_KEY, queryFn: fetchMasteryProgress });
  const total = masteryQuery.data?.totalRespondidas ?? 0;


  const goal = 250;
  const pct = Math.min(100, Math.max(2, Math.round((total / goal) * 100)));
  const hue = (total * 3) % 360;

  return (
    <section className="mt-4 overflow-hidden rounded-2xl border border-border bg-card card-glow">
      <div className="relative grid gap-6 p-6 md:grid-cols-[1fr_auto] md:items-center md:p-8">
        <div className="relative">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              className="text-xl font-semibold text-foreground md:text-2xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Treine com Tutor Nex
            </h2>
            <p className="flex items-baseline gap-1 text-xs text-muted-foreground">
              <span className="text-2xl font-semibold text-accent">{total}</span>
              de {goal} questões rumo ao domínio
            </p>
          </div>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            15 trilhas de matéria em três etapas — Fundações, Aprofundamento e Domínio Avançado.
            Blocos de 5 questões que calibram sua proficiência e destravam etapas mais avançadas, no estilo TRI do ENEM.
          </p>
          <div className="mt-4 h-4 w-full overflow-hidden rounded-full bg-background/60">
            <div
              className="relative h-4 overflow-hidden rounded-full transition-all duration-1000"
              style={{
                width: `${pct}%`,
                background: "linear-gradient(90deg, var(--primary), var(--accent))",
                filter: `hue-rotate(${hue}deg)`,
                boxShadow: "0 0 18px -4px var(--primary)",
              }}
            >
              <span className="mastery-progress-shine absolute inset-y-0 w-16" />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {["Matemática", "Natureza", "Humanas", "Linguagens"].map((t) => (
              <span key={t} className="rounded-full border border-border bg-background/40 px-3 py-1 text-xs font-medium text-muted-foreground">
                {t}
              </span>
            ))}
          </div>
        </div>
        {isPremium ? <Link
          to="/simulado"
          className="relative inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90"
        >
          Começar treino
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </Link>
        : <Button className="relative" size="lg" onClick={openUpgrade}><Lock /> Desbloquear Nexem Pro</Button>}
      </div>
    </section>
  );
}

function useDashboard() {
  const fn = useServerFn(getDashboardData);
  return useQuery({ queryKey: ['dashboard-data'], queryFn: () => fn(), staleTime: 30_000 });
}

const linkCls = "mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline";

/** O dia do estudante: o desafio em destaque e, abaixo, a semana, o plano e os erros que voltam. */
function TodaySection() {
  const firstName = useFirstName();
  const { data, isLoading, isError } = useDashboard();
  const game = useGameState();
  const mistakes = useMistakeCounts();
  const { isPremium, openUpgrade } = useSubscription();
  const weekday = weekdayNamePt();
  const doneToday = Boolean(game.data?.run?.completed) || Boolean(data?.desafioFeitoHoje);
  const due = mistakes.data?.hoje ?? 0;
  const dueCards = mistakes.data?.cartoes ?? 0;
  const next = data ? planToday(data.schedule, weekday, doneToday, due + dueCards) : null;
  const day = data?.schedule?.find((d) => d.day === weekday) ?? null;
  const session = day?.sessions[0];
  const card = "flex flex-col rounded-2xl border border-border bg-card p-6";
  return (
    <>
      <MissionPanel firstName={firstName} next={next} isPremium={isPremium} onUpgrade={openUpgrade} />
      <StreakWeek />
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <section className={card}>
          <h2 className="flex items-center gap-2 text-lg font-semibold"><CalendarDays className="h-5 w-5 text-primary" /> Plano de {weekday.toLowerCase()}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {isLoading
              ? 'Montando seu plano…'
              : isError
                ? 'Não conseguimos carregar seu plano agora.'
                : !data?.schedule?.length
                  ? 'Você ainda não tem um cronograma. Leva dois minutos para montar.'
                  : day && session
                    ? `${day.sessions.map((s) => AREA_LABELS[s.area]).join(' e ')}: ${session.topic}. ${day.hours}h, ${day.period.toLowerCase()}.`
                    : 'Dia livre no seu cronograma.'}
          </p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4">
            <Link to="/perfil" className={linkCls}>{data?.schedule?.length ? 'Ver cronograma →' : 'Montar cronograma →'}</Link>
            {data?.notaAlvo != null && <span className="mt-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground"><Target className="h-4 w-4 text-accent" /> Meta: <strong className="text-foreground">{data.notaAlvo}</strong></span>}
          </div>
        </section>
        <section className={card}>
          <h2 className="flex items-center gap-2 text-lg font-semibold"><NotebookPen className="h-5 w-5 text-primary" /> Caderno de Erros</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {mistakes.isPending
              ? 'Abrindo seu caderno…'
              : mistakes.isError
                ? 'Não conseguimos abrir seu caderno agora.'
                : due > 0
                  ? `${due === 1 ? '1 questão que você errou volta' : `${due} questões que você errou voltam`} hoje${dueCards > 0 ? `, mais ${dueCards} ${dueCards === 1 ? 'flashcard' : 'flashcards'}` : ''}.`
                  : dueCards > 0
                    ? `${dueCards === 1 ? '1 flashcard do seu material volta' : `${dueCards} flashcards dos seus materiais voltam`} hoje.`
                  : mistakes.data && mistakes.data.agendadas + mistakes.data.dominadas > 0
                    ? `Tudo em dia. ${mistakes.data.agendadas} na fila, ${mistakes.data.dominadas} ${mistakes.data.dominadas === 1 ? 'dominada' : 'dominadas'}.`
                    : 'As questões que você errar no desafio voltam aqui para revisar.'}
          </p>
          <Link to="/erros" className={`${linkCls} mt-auto pt-4`}>{due + dueCards > 0 ? 'Revisar agora →' : 'Abrir caderno →'}</Link>
        </section>
      </div>
    </>
  );
}

type ContinueTarget = { desc: string; to: '/desafio' | '/simulado' | '/redacao' | '/full-simulado' | '/materiais'; subject?: string | undefined };
function activityLink(d: DashboardData): ContinueTarget | null {
  const a = d.ultimaAtividade;
  if (!a) return null;
  const nome = XP_LABELS[a.kind as XpSource] ?? 'Atividade';
  const desc = `${nome}${a.subject ? ` · ${a.subject}` : ''} · ${new Date(a.data).toLocaleDateString('pt-BR')}`;
  if (a.kind === 'redacao') return { desc, to: '/redacao' };
  if (a.kind === 'provaCompleta') return { desc, to: '/full-simulado' };
  if (a.kind === 'materialEtapa') return { desc, to: '/materiais' };
  if (a.kind === 'desafioDiario') return { desc, to: '/desafio' };
  return { desc, to: '/simulado', subject: subjectOf(a.subject, null)?.slug };
}

function QuickActions() {
  const { data } = useDashboard();
  if (!data) return null;
  const last = activityLink(data);
  const weak = data.areaMaisFraca;
  const card = "flex flex-col rounded-2xl border border-border bg-card p-6 card-glow";
  const icon = "inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary";
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold text-foreground">Continue de onde parou</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {last && (
          <div className={card}>
            <span className={icon}><History className="h-5 w-5" /></span>
            <h3 className="mt-4 text-base font-semibold text-foreground">Última atividade</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{last.desc}</p>
            {last.to === '/simulado'
              ? <Link to="/simulado" search={{ subject: last.subject }} className={linkCls}>Continuar →</Link>
              : <Link to={last.to} className={linkCls}>Continuar →</Link>}
          </div>
        )}
        <div className={card}>
          <span className={icon}><TrendingDown className="h-5 w-5" /></span>
          <h3 className="mt-4 text-base font-semibold text-foreground">{weak ? `Área mais fraca: ${AREA_INFO[weak.key].name}` : 'Descubra sua área mais fraca'}</h3>
          <p className="mt-1.5 text-sm text-muted-foreground">{weak ? `${weak.pct}% de acertos em ${weak.total} questões.` : 'Responda questões no Desafio Diário para ver onde focar.'}</p>
          {weak ? <Link to="/simulado" search={{ subject: AREA_INFO[weak.key].subject }} className={linkCls}>Treinar →</Link> : <Link to="/desafio" className={linkCls}>Ir para o Desafio Diário →</Link>}
        </div>
        <div className={card}>
          <span className={icon}><PenLine className="h-5 w-5" /></span>
          <h3 className="mt-4 text-base font-semibold text-foreground">{data.ultimaRedacao ? 'Sua última redação' : 'Redação Inteligente'}</h3>
          <p className="mt-1.5 text-sm text-muted-foreground">{data.ultimaRedacao ? `${data.ultimaRedacao.tema} · ${data.ultimaRedacao.nota} pontos` : 'Você ainda não corrigiu nenhuma redação.'}</p>
          <Link to="/redacao" className={linkCls}>{data.ultimaRedacao ? 'Ver na Redação →' : 'Escrever uma redação →'}</Link>
        </div>
        {data.ultimoMaterial && (
          <div className={card}>
            <span className={icon}><BookOpen className="h-5 w-5" /></span>
            <h3 className="mt-4 text-base font-semibold text-foreground">Material recente</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{data.ultimoMaterial.title}</p>
            <Link to="/materiais" className={linkCls}>Abrir Meus Materiais →</Link>
          </div>
        )}
      </div>
    </section>
  );
}
