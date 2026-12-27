import { createFileRoute } from '@tanstack/react-router';
import { weekdayNamePt } from '@/lib/next-steps';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { StudentOnboarding, PersonalSchedule } from '@/components/StudentOnboarding';
import { fetchStudentProfile, type StudentProfile } from '@/lib/student-profile';
import { supabase } from '@/integrations/supabase/client';
import { Pencil, CalendarDays } from 'lucide-react';
import { GameOverview } from '@/components/GameProgress';
import { LearningProfileCard } from '@/components/LearningProfileCard';

export const Route = createFileRoute('/perfil')({
  head: () => ({ meta: [{ title: 'Seu perfil e cronograma — Nexem' }, { name: 'description', content: 'Revise suas metas, disponibilidade e preferências e personalize seu cronograma para o ENEM.' }, { property: 'og:title', content: 'Seu perfil e cronograma — Nexem' }, { property: 'og:description', content: 'Sua preparação para o ENEM, no seu ritmo e com suas metas.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: ProfilePage,
});
function ProfilePage() {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setError(false);
    supabase.auth.getUser().then(async ({ data }) => { if (!data.user) return; const p = await fetchStudentProfile(data.user.id); if (active) setProfile(p); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [retry]);
  if (error) return <main className="px-4 py-6 sm:px-6 md:px-10"><p role="alert">Não conseguimos carregar seu perfil.</p><Button className="mt-4" onClick={() => setRetry(retry + 1)}>Tenta de novo</Button></main>;
  if (!profile) return <p role="status" className="px-4 py-6 sm:px-6 md:px-10 text-muted-foreground">Puxando seu perfil…</p>;
  if (editing) return <StudentOnboarding profile={profile} editing onComplete={() => { setEditing(false); setRetry(retry + 1); }} />;
  const weekday = weekdayNamePt();
  return <main className="mx-auto w-full max-w-5xl space-y-8 px-4 py-6 sm:px-6 md:px-10 md:py-10">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-3xl font-semibold">{profile.answers.name || 'Seu perfil'}</h1><p className="mt-1 text-muted-foreground">Meta: <strong className="text-foreground">{profile.answers.targetScore} pontos</strong></p></div>
      <Button size="lg" variant="outline" onClick={() => setEditing(true)}><Pencil />Editar perfil e meta</Button>
    </header>
    {profile.needsRegeneration && <div role="status" className="rounded-2xl border-2 border-primary/25 bg-card p-5"><p>Seu perfil mudou. Quer ajustar o cronograma às novas respostas?</p><Button className="mt-3" onClick={() => setEditing(true)}><CalendarDays />Revisar e refazer</Button></div>}
    {profile.schedule?.length ? <PersonalSchedule schedule={profile.schedule} today={weekday} /> : <section className="rounded-2xl border border-border bg-card p-6"><h2 className="text-xl font-semibold">Você ainda não tem cronograma</h2><p className="mt-1 text-sm text-muted-foreground">Confirme seu perfil para montar um com seus dias e horários.</p><Button size="lg" className="mt-4" onClick={() => setEditing(true)}><CalendarDays />Montar cronograma</Button></section>}
    <LearningProfileCard />
    <GameOverview />
  </main>;
}
