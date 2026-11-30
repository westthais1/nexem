import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDownRight, ArrowUpRight, Check, Crosshair, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { MIN_ANSWERS, type LearningProfile } from "@/lib/learning-profile";
import { getLearningProfile } from "@/lib/learning-profile.functions";

export const LEARNING_PROFILE_KEY = ["learning-profile"] as const;
/** Abaixo disso o perfil ainda é um rascunho. */
const SOLID_AFTER = 20;

export function useLearningProfile() {
  const fetchProfile = useServerFn(getLearningProfile);
  return useQuery({ queryKey: LEARNING_PROFILE_KEY, queryFn: () => fetchProfile(), staleTime: 60_000 });
}

const PATTERN_TEXT: Record<NonNullable<LearningProfile["padrao"]>, string> = {
  "erra-faceis":
    "Você está errando questões fáceis tanto quanto as difíceis. Isso costuma ser pressa ou distração: leia o comando até o fim antes de marcar.",
  "trava-dificeis":
    "As fáceis estão garantidas, mas as difíceis ainda travam. Use o Tutor Nex nas difíceis para entender o caminho, não só a resposta.",
};

function pct(t: { total: number; acertos: number }) {
  return t.total ? `${Math.round((t.acertos / t.total) * 100)}%` : "—";
}

/** Perfil completo: forças, o que treinar, todas as matérias e o padrão de erros. */
export function LearningProfileCard() {
  const { data, isPending, isError, refetch } = useLearningProfile();

  if (isPending)
    return (
      <p role="status" className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> Montando seu perfil de estudo…
      </p>
    );
  if (isError)
    return (
      <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm">
        Não conseguimos montar seu perfil agora.
        <Button variant="outline" size="sm" className="ml-3" onClick={() => void refetch()}>
          Tentar de novo
        </Button>
      </div>
    );

  return <LearningProfileView profile={data} />;
}

export function LearningProfileView({ profile: p }: { profile: LearningProfile }) {
  const faltam = Math.max(0, SOLID_AFTER - p.respostas);

  return (
    <section aria-labelledby="perfil-estudo" className="my-8 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-bold tracking-[0.14em] text-accent uppercase">Perfil de estudo</p>
          <h2 id="perfil-estudo" className="mt-1 text-2xl font-semibold">
            Onde você está no ENEM
          </h2>
        </div>
        <p className="text-sm text-muted-foreground">
          {p.respostas} respostas em {p.diasDeDesafio} {p.diasDeDesafio === 1 ? "desafio" : "desafios"}
        </p>
      </div>

      {p.respostas === 0 ? (
        <div className="mt-5 rounded-xl bg-muted/60 p-5">
          <p className="font-medium">Seu perfil começa no primeiro Desafio Diário.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            A cada desafio o Nexem anota em quais matérias você acerta e erra, e passa a montar os próximos para você.
          </p>
          <Button asChild className="mt-4">
            <Link to="/desafio">Fazer o desafio de hoje</Link>
          </Button>
        </div>
      ) : (
        <>
          {faltam > 0 && (
            <p className="mt-3 text-sm text-muted-foreground">
              Ainda é um rascunho: com mais {faltam} respostas (uns {Math.ceil(faltam / 10)} desafios) o perfil fica preciso.
            </p>
          )}

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <InsightList
              title="Onde você manda bem"
              empty={`Nenhuma matéria com ${MIN_ANSWERS}+ respostas acima de 65% ainda.`}
              items={p.fortes}
              tone="strong"
            />
            <InsightList
              title="O que treinar agora"
              empty="Nada em alerta. Continue no ritmo dos desafios."
              items={p.treinar}
              tone="weak"
            />
          </div>

          {p.foco.length > 0 && (
            <p className="mt-5 flex items-start gap-2 rounded-lg bg-primary/[0.06] p-3 text-sm">
              <Crosshair className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                Seu próximo Desafio Diário traz questões extras de{" "}
                <strong>{p.foco.map((slug) => p.materias.find((m) => m.slug === slug)?.label ?? slug).join(" e ")}</strong>.
              </span>
            </p>
          )}

          <h3 className="mt-8 text-sm font-semibold">Acerto por matéria</h3>
          <ul className="mt-3 space-y-2.5">
            {p.materias.map((m) => (
              <li key={m.slug} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[12rem_1fr_auto]">
                <span className="truncate" title={m.label}>
                  {m.label}
                </span>
                <span className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <span
                    className={`block h-full rounded-full ${m.total < MIN_ANSWERS ? "bg-muted-foreground/30" : m.score >= 0.65 ? "bg-primary" : m.score < 0.55 ? "bg-accent" : "bg-highlight"}`}
                    style={{ width: `${Math.max(4, m.pct)}%` }}
                  />
                </span>
                <span className="flex w-14 items-center justify-end gap-1 tabular-nums sm:w-24 text-muted-foreground">
                  {m.tendencia === "subindo" && <ArrowUpRight className="h-3.5 w-3.5 text-primary" aria-label="subindo" />}
                  {m.tendencia === "caindo" && <ArrowDownRight className="h-3.5 w-3.5 text-accent" aria-label="caindo" />}
                  <span className="font-medium text-foreground">{m.acertos}/{m.total}</span>
                </span>
              </li>
            ))}
          </ul>
          {p.poucoVistas.length > 0 && (
            <p className="mt-3 text-xs text-muted-foreground">
              Barras cinza: menos de {MIN_ANSWERS} respostas, ainda cedo para julgar.
            </p>
          )}

          <div className="mt-8 grid grid-cols-3 gap-3 text-center">
            {(
              [
                ["Fáceis", p.porDificuldade.facil],
                ["Médias", p.porDificuldade.medio],
                ["Difíceis", p.porDificuldade.dificil],
              ] as const
            ).map(([label, t]) => (
              <div key={label} className="rounded-xl bg-muted/60 p-3">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">{pct(t)}</p>
                <p className="text-xs text-muted-foreground">
                  {t.acertos} de {t.total}
                </p>
              </div>
            ))}
          </div>
          {p.padrao && <p className="mt-4 text-sm text-muted-foreground">{PATTERN_TEXT[p.padrao]}</p>}
        </>
      )}
    </section>
  );
}

