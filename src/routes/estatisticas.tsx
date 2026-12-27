import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, ChevronDown, Loader2, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";

import { NexMascot } from "@/components/NexMascot";
import { TriSimulator } from "@/components/TriSimulator";
import { Button } from "@/components/ui/button";
import { useMaterialIndex } from "@/hooks/use-materials";
import { useSubscription } from "@/hooks/use-subscription";
import { SUBJECT_BY_SLUG } from "@/lib/mastery";
import { pickWeakest } from "@/lib/next-steps";
import { getStudentStats, type StudentStats } from "@/lib/stats.functions";
import { AREA_INFO } from "@/lib/stats-areas";

export const Route = createFileRoute("/estatisticas")({
  head: () => ({
    meta: [
      { title: "Estatísticas — Nexem" },
      {
        name: "description",
        content:
          "Veja seu desempenho por área do conhecimento, evolução e pontos de melhoria no ENEM.",
      },
      { property: "og:title", content: "Estatísticas — Nexem" },
      { property: "og:description", content: "Estatísticas de desempenho no Nexem." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EstatisticasPage,
});

const fmt = (n: number) => n.toLocaleString("pt-BR");
const many = (n: number, one: string, more: string) => `${fmt(n)} ${n === 1 ? one : more}`;
const card = "rounded-2xl border border-border bg-card p-5 sm:p-7";

function EstatisticasPage() {
  const statsFn = useServerFn(getStudentStats);
  const stats = useQuery({ queryKey: ["student-stats"], queryFn: () => statsFn(), retry: false });
  const d = stats.data;

  return (
    <main className="w-full flex-1">
      <div className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6 md:px-10 md:py-10">
        <header>
          <h1 className="text-3xl font-semibold">Seu desempenho</h1>
          {d && d.questoesResolvidas > 0 && (
            <p className="mt-2 text-muted-foreground">
              {[
                many(d.questoesResolvidas, "questão respondida", "questões respondidas"),
                many(d.diasDeEstudo, "dia de estudo", "dias de estudo"),
                d.redacoesCorrigidas > 0 &&
                  many(d.redacoesCorrigidas, "redação corrigida", "redações corrigidas"),
                d.provasFeitas > 0 && many(d.provasFeitas, "prova completa", "provas completas"),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
        </header>

        {stats.isPending && (
          <p role="status" className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> Somando suas respostas…
          </p>
        )}
        {stats.isError && (
          <div role="alert" className={card}>
            <p>Não conseguimos carregar suas estatísticas.</p>
            <Button className="mt-4" onClick={() => void stats.refetch()}>
              <RotateCcw /> Tentar de novo
            </Button>
          </div>
        )}
        {d && (
          <>
            <NextFocus d={d} />
            {d.questoesResolvidas > 0 && (
              <>
                <TriSimulator notaAlvo={d.notaAlvo} />
                <Areas d={d} />
              </>
            )}
            <div className="grid gap-5 lg:grid-cols-2">
              <Essays d={d} />
              <Exams d={d} />
            </div>
          </>
        )}
      </div>
    </main>
  );
}

/** Uma única recomendação no topo: a área com menor acerto e o melhor lugar para estudá-la. */
function NextFocus({ d }: { d: StudentStats }) {
  const { isPremium } = useSubscription();
  const materials = useMaterialIndex().data ?? [];
  const weak = pickWeakest(d.areas);
  const material =
    weak &&
    materials.find(
      (m) => !m.concluido && m.subjects.some((s) => SUBJECT_BY_SLUG.get(s)?.track === weak.key),
    );
  const name = weak && AREA_INFO[weak.key].name;
  return (
    <section className="flex flex-col gap-5 rounded-3xl bg-primary p-5 text-primary-foreground sm:flex-row sm:items-center sm:p-7">
      <NexMascot mood={weak ? "thinking" : "neutral"} size={80} />
      <div className="min-w-0 flex-1">
        <h2 className="text-balance text-2xl font-bold leading-tight">
          {weak ? `Seu próximo ganho está em ${name}` : "Seus números começam no primeiro desafio"}
        </h2>
        <p className="mt-1 text-primary-foreground/85">
          {weak
            ? `É a área com menos acertos até aqui: ${weak.acertos} de ${weak.total}.`
            : "Dez questões já mostram por onde começar."}
        </p>
      </div>
      <Button
        asChild
        size="lg"
        className="h-auto min-h-12 whitespace-normal bg-background py-2 text-primary shadow-none hover:bg-background/90"
      >
        {!weak ? (
          <Link to="/desafio">
            Fazer o desafio <ArrowRight />
          </Link>
        ) : material ? (
          <Link
            to="/materiais"
            search={{
              material: material.id,
              secao: material.proximo.secao,
              etapa: material.proximo.etapa,
            }}
          >
            Estudar pelo seu material <ArrowRight />
          </Link>
        ) : isPremium ? (
          <Link to="/simulado" search={{ subject: AREA_INFO[weak.key].subject }}>
            Treinar agora <ArrowRight />
          </Link>
        ) : (
          <Link to="/raio-x" search={{ subject: AREA_INFO[weak.key].subject }}>
            Ver o que mais cai <ArrowRight />
          </Link>
        )}
      </Button>
    </section>
  );
}

function Bar({ label, value, detail }: { label: ReactNode; value: number; detail: string }) {
  return (
    <li>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{label}</span>
        <span className="shrink-0 tabular-nums text-muted-foreground">{detail}</span>
      </div>
      <div aria-hidden="true" className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-secondary">
        <div className="h-full rounded-full bg-primary" style={{ width: `${value}%` }} />
      </div>
    </li>
  );
}

function Areas({ d }: { d: StudentStats }) {
  return (
    <section className={card}>
      <h2 className="text-xl font-semibold">Acertos por área</h2>
      <ul className="mt-5 grid gap-x-10 gap-y-5 md:grid-cols-2">
        {d.areas.map((a) => (
          <Bar
            key={a.key}
            label={AREA_INFO[a.key].name}
            value={a.pct ?? 0}
            detail={a.pct === null ? "Sem respostas" : `${a.pct}% · ${a.acertos} de ${a.total}`}
          />
        ))}
      </ul>
      <Link
        to="/perfil"
        className="mt-5 inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline-offset-4 hover:underline"
      >
        Ver matéria por matéria <ArrowRight className="h-4 w-4" />
      </Link>
    </section>
  );
}

function Essays({ d }: { d: StudentStats }) {
  const last = d.redacoesSerie[d.redacoesSerie.length - 1];
  return (
    <section className={`flex flex-col ${card}`}>
      <h2 className="text-xl font-semibold">Redação</h2>
      {!last || !d.competencias ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Sua nota em cada competência aparece depois da primeira correção.
        </p>
      ) : (
        <>
          <p className="mt-3">
            <strong className="font-display text-4xl font-bold tabular-nums text-primary">
              {last.nota}
            </strong>{" "}
            <span className="text-sm text-muted-foreground">
              na última{d.redacoesSerie.length > 1 && `, média ${fmt(d.mediaRedacoes ?? 0)}`}
            </span>
          </p>
          <details className="group mt-3">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg text-sm font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
              Média por competência
              <ChevronDown
                aria-hidden="true"
                className="h-4 w-4 transition-transform group-open:rotate-180"
              />
            </summary>
            <ul className="mt-2 space-y-3 pb-2">
              {(["c1", "c2", "c3", "c4", "c5"] as const).map((k, i) => {
                const v = d.competencias![k];
                return (
                  <Bar
                    key={k}
                    label={`Competência ${i + 1}`}
                    value={(v / 200) * 100}
                    detail={`${v} de 200`}
                  />
                );
              })}
            </ul>
          </details>
        </>
      )}
      <div className="mt-auto pt-5">
        <Button asChild variant="outline" className="w-full sm:w-fit">
          <Link to="/redacao">
            {last ? "Escrever outra" : "Escrever a primeira"} <ArrowRight />
          </Link>
        </Button>
      </div>
    </section>
  );
}

function Exams({ d }: { d: StudentStats }) {
  const areas = (["linguagens", "humanas", "natureza", "matematica"] as const).flatMap((k) => {
    const v = d.ultimaPorArea[k];
    return v ? [{ k, ...v }] : [];
  });
  return (
    <section className={`flex flex-col ${card}`}>
      <h2 className="text-xl font-semibold">Prova Completa</h2>
      {areas.length > 0 ? (
        <ul className="mt-3 divide-y divide-border">
          {areas.map((a) => (
            <li key={a.k} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span className="font-medium">{AREA_INFO[a.k].name}</span>
              <span className="tabular-nums text-muted-foreground">
                <strong className="text-foreground">{fmt(a.nota)}</strong> · {a.acertos} de{" "}
                {a.total}
              </span>
            </li>
          ))}
        </ul>
      ) : d.ultimaProva ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Última: <strong className="text-foreground">{fmt(d.ultimaProva.nota)}</strong>, com{" "}
          {d.ultimaProva.acertos} de {d.ultimaProva.total} acertos.
        </p>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          Sua nota em cada área aparece depois da primeira prova.
        </p>
      )}
      <div className="mt-auto pt-5">
        <Button asChild variant="outline" className="w-full sm:w-fit">
          <Link to="/full-simulado">
            Ver a Prova Completa <ArrowRight />
          </Link>
        </Button>
      </div>
    </section>
  );
}
