import { useCallback, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Layers,
  Loader2,
  Map as MapIcon,
  Notebook,
  Printer,
  RotateCcw,
} from "lucide-react";

import { FlashcardSession } from "@/components/FlashcardReview";
import { MasteryBar } from "@/components/MaterialCard";
import { MaterialStudyPath } from "@/components/MaterialStudyPath";
import { NexMascot } from "@/components/NexMascot";
import { sectionButton } from "@/components/section-button";
import { Button } from "@/components/ui/button";
import { MATERIALS_KEY, todaySP } from "@/hooks/use-flashcards";
import { materialKey, useMaterial, type Material } from "@/hooks/use-materials";
import { supabase } from "@/integrations/supabase/client";
import { CARD_SESSION_SIZE, cardState, type CardState, type DeckCard } from "@/lib/flashcards";
import type { MaterialProgress } from "@/lib/material-path";
import { materialStanding, type MaterialSection } from "@/lib/material-progress";
import { readDetailed } from "@/lib/materials";

const SECTIONS = [
  { id: "resumo", label: "Resumo", icon: Notebook },
  { id: "cartoes", label: "Cartões", icon: Layers },
  { id: "trilha", label: "Trilha", icon: MapIcon },
] as const;

const back = (
  <Link
    to="/materiais"
    className="inline-flex min-h-11 items-center gap-2 rounded-lg pr-2 text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
  >
    <ArrowLeft className="h-4 w-4" /> Todos os materiais
  </Link>
);

/** Um material aberto: resumo, cartões e trilha no mesmo lugar, cada um com o próprio endereço. */
export function MaterialView({
  id,
  secao,
  etapa,
}: {
  id: string;
  secao: MaterialSection;
  etapa: number | null;
}) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const query = useMaterial(id);
  const m = query.data;

  const saveSteps = useCallback(
    async (step_status: MaterialProgress) => {
      client.setQueryData<Material | null>(
        materialKey(id),
        (old) => old && { ...old, step_status },
      );
      const { error } = await supabase.from("study_materials").update({ step_status }).eq("id", id);
      await client.invalidateQueries({ queryKey: MATERIALS_KEY });
      if (error) throw error;
    },
    [client, id],
  );

  if (query.isPending)
    return (
      <div>
        {back}
        <p role="status" className="mt-6 flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> Abrindo seu material…
        </p>
      </div>
    );
  if (query.isError)
    return (
      <div>
        {back}
        <div role="alert" className="mt-4 rounded-2xl border border-border bg-card p-6">
          <p>Não conseguimos abrir este material agora.</p>
          <Button className="mt-4" onClick={() => void query.refetch()}>
            <RotateCcw /> Tentar de novo
          </Button>
        </div>
      </div>
    );
  if (!m)
    return (
      <div>
        {back}
        <div className="mt-4 flex flex-col items-start gap-4 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center">
          <NexMascot mood="encouraging" size={80} />
          <div>
            <h1 className="text-xl font-semibold">Este material não está mais aqui</h1>
            <p className="mt-1 text-muted-foreground">Ele pode ter sido excluído.</p>
          </div>
        </div>
      </div>
    );

  const standing = materialStanding(
    {
      cardCount: m.flashcards.length,
      path: m.path,
      card_status: m.card_status,
      step_status: m.step_status,
    },
    todaySP(),
  );
  const steps = standing.etapas;

  return (
    <div>
      {back}
      <h1 className="mt-1 break-words text-2xl font-semibold leading-tight sm:text-3xl">
        {m.title || m.file_name}
      </h1>
      <MasteryBar value={standing.dominio} className="mt-3 max-w-md" />

      <nav aria-label="Partes do material" className="mt-5 flex gap-2 sm:gap-3">
        {SECTIONS.map((s) => (
          <Link
            key={s.id}
            to="/materiais"
            search={{ material: id, secao: s.id }}
            aria-current={secao === s.id ? "page" : undefined}
            className={sectionButton}
          >
            <s.icon aria-hidden="true" className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />
            {s.label}
            {s.id === "cartoes" && standing.cartoes.hoje > 0 && (
              <span className="absolute right-1.5 top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-highlight px-1.5 text-xs font-bold tabular-nums text-highlight-foreground sm:static">
                {standing.cartoes.hoje}
                <span className="sr-only"> para revisar hoje</span>
              </span>
            )}
          </Link>
        ))}
      </nav>

      <div className="mt-6">
        {secao === "resumo" && <Summary m={m} hasPath={steps.total > 0} />}
        {secao === "cartoes" && <Cards m={m} />}
        {secao === "trilha" && (
          <MaterialStudyPath
            material={m}
            step={etapa}
            onStep={(step) =>
              void navigate({
                to: "/materiais",
                search: { material: id, secao: "trilha", ...(step !== null && { etapa: step }) },
              })
            }
            onSave={saveSteps}
            onRefresh={() => client.invalidateQueries({ queryKey: MATERIALS_KEY })}
          />
        )}
      </div>
    </div>
  );
}

