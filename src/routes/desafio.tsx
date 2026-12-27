import { useEffect, useMemo, useRef, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, X, Sparkles, Loader2, Star, Swords, RotateCcw, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DailyFoxQuestion } from '@/components/DailyFoxQuestion';
import { DailyFoxPath, PATH_QUERY_KEY } from '@/components/DailyFoxPath';
import { AnswerBurst, BossEntrance, ChestReward, ComboBadge, CountUp } from '@/components/GameEffects';
import { DailyQuestTrail } from '@/components/DailyQuestTrail';
import { DailyMissions, useGameState, GAME_QUERY_KEY } from '@/components/GameProgress';
import { TutorChat } from '@/components/TutorChat';
import { ConfettiBurst } from '@/components/LevelUpCelebration';
import { answerDailyChallenge, startDailyChallenge, type GameRun } from '@/lib/gamification.functions';
import { gradeDaily } from '@/lib/daily-diagnosis';
import { type DailyQuestion } from '@/lib/daily-challenge';
import { averageTheta, fetchProgress } from '@/lib/progress';
import { syncXpFromAccount } from '@/lib/xp';
import { useXp } from '@/hooks/use-xp';
import { planToday, weekdayNamePt } from '@/lib/next-steps';
import { getDashboardData } from '@/lib/stats.functions';
import { MaterialLink } from '@/components/MaterialLink';
import { NextAction } from '@/components/MissionPanel';
import { WEEK_KEY } from '@/components/WeekCard';
import { useSubscription } from '@/hooks/use-subscription';
import { EstimatedProficiency } from '@/components/EstimatedProficiency';
import { useAnswerKeys } from '@/hooks/use-answer-keys';
import { MISTAKES_KEY, useMistakeCounts } from '@/hooks/use-mistakes';
import { scrollContentTop } from '@/lib/scroll';
import { KeyboardHint } from '@/components/KeyboardHint';
import { DailyMaterialCards } from '@/components/FlashcardReview';
import { ShareResult } from '@/components/ShareResult';
import { shareText } from '@/lib/share-result';
import { ChallengeNex, NexMascot } from '@/components/NexMascot';
import { LEARNING_PROFILE_KEY } from '@/components/LearningProfileCard';

