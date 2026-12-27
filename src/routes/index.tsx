import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, CalendarDays, NotebookPen } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { DailyFoxPath } from "@/components/DailyFoxPath";
import { useGameState } from "@/components/GameProgress";
import { MissionPanel } from "@/components/MissionPanel";
import { WeekCard } from "@/components/WeekCard";
import { Button } from "@/components/ui/button";
import { useMaterialIndex } from "@/hooks/use-materials";
import { useMistakeCounts } from "@/hooks/use-mistakes";
import { useSubscription } from "@/hooks/use-subscription";
import { supabase } from "@/integrations/supabase/client";
import { SUBJECT_BY_SLUG } from "@/lib/mastery";
import { planStep, planToday, weekdayNamePt } from "@/lib/next-steps";
import { getDashboardData } from "@/lib/stats.functions";
import { AREA_INFO } from "@/lib/stats-areas";
import { AREA_LABELS } from "@/lib/student-onboarding";

function useFirstName() {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void supabase.auth.getUser().then(async ({ data }) => {
      const user = data.user;
      if (!user || !alive) return;
      const { data: prof } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", user.id)
        .maybeSingle();
      const meta = user.user_metadata as Record<string, unknown> | null;
      const full = (prof?.display_name ||
        meta?.["full_name"] ||
        meta?.["name"] ||
        (user.email ?? "").split("@")[0]) as string;
      if (alive) setName(full.trim().split(/\s+/)[0] || null);
    });
    return () => {
      alive = false;
    };
  }, []);
  return name;
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Nexem" },
      {
        name: "description",
        content:
          "Desafio diário, metas de domínio e progresso adaptativo no seu tutor de IA para o ENEM.",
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
  const firstName = useFirstName();
  const fn = useServerFn(getDashboardData);
  const dash = useQuery({ queryKey: ["dashboard-data"], queryFn: () => fn(), staleTime: 30_000 });
  const data = dash.data;
  const game = useGameState();
  const mistakes = useMistakeCounts();
  const { isPremium, openUpgrade } = useSubscription();
  const weekday = weekdayNamePt();
  const doneToday = Boolean(game.data?.run?.completed) || Boolean(data?.desafioFeitoHoje);
  const due = (mistakes.data?.hoje ?? 0) + (mistakes.data?.cartoes ?? 0);
  const next = data ? planToday(data.schedule, weekday, doneToday, due) : null;
  // Quem ainda não respondeu nada vê só o primeiro desafio e o que acontece depois dele.
  const first = Boolean(data?.primeiroDia) && !game.data?.run?.completed;

  return (
    <main className="w-full flex-1">
      <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-5 sm:px-6 sm:py-8 md:px-10">
        <MissionPanel
          firstName={firstName}
          next={next}
          first={first}
          isPremium={isPremium}
          onUpgrade={openUpgrade}
        />
        {dash.isError && (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-card p-5"
          >
            <p>Não conseguimos carregar o resto do seu painel.</p>
            <Button variant="outline" onClick={() => void dash.refetch()}>
              Tentar de novo
            </Button>
          </div>
        )}
        {data &&
          (first ? (
            <FirstDay />
          ) : (
            <>
              <div className="grid gap-5 md:grid-cols-2">
                <ReviewCard />
                <PlanCard schedule={data.schedule} weekday={weekday} isPremium={isPremium} />
              </div>
              <WeekCard />
              <DailyFoxPath />
            </>
          ))}
      </div>
    </main>
  );
}

const FIRST_STEPS = [
  ["Responda 10 questões", "Leva uns 15 minutos. Travou? Peça uma pista ao Nex."],
  ["O que errar volta amanhã", "Fica no Caderno de Erros até você acertar três vezes seguidas."],
  ["O próximo desafio se ajusta", "Seus acertos e erros escolhem o nível das questões de amanhã."],
] as const;