function Bold({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("**") && p.endsWith("**") ? (
          <strong key={i} className="text-foreground">
            {p.slice(2, -2)}
          </strong>
        ) : (
          p
        ),
      )}
    </>
  );
}

function Summary({ m, hasPath }: { m: Material; hasPath: boolean }) {
  const sections = readDetailed(m.detailed);
  return (
    <article className="max-w-3xl">
      <h2 className="text-xl font-semibold">O essencial</h2>
      <ul className="mt-3 space-y-3">
        {m.bullets.map((b, i) => (
          <li key={i} className="flex gap-3 leading-relaxed text-foreground/90">
            <span aria-hidden="true" className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-fox" />
            <span className="min-w-0 break-words">
              <Bold text={b} />
            </span>
          </li>
        ))}
      </ul>
      {sections.length > 0 && (
        <details
          className="group mt-8 rounded-2xl border-2 border-primary/25 bg-card"
          open={!m.bullets.length}
        >
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-5 font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            Ler a explicação completa
            <ChevronDown
              aria-hidden="true"
              className="h-5 w-5 transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="space-y-6 px-5 pb-6 text-muted-foreground">
            {sections.map((s, i) => (
              <section key={i}>
                <h3 className="mb-2 text-lg font-semibold text-foreground">{s.heading}</h3>
                {s.paragraphs.map((p, j) => (
                  <p key={j} className="mb-2 break-words leading-relaxed">
                    <Bold text={p} />
                  </p>
                ))}
              </section>
            ))}
            <Button variant="outline" onClick={() => window.print()}>
              <Printer /> Imprimir
            </Button>
          </div>
        </details>
      )}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        {hasPath && (
          <Button asChild size="lg" className="h-12 rounded-xl text-base">
            <Link to="/materiais" search={{ material: m.id, secao: "trilha" }}>
              Testar o que aprendi <ArrowRight />
            </Link>
          </Button>
        )}
        {m.flashcards.length > 0 && (
          <Button
            asChild
            size="lg"
            variant={hasPath ? "outline" : "default"}
            className="h-12 rounded-xl text-base"
          >
            <Link to="/materiais" search={{ material: m.id, secao: "cartoes" }}>
              Praticar com cartões
            </Link>
          </Button>
        )}
      </div>
    </article>
  );
}

const STATE_LABEL: Record<CardState, string> = {
  nova: "Novo",
  hoje: "Volta hoje",
  agendada: "Agendado",
  dominada: "Dominado",
};

function Cards({ m }: { m: Material }) {
  const today = todaySP();
  const all = m.flashcards.map((c, index) => ({
    materialId: m.id,
    materialTitle: m.title,
    index,
    ...c,
    state: cardState(m.card_status?.[index], today),
  }));
  // Primeiro o que voltou hoje, depois os que ainda não viu.
  const queue = [
    ...all.filter((c) => c.state === "hoje"),
    ...all.filter((c) => c.state === "nova"),
  ].slice(0, CARD_SESSION_SIZE);
  const [session, setSession] = useState<DeckCard[] | null>(() => (queue.length ? queue : null));
  const [round, setRound] = useState(0);

  if (!all.length) return <p className="text-muted-foreground">Este material não gerou cartões.</p>;

  return (
    <div className="mx-auto max-w-2xl">
      {session ? (
        <FlashcardSession
          key={round}
          cards={session}
          doneLabel={queue.length ? "Continuar com mais cartões" : "Ver todos os cartões"}
          onDone={() => {
            setSession(queue.length ? queue : null);
            setRound((r) => r + 1);
          }}
        />
      ) : (
        <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5">
          <NexMascot mood="celebrating" size={72} />
          <div>
            <h2 className="text-lg font-semibold">Cartões em dia</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Eles voltam depois do Desafio Diário e no Caderno de Erros, na hora de lembrar.
            </p>
          </div>
        </div>
      )}
      <details className="group mt-8" open={!session}>
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-lg font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          Todos os {all.length} cartões
          <ChevronDown
            aria-hidden="true"
            className="h-5 w-5 transition-transform group-open:rotate-180"
          />
        </summary>
        <ul className="mt-2 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {all.map((c) => (
            <li key={c.index} className="p-4 text-sm">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 break-words font-medium">{c.front}</p>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${c.state === "dominada" ? "bg-primary text-primary-foreground" : c.state === "hoje" ? "bg-highlight text-highlight-foreground" : "bg-secondary text-secondary-foreground"}`}
                >
                  {STATE_LABEL[c.state]}
                </span>
              </div>
              <p className="mt-1 break-words text-muted-foreground">{c.back}</p>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
