import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, BookOpen, ChevronDown, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useMaterialIndex } from "@/hooks/use-materials";
import {
  COMPETENCIAS,
  MATERIAS,
  TEMAS_QUENTES,
  TEMAS_RECENTES,
  TOP_PRIORIDADES,
  peso,
  type Materia,
  type Topico,
} from "@/lib/enem-frequencia";
import { subjectOf } from "@/lib/mastery";
import {
  coverageOf,
  slugsOfExamSubject,
  sureSubject,
  type MaterialRef,
} from "@/lib/material-match";
import { getDashboardData } from "@/lib/stats.functions";

export const Route = createFileRoute("/raio-x")({
  validateSearch: (search: Record<string, unknown>): { subject?: string | undefined } =>
    typeof search["subject"] === "string" ? { subject: search["subject"] } : {},
  component: RaioXPage,
  head: () => ({
    meta: [
      { title: "Raio-X do ENEM — Nexem" },
      {
        name: "description",
        content:
          "Frequência histórica de cada assunto no ENEM (2009–2024), como a TRI calcula sua nota e o que priorizar para render mais pontos por hora de estudo.",
      },
      { property: "og:title", content: "Raio-X do ENEM — Nexem" },
      {
        property: "og:description",
        content:
          "O que mais cai no ENEM por matéria, mecânica da TRI e estratégia de redação em um só painel.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const AREAS = [
  "Todas",
  "Matemática",
  "Ciências da Natureza",
  "Ciências Humanas",
  "Linguagens",
] as const;
const EXAM_SUBJECTS = MATERIAS.map((m) => ({ nome: m.nome, slugs: slugsOfExamSubject(m.nome) }));
const TOP_SUBJECTS = [...new Set(TOP_PRIORIDADES.map((t) => t.materia))];

const faixa = (t: Topico) => (t.min === t.max ? `${t.min}%` : `${t.min} a ${t.max}%`);

/** Matéria fraca do estudante: só nas de matemática o assunto distingue uma trilha da outra. */
function isWeak(weak: Set<string>, topico: string, materia: string) {
  const slugs = slugsOfExamSubject(materia);
  if (slugs.length === 1) return weak.has(slugs[0]!);
  const slug = sureSubject(topico)?.slug;
  return slug !== undefined && weak.has(slug);
}

function WeakBadge() {
  return (
    <span className="inline-flex shrink-0 rounded-full bg-highlight px-2 py-0.5 text-xs font-semibold text-highlight-foreground">
      Você erra mais aqui
    </span>
  );
}

function RaioXPage() {
  const { subject } = Route.useSearch();
  const matched = subjectOf(subject ?? null, null);
  const target = matched && EXAM_SUBJECTS.find((e) => e.slugs.includes(matched.slug))?.nome;
  const [area, setArea] = useState<(typeof AREAS)[number]>("Todas");
  const dashFn = useServerFn(getDashboardData);
  const dash = useQuery({
    queryKey: ["dashboard-data"],
    queryFn: () => dashFn(),
    staleTime: 30_000,
  });
  const weak = new Set(dash.data?.materiasFracas.map((m) => m.slug) ?? []);
  const index = useMaterialIndex().data;
  const coverage = new Map(
    index ? coverageOf(EXAM_SUBJECTS, index).map((c) => [c.item.nome, c.material]) : [],
  );
  const materias = MATERIAS.filter((m) => area === "Todas" || m.area === area);
  // Quem chega pelo link de uma matéria já cai nela, aberta.
  const targetRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (target) targetRef.current?.scrollIntoView({ block: "start" });
  }, [target]);

  return (
    <main className="mx-auto w-full max-w-5xl space-y-10 px-4 py-6 sm:px-6 md:px-10 md:py-10">
      <header>
        <h1 className="text-3xl font-semibold">Raio-X do ENEM</h1>
        <p className="mt-2 max-w-2xl text-pretty text-muted-foreground">
          O que mais caiu de 2009 a 2024, matéria por matéria. Comece pelos primeiros de cada lista.
        </p>
      </header>

      {index && <CoverageSummary coverage={coverage} />}

      <section aria-labelledby="top-titulo">
        <h2 id="top-titulo" className="text-xl font-semibold">
          Os 10 assuntos de maior peso
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          A porcentagem é a parte das questões daquela matéria.
        </p>
        <ol className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {TOP_PRIORIDADES.map((t, i) => (
            <li
              key={`${t.materia}-${t.nome}`}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:flex-nowrap"
            >
              <span className="w-6 shrink-0 text-center font-display text-lg font-bold tabular-nums text-primary">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1 basis-3/5">
                <p className="font-semibold leading-snug">{t.nome}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                  {t.materia} · {faixa(t)}
                  {isWeak(weak, t.nome, t.materia) && <WeakBadge />}
                </p>
              </div>
              <TopicAction topico={t.nome} materia={t.materia} material={coverage.get(t.materia)} />
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="materias-titulo">
        <h2 id="materias-titulo" className="text-xl font-semibold">
          Todas as matérias
        </h2>
        <div role="group" aria-label="Filtrar por área" className="mt-4 flex flex-wrap gap-2">
          {AREAS.map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={area === a}
              onClick={() => setArea(a)}
              className="min-h-11 rounded-full border-2 border-primary/25 bg-card px-4 text-sm font-semibold transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              {a}
            </button>
          ))}
        </div>
        <div className="mt-4 space-y-3">
          {materias.map((m) => (
            <Fold
              key={m.nome}
              innerRef={m.nome === target ? targetRef : undefined}
              open={m.nome === target}
              title={m.nome}
              aside={
                coverage.get(m.nome) ? (
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                    <BookOpen aria-hidden="true" className="h-4 w-4" /> Com material
                  </span>
                ) : null
              }
            >
              <Topics materia={m} weak={weak} material={coverage.get(m.nome)} />
            </Fold>
          ))}
        </div>
      </section>

      <section aria-labelledby="prova-titulo">
        <h2 id="prova-titulo" className="text-xl font-semibold">
          Como a prova funciona
        </h2>
        <div className="mt-4 space-y-3">
          <Fold title="Os dois dias">
            <ul className="space-y-2 text-sm">
              <li>
                <strong>Dia 1:</strong> Linguagens (45 questões), Ciências Humanas (45) e Redação.
              </li>
              <li>
                <strong>Dia 2:</strong> Ciências da Natureza (45) e Matemática (45).
              </li>
            </ul>
          </Fold>
          <Fold title="A nota é TRI, não uma conta de acertos">
            <ul className="list-disc space-y-2 pl-5 text-sm">
              <li>Questões difíceis valem mais que fáceis.</li>
              <li>Acertar difícil e errar fácil é lido como chute e reduz sua nota.</li>
              <li>Uma sequência coerente de acertos vale mais que os mesmos acertos espalhados.</li>
            </ul>
            <Button asChild variant="outline" className="mt-4">
              <Link to="/estatisticas">
                Ver minha nota estimada <ArrowRight />
              </Link>
            </Button>
          </Fold>
          <Fold title="Redação: 1000 pontos em 5 competências">
            <Essay />
          </Fold>
        </div>
      </section>
    </main>
  );
}

/** O que o estudante já tem enviado e, entre as matérias de maior peso, o que ainda falta. */
function CoverageSummary({ coverage }: { coverage: Map<string, MaterialRef | null> }) {
  const has = [...coverage].flatMap(([nome, m]) => (m ? [{ nome, id: m.id }] : []));
  const missing = TOP_SUBJECTS.filter((s) => !coverage.get(s));
  return (
    <section
      aria-labelledby="cobertura-titulo"
      className="flex flex-col gap-5 rounded-3xl bg-secondary p-5 sm:flex-row sm:items-center sm:p-7"
    >
      <div className="min-w-0 flex-1">
        <h2 id="cobertura-titulo" className="text-xl font-semibold">
          {has.length === 0
            ? "Seus materiais ainda não cobrem a prova"
            : `Você já tem material de ${has.length} das ${EXAM_SUBJECTS.length} matérias`}
        </h2>
        {has.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {has.map((h) => (
              <li key={h.nome}>
                <Link
                  to="/materiais"
                  search={{ material: h.id, secao: "resumo" }}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <BookOpen aria-hidden="true" className="h-4 w-4" /> {h.nome}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm">
          {missing.length > 0 ? (
            <>
              <strong>Falta, entre as de maior peso:</strong> {missing.join(", ")}.
            </>
          ) : (
            "Todas as matérias de maior peso já estão cobertas."
          )}
        </p>
      </div>
      {missing.length > 0 && (
        <Button asChild size="lg" className="shrink-0">
          <Link to="/materiais">
            <Upload /> Enviar material
          </Link>
        </Button>
      )}
    </section>
  );
}

function TopicAction({
  topico,
  materia,
  material,
}: {
  topico: string;
  materia: string;
  material: MaterialRef | null | undefined;
}) {
  return (
    <Button asChild variant={material ? "default" : "outline"} className="ml-10 sm:ml-0 sm:w-36">
      {material ? (
        <Link
          to="/materiais"
          search={{ material: material.id, secao: "resumo" }}
          aria-label={`Abrir seu material de ${materia}: ${material.title}`}
        >
          <BookOpen /> Seu resumo
        </Link>
      ) : (
        <Link
          to="/simulado"
          search={{ subject: `${topico} ${materia}` }}
          aria-label={`Treinar ${topico}`}
        >
          Treinar
        </Link>
      )}
    </Button>
  );
}

function Fold({
  title,
  aside,
  open,
  innerRef,
  children,
}: {
  title: string;
  aside?: ReactNode;
  open?: boolean;
  innerRef?: React.Ref<HTMLDetailsElement> | undefined;
  children: ReactNode;
}) {
  return (
    <details
      ref={innerRef}
      open={open}
      className="group scroll-mt-4 rounded-2xl border border-border bg-card"
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-2xl px-5 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <h3 className="min-w-0 flex-1 text-lg font-semibold">{title}</h3>
        {aside}
        <ChevronDown
          aria-hidden="true"
          className="h-5 w-5 shrink-0 text-primary transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="px-5 pb-6">{children}</div>
    </details>
  );
}

function Topics({
  materia,
  weak,
  material,
}: {
  materia: Materia;
  weak: Set<string>;
  material: MaterialRef | null | undefined;
}) {
  const topics = [...materia.topicos].sort((a, b) => peso(b) - peso(a));
  const max = peso(topics[0]!);
  return (
    <>
      {materia.resumo && <p className="text-sm text-muted-foreground">{materia.resumo}</p>}
      <ul className="mt-4 space-y-4">
        {topics.map((t) => (
          <li key={t.nome}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="flex min-w-0 flex-wrap items-center gap-2 font-medium">
                <Link
                  to="/simulado"
                  search={{ subject: `${t.nome} ${materia.nome}` }}
                  className="underline decoration-primary/30 underline-offset-4 hover:decoration-primary"
                >
                  {t.nome}
                </Link>
                {/* Só repete o aviso onde ele separa um assunto do outro. */}
                {materia.nome === "Matemática" && isWeak(weak, t.nome, materia.nome) && (
                  <WeakBadge />
                )}
              </span>
              <span className="shrink-0 tabular-nums text-muted-foreground">{faixa(t)}</span>
            </div>
            <div
              aria-hidden="true"
              className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${Math.max(4, Math.round((peso(t) / max) * 100))}%` }}
              />
            </div>
            {t.nota && <p className="mt-1 text-xs text-muted-foreground">{t.nota}</p>}
          </li>
        ))}
      </ul>
      {material && (
        <Button
          asChild
          className="mt-5 h-auto min-h-10 max-w-full whitespace-normal py-2 text-left"
        >
          <Link to="/materiais" search={{ material: material.id, secao: "resumo" }}>
            <BookOpen />{" "}
            <span className="min-w-0 break-words">Abrir seu material: {material.title}</span>
          </Link>
        </Button>
      )}
    </>
  );
}

function Essay() {
  return (
    <div className="space-y-6 text-sm">
      <p className="text-muted-foreground">
        Cada competência vale 200 pontos. Fuga total do tema zera a redação inteira.
      </p>
      <ol className="space-y-3">
        {COMPETENCIAS.map((c) => (
          <li key={c.n}>
            <strong>
              {c.n}. {c.titulo}.
            </strong>{" "}
            {c.desc}
          </li>
        ))}
      </ol>
      <div>
        <h4 className="font-semibold">Estrutura em 4 ou 5 parágrafos</h4>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>Introdução: contexto e tese com os dois argumentos.</li>
          <li>Desenvolvimento 1: argumento, repertório e conclusão parcial.</li>
          <li>Desenvolvimento 2: argumento, repertório e conclusão parcial.</li>
          <li>Conclusão: retomada da tese e proposta de intervenção completa.</li>
        </ol>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h4 className="font-semibold">Temas que já caíram</h4>
          <ul className="mt-2 space-y-1">
            {[...TEMAS_RECENTES].reverse().map((t) => (
              <li key={t.ano} className="flex gap-3">
                <span className="w-10 shrink-0 tabular-nums text-muted-foreground">{t.ano}</span>
                {t.tema}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="font-semibold">Bons temas para treinar</h4>
          <ul className="mt-2 space-y-1">
            {TEMAS_QUENTES.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </div>
      <Button asChild>
        <Link to="/redacao">
          Treinar redação <ArrowRight />
        </Link>
      </Button>
    </div>
  );
}
