import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight } from "lucide-react";

import { StreakWeek } from "@/components/GameProgress";
import { Button } from "@/components/ui/button";
import { useMaterialIndex } from "@/hooks/use-materials";
import { getWeeklyRecap } from "@/lib/weekly-recap.functions";
import type { WeekNumbers } from "@/lib/weekly-recap";

export const WEEK_KEY = ["weekly-recap"] as const;
const pct = (w: WeekNumbers) =>
  w.questoes ? Math.round((w.acertos / w.questoes) * 100) : null;

function compare(now: number | null, before: number | null): string {
  if (now === null || before === null) return "";
  if (now === before) return "Mesmo aproveitamento da semana anterior.";
  return `Na semana anterior foram ${before}% de acertos.`;
}

/** Sequência e resumo da semana num lugar só, com um único caminho sugerido. */
export function WeekCard({ className }: { className?: string }) {
  const fn = useServerFn(getWeeklyRecap);
  const { data } = useQuery({ queryKey: WEEK_KEY, queryFn: () => fn(), staleTime: 60_000 });
  const materials = useMaterialIndex().data;
  const weak = data?.reforcar ?? null;
  const material = weak && materials?.find((m) => m.subjects.includes(weak.slug));
  const numbers = data && [
    [data.atual.desafios, data.atual.desafios === 1 ? "desafio" : "desafios"],
    [data.atual.questoes ? `${pct(data.atual)}%` : "—", "de acertos"],
    [data.atual.revisoes, data.atual.revisoes === 1 ? "revisão" : "revisões"],
  ];
  return (
    <section
      aria-labelledby="semana-titulo"
      className={`rounded-2xl border border-border bg-card p-5 sm:p-6 ${className ?? ""}`}
    >
      <h2 id="semana-titulo" className="mb-4 text-lg font-semibold">
        Sua semana
      </h2>
      <StreakWeek />
      {data && numbers && (
        <div className="mt-5 border-t border-border pt-5">
          {data.semana === "passada" && (
            <p className="mb-3 text-sm font-semibold">Como foi a semana passada</p>
          )}
          <dl className="grid max-w-lg grid-cols-3 gap-3">
            {numbers.map(([value, label]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="font-display text-3xl font-bold tabular-nums text-primary">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 max-w-prose text-sm text-muted-foreground">
            {compare(pct(data.atual), data.anterior && pct(data.anterior))}
            {weak &&
              ` ${weak.label} foi a matéria mais difícil: ${weak.acertos} de ${weak.total}.`}
          </p>
          {weak && (
            <Button asChild variant="outline" className="mt-4 max-w-full">
              {material ? (
                <Link to="/materiais" search={{ material: material.id, secao: "resumo" }}>
                  Rever seu resumo de {weak.label} <ArrowRight />
                </Link>
              ) : (
                <Link to="/raio-x" search={{ subject: weak.slug }}>
                  O que mais cai em {weak.label} <ArrowRight />
                </Link>
              )}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