export const Route = createFileRoute('/desafio')({
  head: () => ({ meta: [
    { title:'Desafio Diário — Jornada Nexem' },
    { name:'description',content:'Sua jornada diária de 10 questões: aquecimento, chefe final, missões, XP e conquistas salvos na sua conta Nexem.' },
    { property:'og:title',content:'Desafio Diário — Jornada Nexem' },
    { property:'og:description',content:'Avance por 10 questões, mantenha sua sequência e conquiste o baú diário no Nexem.' },
    { property:'og:type',content:'website' },{ name:'twitter:card',content:'summary_large_image' },
  ] }), component:DesafioPage,
});
const LETTERS = ['A','B','C','D','E'] as const;
type Letter = typeof LETTERS[number];
function optionText(q:DailyQuestion,letter:Letter) { return ({A:q.opcao_a,B:q.opcao_b,C:q.opcao_c,D:q.opcao_d,E:q.opcao_e})[letter]; }
const missedOf = (run:GameRun) => run.questions.filter((_,i) => run.answers[i] && !run.answers[i]?.correto);
function DesafioPage() {
  const game=useGameState(); const xp=useXp(); const client=useQueryClient();
  const start=useServerFn(startDailyChallenge); const answer=useServerFn(answerDailyChallenge);
  const progress=useQuery({queryKey:['nexem_user_progress'],queryFn:fetchProgress,staleTime:60_000});
  const [run,setRun]=useState<GameRun|null>(null); const [index,setIndex]=useState(0);
  const [selected,setSelected]=useState<Letter|null>(null); const [busy,setBusy]=useState(false); const [error,setError]=useState('');
  const [tutorOpen,setTutorOpen]=useState(false); const [hintToken,setHintToken]=useState(0); const [reviewQ,setReviewQ]=useState<DailyQuestion|null>(null);
  const [celebrate,setCelebrate]=useState(false); const [feedbackXp,setFeedbackXp]=useState(0);
  useEffect(() => { if (game.data?.run && (!run || game.data.run.answers.length>run.answers.length || game.data.run.missionXp!==run.missionXp)) { setRun(game.data.run); if (!run) setIndex(game.data.run.answers.length); } },[game.data,run]);
  useEffect(() => { if (!celebrate) return; const timer=setTimeout(() => setCelebrate(false),1500); return () => clearTimeout(timer); },[celebrate]);
  const current=run?.questions[index]; const confirmed=Boolean(run?.answers[index]); const done=Boolean(run?.completed && index>=10);
  const theta=run ? averageTheta(run.thetas) : progress.data ? averageTheta(progress.data.tracks) : 50;
  const result=useMemo(() => run ? gradeDaily(run.answers,averageTheta(run.thetas)) : null,[run]);
  const missed=useMemo(() => run ? missedOf(run) : [],[run]);
  const dashFn=useServerFn(getDashboardData); const dash=useQuery({queryKey:['dashboard-data'],queryFn:() => dashFn(),staleTime:30_000,enabled:done});
  const counts=useMistakeCounts().data; const {isPremium,openUpgrade}=useSubscription();
  const nextStep=dash.data ? planToday(dash.data.schedule,weekdayNamePt(),true,(counts?.hoje ?? 0)+(counts?.cartoes ?? 0)) : null;
  async function refresh() {
    await Promise.all([syncXpFromAccount(true),client.invalidateQueries({queryKey:GAME_QUERY_KEY}),client.invalidateQueries({queryKey:PATH_QUERY_KEY}),client.invalidateQueries({queryKey:['dashboard-data']}),client.invalidateQueries({queryKey:MISTAKES_KEY}),client.invalidateQueries({queryKey:LEARNING_PROFILE_KEY}),client.invalidateQueries({queryKey:['student-stats']}),client.invalidateQueries({queryKey:['tri-estimate']}),client.invalidateQueries({queryKey:['nexem_user_progress']}),client.invalidateQueries({queryKey:WEEK_KEY})]);
  }
  async function begin() {
    if (busy) return; setBusy(true);setError('');
    try { const saved=await start();setRun(saved);setIndex(saved.answers.length);setSelected(null);await client.invalidateQueries({queryKey:GAME_QUERY_KEY}); } catch(e) { setError(e instanceof Error ? e.message : 'Não rolou começar o desafio. Tenta de novo?'); } finally {setBusy(false);}
  }
  async function confirm() {
    if (busy || !selected || confirmed || !run) return;
    setBusy(true);setError('');
    try {
      const saved=await answer({data:{index,letter:selected}});setRun(saved);setFeedbackXp(saved.answers[index]?.xp ?? 0);
      await refresh();
    } catch(e) {setError(e instanceof Error ? e.message : 'Sua resposta não chegou. Tenta mandar de novo.');} finally {setBusy(false);}
  }
  // Ao avançar, a próxima questão já aparece inteira, sem o aluno precisar rolar a tela.
  const advanced=useRef(false);
  useEffect(() => { if (done && advanced.current) { advanced.current=false; scrollContentTop(); } },[done]);
  const questionRef=useRef<HTMLElement>(null);
  useEffect(() => {
    if (!advanced.current || !questionRef.current) return;
    advanced.current=false;
    questionRef.current.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  },[index]);
  function next() { advanced.current=true;  if(index===9 && run?.stars===3) setCelebrate(true);setIndex(i => i+1);setSelected(null);setFeedbackXp(0);setTutorOpen(false);setHintToken(0); }
  function openTutor(q:DailyQuestion) {setReviewQ(q);setTutorOpen(true);setHintToken(t => t+1);}
  useAnswerKeys({enabled:Boolean(run && current && !done && !tutorOpen && !busy),onPick:letter => {if (!confirmed) setSelected(letter);},onEnter:() => {if (confirmed) next(); else void confirm();}});
  return <main className="w-full flex-1 overflow-y-auto"><div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 md:py-10">
    {!done && <h1 className="text-3xl font-semibold">Desafio de hoje</h1>}
    {(game.isPending || progress.isPending) && <p role="status" className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 motion-safe:animate-spin"/>Montando sua jornada…</p>}
    {(error || game.isError) && <div role="alert" className="mt-5 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm"><p>{error || 'Não conseguimos carregar o desafio.'}</p>{game.isError && <Button variant="outline" className="mt-2" onClick={() => void game.refetch()}><RotateCcw className="h-4 w-4"/>Tenta de novo</Button>}</div>}
    {game.data && !run && <section className="mt-6 rounded-3xl border border-border bg-card p-5 sm:p-8">
      <ChallengeNex phase="ready"/>
      <ol className="mt-6 grid gap-3 sm:grid-cols-3">{[['2','de aquecimento'],['6','no seu nível'],['2','de chefe final']].map(([n,label]) => <li key={label} className="flex items-baseline gap-2 rounded-xl bg-secondary px-4 py-3"><strong className="font-display text-2xl text-primary">{n}</strong><span className="text-sm">{label}</span></li>)}</ol>
      <p className="mt-4 text-sm text-muted-foreground">São uns 15 minutos. Dá para parar e voltar, e nenhum erro bloqueia o caminho até o baú.</p>
      <Button className="challenge-start mt-6 w-full sm:w-auto" size="lg" disabled={busy || !progress.data} onClick={() => void begin()}>{busy ? <Loader2 className="motion-safe:animate-spin"/> : <Swords/>}{busy ? 'Preparando…' : 'Começar desafio'}</Button>
      <div className="mt-6 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground"><EstimatedProficiency value={theta}/></div>
    </section>}
    {game.data && !run && <DailyMissions/>}
    {run && !done && <DailyQuestTrail run={run} index={index}/>}
    {run && current && !done && <>
      <section key={index} ref={questionRef} className={`relative scroll-mt-4 mt-6 rounded-lg border border-border bg-card p-4 sm:p-6 ${index>=8 ? "boss-aura" : ""} ${index===8 ? "boss-shake" : ""}`}>{index===8 && <BossEntrance/>}<div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">Questão {index+1}/10 · {index<2 ? 'Aquecimento' : index<8 ? 'Seu ritmo' : 'Chefe final'}</p><p className="text-xs text-muted-foreground">{current.materia ?? current.area_conhecimento}</p></div>
        <div className="mt-3 flex min-h-8 justify-end"><ComboBadge combo={run.combo}/></div>
        <DailyFoxQuestion text={current.enunciado} mood={confirmed ? run.answers[index]?.correto ? 'celebrating' : 'encouraging' : selected ? 'thinking' : 'talking'}/>
        {current.imagem_url && <img src={current.imagem_url} alt="Imagem de apoio da questão" className="mx-auto mt-4 max-h-[420px] max-w-full rounded-lg object-contain"/>}
        <div role="group" aria-label="Alternativas" className="mt-5 space-y-3">{LETTERS.map(letter => {
          const correct=confirmed && current.resposta_correta===letter;
          const chosen=confirmed ? run.answers[index]?.letra===letter : selected===letter;
          return <Button key={`${index}-${letter}-${confirmed}`} data-answer-option variant="outline" aria-pressed={chosen} disabled={busy || confirmed} onClick={() => setSelected(letter)} className={`relative h-auto min-h-12 w-full justify-start whitespace-normal px-3 py-3 text-left font-normal ${correct ? 'answer-correct border-success bg-success/10' : confirmed && chosen ? 'game-shake border-answer-error/40 bg-muted' : chosen ? 'border-accent bg-accent/5' : ''}`}><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border text-xs font-semibold">{letter}</span><span className="min-w-0 flex-1">{optionText(current,letter)}</span>{correct && <AnswerBurst/>}{confirmed && chosen && feedbackXp>0 && <span aria-hidden="true" className="answer-xp pointer-events-none absolute right-3 top-0 rounded-full bg-highlight px-2 py-1 text-xs font-semibold text-highlight-foreground">+{feedbackXp} XP</span>}{correct ? <Check className="h-4 w-4 shrink-0" aria-label="Correta"/> : confirmed && chosen ? <X className="h-4 w-4 shrink-0" aria-label="Incorreta"/> : null}</Button>;
        })}</div>
        {confirmed && <div key={index} role="status" aria-live="polite" className={`mt-5 rounded-lg border p-4 motion-safe:animate-fade-in-up ${run.answers[index]?.correto ? 'border-success/40 bg-success/5' : 'border-answer-error/40 bg-answer-error/5'}`}><p className="flex flex-wrap items-center gap-2 font-semibold">{run.answers[index]?.correto ? <><Check className="h-5 w-5"/>Acertou!</> : <><X className="h-5 w-5"/>Continue: cada tentativa conta.</>}{feedbackXp>0 && <span className="rounded bg-highlight/20 px-2 py-0.5 text-sm text-foreground">+{feedbackXp} XP</span>}</p><p className="mt-2 text-sm text-muted-foreground">Resposta correta: {current.resposta_correta}. {current.explicacao ?? 'A explicação desta questão ainda não está disponível.'}</p>{!run.answers[index]?.correto && <MaterialLink question={current} className="mt-4"/>}</div>}
        <div className="mt-5 flex flex-wrap items-center gap-3"><Button size="lg" disabled={busy || (!confirmed && !selected)} onClick={() => confirmed ? next() : void confirm()}>{busy && <Loader2 className="motion-safe:animate-spin"/>}{confirmed ? index===9 ? 'Ver resultado' : 'Próxima questão' : 'Confirmar resposta'}</Button><Button size="lg" variant="outline" onClick={() => {setReviewQ(null);setTutorOpen(true);setHintToken(t => t+1);}}><Sparkles/>Pedir uma pista</Button><KeyboardHint/></div>
      </section><TutorChat key={`${run.day}-${index}`} open={tutorOpen} onOpenChange={setTutorOpen} question={current.enunciado} options={LETTERS.map(l => `${l}) ${optionText(current,l)}`)} area={current.area_conhecimento ?? 'ENEM'} explicacao={current.explicacao} materia={current.materia} hintToken={hintToken}/><div className="mt-6"><ChallengeNex phase="active" answered={run.answers.length}/></div><DailyMissions/>
    </>}
    {run && done && result && <section className="space-y-6">
      {celebrate && run.stars===3 && <ConfettiBurst pieces={30}/>}
      <div className="grid gap-6 rounded-3xl bg-primary p-5 text-primary-foreground sm:p-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"><div>
        <div className="flex items-center gap-4 sm:gap-6"><NexMascot mood="celebrating" size={96}/><div className="min-w-0"><div className="flex gap-1" role="img" aria-label={`${run.stars} de 3 estrelas`}>{[1,2,3].map(s => <Star key={s} aria-hidden="true" className={`h-6 w-6 ${s<=run.stars ? 'fill-highlight text-highlight' : 'text-primary-foreground/40'}`}/>)}</div><h1 className="mt-1 text-balance text-3xl font-bold leading-tight sm:text-4xl">Você acertou {result.acertos} de 10</h1><p className="mt-1 text-primary-foreground/85">+<CountUp value={run.baseXp+run.comboXp+run.chestXp+run.missionXp}/> XP · {xp.streak} {xp.streak===1 ? 'dia' : 'dias'} de sequência</p></div></div>
        <div className="mt-6"><NextAction next={nextStep} isPremium={isPremium} onUpgrade={openUpgrade} className="h-12 w-full whitespace-normal rounded-xl bg-background px-6 text-base font-semibold text-primary shadow-none hover:bg-background/90 sm:w-auto"/></div>
      </div><div className="rounded-2xl bg-card text-foreground"><ChestReward xp={run.chestXp}/></div></div>
      <section aria-labelledby="erros-hoje"><h2 id="erros-hoje" className="text-xl font-semibold">{missed.length ? 'O que você errou hoje' : 'Você acertou todas!'}</h2><p className="mt-1 text-sm text-muted-foreground">{missed.length ? <>Amanhã {missed.length===1 ? 'ela volta' : 'elas voltam'} no seu <Link to="/erros" className="font-semibold text-primary underline underline-offset-4">Caderno de Erros</Link>. Se quiser entender agora:</> : 'Seus acertos ajustam o nível do próximo desafio.'}</p>
        {missed.length>0 && <ul className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">{missed.map(q => <li key={q.id}><details className="group"><summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&::-webkit-details-marker]:hidden"><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{q.materia ?? q.area_conhecimento}</span><span className="block truncate text-sm text-muted-foreground">{q.enunciado}</span></span><ChevronDown aria-hidden="true" className="h-5 w-5 shrink-0 text-primary transition-transform group-open:rotate-180"/></summary><div className="space-y-3 px-4 pb-5 text-sm"><p className="whitespace-pre-line break-words leading-relaxed">{q.enunciado}</p><p><strong>Resposta: {q.resposta_correta}.</strong> {LETTERS.includes(q.resposta_correta as Letter) && optionText(q,q.resposta_correta as Letter)}</p>{q.explicacao && <p className="text-muted-foreground">{q.explicacao}</p>}<MaterialLink question={q}/><Button variant="outline" onClick={() => openTutor(q)}><Sparkles/>Entender com o Nex</Button></div></details></li>)}</ul>}
        {(result.possivelChute || result.padraoInconsistente) && <p className="mt-3 text-sm text-muted-foreground">Algumas respostas parecem ter sido no palpite. Só pelas letras não dá para ter certeza, então vale reler o raciocínio dos erros.</p>}
      </section>
      <DailyMaterialCards/>
      <DailyFoxPath/>
      <DailyMissions/>
      <div className="flex flex-col items-center gap-4 border-t border-border pt-6"><ShareResult text={shareText({day:run.day,answers:run.answers,streak:xp.streak})}/>
        <details className="w-full max-w-md text-sm"><summary className="min-h-11 cursor-pointer rounded-lg py-3 text-center font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">De onde veio o XP</summary><dl className="mt-2 space-y-2">{[['Conclusão e desempenho',run.baseXp],['Combos (máximo 15)',run.comboXp],['Baú diário',run.chestXp],['Missões concluídas',game.data?.run?.missionXp ?? run.missionXp]].map(([label,value]) => <div key={String(label)} className="flex justify-between border-b border-border py-1"><dt>{label}</dt><dd className="font-semibold">+{value} XP</dd></div>)}</dl><p className="mt-2 text-xs text-muted-foreground">Medalhas novas acrescentam +20 XP cada ao total da sua conta.</p></details></div>
      {reviewQ && <TutorChat key={`review-${reviewQ.id}`} open={tutorOpen} onOpenChange={setTutorOpen} question={reviewQ.enunciado} options={LETTERS.map(l => `${l}) ${optionText(reviewQ,l)}`)} area={reviewQ.area_conhecimento ?? 'ENEM'} explicacao={reviewQ.explicacao} materia={reviewQ.materia} hintToken={hintToken} review={{day:run.day,questionId:String(reviewQ.id)}}/>}
    </section>}
  </div></main>;
}