function InsightList({
  title,
  empty,
  items,
  tone,
}: {
  title: string;
  empty: string;
  items: LearningProfile["fortes"];
  tone: "strong" | "weak";
}) {
  return (
    <div>
      <h3 className="text-sm font-semibold">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map((it) => (
            <li
              key={it.slug}
              className={`rounded-xl border p-3 ${tone === "strong" ? "border-primary/25 bg-primary/[0.04]" : "border-accent/30 bg-fox/[0.07]"}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-medium">
                    {tone === "strong" ? <Check className="h-4 w-4 shrink-0 text-primary" /> : <Crosshair className="h-4 w-4 shrink-0 text-accent" />}
                    {it.label}
                  </p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{it.motivo}</p>
                </div>
                {tone === "weak" && !it.slug.startsWith("outros-") && (
                  <Button asChild variant="outline" size="sm" className="shrink-0">
                    <Link to="/raio-x" search={{ subject: it.slug }}>
                      Estudar
                    </Link>
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Resumo de uma linha para o fim do Desafio Diário. */
export function LearningProfileSummary() {
  const { data } = useLearningProfile();
  if (!data || data.respostas === 0) return null;
  const forte = data.fortes[0];
  const treinar = data.treinar[0];
  if (!forte && !treinar) return null;
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h3 className="text-sm font-semibold">Seu perfil depois de hoje</h3>
      <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
        {forte && (
          <div>
            <dt className="text-xs text-muted-foreground">Mais forte</dt>
            <dd className="font-medium">{forte.label}</dd>
          </div>
        )}
        {treinar && (
          <div>
            <dt className="text-xs text-muted-foreground">Treinar mais</dt>
            <dd className="font-medium">
              {treinar.label} <span className="font-normal text-muted-foreground">· {treinar.motivo}</span>
            </dd>
          </div>
        )}
      </dl>
      <Button asChild variant="link" className="mt-1 h-auto p-0">
        <Link to="/perfil">Ver perfil completo</Link>
      </Button>
    </section>
  );
}