function FirstDay() {
  return (
    <section
      aria-labelledby="primeiro-dia"
      className="rounded-2xl border border-border bg-card p-5 sm:p-8"
    >
      <h2 id="primeiro-dia" className="text-xl font-semibold">
        Como vai ser
      </h2>
      <ol className="mt-5 grid gap-6 md:grid-cols-3">
        {FIRST_STEPS.map(([title, text], i) => (
          <li key={title} className="flex gap-4 md:flex-col md:gap-3">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-highlight font-display text-lg font-bold text-highlight-foreground"
            >
              {i + 1}
            </span>
            <div>
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ActionCard({
  icon,
  label,
  title,
  text,
  children,
}: {
  icon: ReactNode;
  label: string;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col rounded-2xl border border-border bg-card p-5 sm:p-6">
      <p className="flex items-center gap-2 text-sm font-semibold text-primary [&_svg]:h-5 [&_svg]:w-5">
        {icon} {label}
      </p>
      <h2 className="mt-2 text-balance text-xl font-semibold leading-snug">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      <div className="mt-auto pt-5 [&>*]:w-full">{children}</div>
    </section>
  );
}

const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

function ReviewCard() {
  const counts = useMistakeCounts();
  const hoje = counts.data?.hoje ?? 0;
  const cartoes = counts.data?.cartoes ?? 0;
  const guardadas = (counts.data?.agendadas ?? 0) + (counts.data?.dominadas ?? 0);
  const [title, text] = counts.isPending
    ? ["Abrindo seu caderno…", ""]
    : counts.isError
      ? ["Não conseguimos abrir seu caderno", "Tente de novo na página de revisão."]
      : hoje + cartoes > 0
        ? [
            [
              hoje > 0 && many(hoje, "questão", "questões"),
              cartoes > 0 && many(cartoes, "cartão", "cartões"),
            ]
              .filter(Boolean)
              .join(" e ") + (hoje + cartoes === 1 ? " volta hoje" : " voltam hoje"),
            "É na hora de lembrar que o conteúdo fixa.",
          ]
        : guardadas > 0
          ? [
              "Tudo revisado por hoje",
              `${many(counts.data!.agendadas, "questão na fila", "questões na fila")}, ${many(counts.data!.dominadas, "dominada", "dominadas")}.`,
            ]
          : ["Nada para revisar ainda", "O que você errar no desafio volta aqui no dia seguinte."];
  return (
    <ActionCard
      icon={<NotebookPen aria-hidden="true" />}
      label="Revisar"
      title={title!}
      text={text!}
    >
      <Button asChild size="lg" variant="outline">
        <Link to="/erros">
          {hoje + cartoes > 0 ? "Revisar agora" : "Abrir o caderno"} <ArrowRight />
        </Link>
      </Button>
    </ActionCard>
  );
}

function PlanCard({
  schedule,
  weekday,
  isPremium,
}: {
  schedule: Parameters<typeof planToday>[0];
  weekday: string;
  isPremium: boolean;
}) {
  const materials = useMaterialIndex().data ?? [];
  const day = schedule?.find((d) => d.day === weekday) ?? null;
  const session = day?.sessions[0];
  const step = planStep(
    day,
    isPremium,
    materials.map((m) => ({
      id: m.id,
      title: m.title,
      concluido: m.concluido,
      areas: m.subjects.flatMap((s) => SUBJECT_BY_SLUG.get(s)?.track ?? []),
    })),
  );
  const [title, text] = !schedule?.length
    ? ["Monte seu cronograma", "Leva dois minutos e organiza o que estudar em cada dia."]
    : session
      ? [
          session.topic,
          `${AREA_LABELS[session.area]} · ${session.minutes} min · ${day!.period.toLowerCase()}`,
        ]
      : ["Dia livre", "Só o Desafio Diário já mantém sua sequência."];
  return (
    <ActionCard
      icon={<CalendarDays aria-hidden="true" />}
      label={`Plano de ${weekday.toLowerCase()}`}
      title={title!}
      text={text!}
    >
      <Button asChild size="lg" variant="outline">
        {step.kind === "redacao" ? (
          <Link to="/redacao">
            Escrever a redação <ArrowRight />
          </Link>
        ) : step.kind === "treinar" ? (
          <Link to="/simulado" search={{ subject: AREA_INFO[step.area].subject }}>
            Treinar agora <ArrowRight />
          </Link>
        ) : step.kind === "material" ? (
          <Link
            to="/materiais"
            search={{ material: step.id }}
            aria-label={`Estudar pelo seu material: ${step.title}`}
          >
            Estudar pelo seu material <ArrowRight />
          </Link>
        ) : (
          <Link to="/perfil">
            {schedule?.length ? "Ver cronograma" : "Montar cronograma"} <ArrowRight />
          </Link>
        )}
      </Button>
    </ActionCard>
  );
}
