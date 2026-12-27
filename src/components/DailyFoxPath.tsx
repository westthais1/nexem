import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Trophy } from "lucide-react";

import foxAsset from "@/assets/daily/fox.png.asset.json";
import { LevelUpCelebration } from "@/components/LevelUpCelebration";
import { supabase } from "@/integrations/supabase/client";
import { BOXES_PER_LEVEL, PATH_LEVELS, PATH_TOTAL, levelOf } from "@/lib/daily-path";
import { cn } from "@/lib/utils";
import { spDayKey } from "@/lib/xp";

export const PATH_QUERY_KEY = ["daily_path_progress"];

export async function fetchPath() {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { box: 0, lastJump: 0, lastDay: null as string | null };
  const { data } = await supabase
    .from("daily_path_progress")
    .select("box,last_jump,last_awarded_day")
    .eq("user_id", u.user.id)
    .maybeSingle();
  return {
    box: data?.box ?? 0,
    lastJump: data?.last_jump ?? 0,
    lastDay: (data?.last_awarded_day as string | null) ?? null,
  };
}

/** Etapa atual da trilha em uma linha: a raposa pula caixas conforme os acertos do Desafio Diário. */
export function DailyFoxPath({ className }: { className?: string }) {
  const { data } = useQuery({ queryKey: PATH_QUERY_KEY, queryFn: fetchPath, staleTime: 30_000 });
  const box = data?.box ?? 0;
  const pulouHoje = data?.lastDay === spDayKey() && (data?.lastJump ?? 0) > 0;
  const nivel = levelOf(box);
  const base = nivel * BOXES_PER_LEVEL;
  const noNivel = Math.min(Math.max(box - base, 0), BOXES_PER_LEVEL);
  const nivelCompleto = box > 0 && box % BOXES_PER_LEVEL === 0 && pulouHoje;
  const concluido = box >= PATH_TOTAL;
  const proximo = nivel < PATH_LEVELS.length - 1 ? PATH_LEVELS[nivel + 1] : null;
  const faltam = BOXES_PER_LEVEL - noNivel;
  const [festa, setFesta] = useState(false);
  useEffect(() => {
    if (!nivelCompleto) return;
    const key = `nexem-levelup-${box}`;
    if (window.localStorage.getItem(key)) return;
    window.localStorage.setItem(key, "1");
    setFesta(true);
  }, [nivelCompleto, box]);

  return (
    <section
      aria-labelledby="trilha-titulo"
      className={cn("rounded-2xl border border-border bg-card p-5 sm:p-6", className)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="trilha-titulo" className="text-lg font-semibold">
          Trilha da raposa · {PATH_LEVELS[nivel]}
        </h2>
        <p className="text-sm text-muted-foreground">
          {concluido
            ? "Trilha concluída: você chegou a Mestre ENEM."
            : proximo &&
              `${faltam === 1 ? "Falta 1 caixa" : `Faltam ${faltam} caixas`} para ${proximo}`}
        </p>
      </div>
      <ol
        aria-label={`${noNivel} de ${BOXES_PER_LEVEL} caixas nesta etapa`}
        className="mt-5 flex items-center"
      >
        {Array.from({ length: BOXES_PER_LEVEL }, (_, i) => {
          const feita = i < noNivel || concluido;
          const atual = i === noNivel && !concluido;
          const ultima = i === BOXES_PER_LEVEL - 1;
          return (
            <li
              key={base + i}
              aria-label={`${ultima ? "Fim da etapa" : `Caixa ${i + 1}`}: ${feita ? "concluída" : atual ? "a próxima" : "a fazer"}`}
              className={cn("flex items-center", i > 0 && "flex-1")}
            >
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className={cn("h-1.5 flex-1", feita || atual ? "bg-highlight" : "bg-secondary")}
                />
              )}
              <span
                aria-hidden="true"
                className={cn(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl sm:h-14 sm:w-14",
                  feita
                    ? "bg-highlight text-highlight-foreground"
                    : atual
                      ? "bg-primary ring-4 ring-primary/20"
                      : "bg-secondary text-muted-foreground",
                )}
              >
                {feita ? (
                  <Check className="h-6 w-6" strokeWidth={3} />
                ) : atual ? (
                  <img
                    src={foxAsset.url}
                    alt=""
                    className={cn(
                      "h-9 w-9 object-contain sm:h-11 sm:w-11",
                      pulouHoje ? "fox-jump" : "fox-idle",
                    )}
                  />
                ) : ultima ? (
                  <Trophy className="h-5 w-5" />
                ) : (
                  <span className="text-sm font-semibold">{i + 1}</span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-sm text-muted-foreground">
        No Desafio Diário, 7 ou 8 acertos valem 1 caixa; 9 ou 10 valem 2.
      </p>
      <LevelUpCelebration
        open={festa}
        level={PATH_LEVELS[nivel] ?? "Nova etapa"}
        onClose={() => setFesta(false)}
        confetti={false}
      />
    </section>
  );
}
