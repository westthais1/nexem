import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Lock, Swords, X } from "lucide-react";

import { NexMascot } from "@/components/NexMascot";
import { useGameState } from "@/components/GameProgress";
import { Button } from "@/components/ui/button";
import { AREA_LABELS } from "@/lib/student-onboarding";
import { AREA_INFO } from "@/lib/stats-areas";
import type { TodayAction } from "@/lib/next-steps";

const cta =
  "h-12 w-full rounded-xl bg-background px-6 text-base font-semibold text-primary shadow-none hover:bg-background/90 sm:w-auto";

type Props = {
  firstName: string | null;
  next: TodayAction | null;
  /** Primeiro desafio da conta. */
  first?: boolean;
  isPremium: boolean;
  onUpgrade: () => void;
};

/** Abertura do painel: os 15 minutos do dia são a única ação em destaque. */
export function MissionPanel({ firstName, next, first = false, isPremium, onUpgrade }: Props) {
  const game = useGameState();
  const run = game.data?.run ?? null;
  const answered = run?.answers.length ?? 0;
  const done = Boolean(run?.completed);
  const left = 10 - answered;
  const hits = run?.answers.filter((a) => a.correto).length ?? 0;

  const title = done
    ? "Seus 15\u00a0minutos de hoje estão feitos."
    : answered > 0
      ? `${left === 1 ? "Falta 1 questão" : `Faltam ${left} questões`} para fechar o dia.`
      : first
        ? "Vamos fazer seu primeiro desafio?"
        : "Seus 15\u00a0minutos de hoje.";
  const text = done
    ? `Você acertou ${hits} de 10. ${next?.kind === "livre" ? "Amanhã tem mais." : "Se tiver mais um tempinho, o próximo passo é este:"}`
    : answered > 0
      ? "Você para e volta quando quiser: seu lugar fica guardado."
      : first
        ? "São 10 questões. Erre à vontade: é assim que o Nexem descobre por onde começar com você."
        : "10 questões no seu nível. Termine para manter a sequência e abrir o baú.";

  return (
    <section
      aria-labelledby="mission-title"
      className="relative overflow-hidden rounded-3xl bg-primary px-5 py-6 text-primary-foreground sm:px-8 sm:py-8 md:px-10 md:py-10"
    >
      <div className="grid gap-x-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-4">
            <p className="text-base font-medium text-primary-foreground/85">
              Oi{firstName ? `, ${firstName}` : ""}!
            </p>
            <NexMascot mood={done ? "celebrating" : "neutral"} size={56} className="md:hidden" />
          </div>
          <h1
            id="mission-title"
            className="mt-1 max-w-xl text-balance text-3xl font-bold leading-tight sm:text-4xl md:text-5xl"
          >
            {title}
          </h1>
          <p className="mt-3 max-w-lg text-pretty text-base text-primary-foreground/85">{text}</p>

          <ol
            className="mt-6 grid max-w-lg grid-cols-10 gap-1.5"
            aria-label={`Desafio de hoje: ${answered} de 10 respondidas`}
          >
            {Array.from({ length: 10 }, (_, i) => {
              const a = run?.answers[i];
              return (
                <li
                  key={i}
                  aria-label={`Questão ${i + 1}: ${a ? (a.correto ? "acertou" : "errou") : "a responder"}`}
                  className={`flex h-8 items-center justify-center rounded-lg text-xs font-semibold tabular-nums ${
                    a
                      ? a.correto
                        ? "bg-highlight text-highlight-foreground"
                        : "bg-primary-foreground/30"
                      : i === answered && game.data
                        ? "ring-2 ring-inset ring-primary-foreground"
                        : "bg-primary-foreground/12 text-primary-foreground/80"
                  }`}
                >
                  {a ? (
                    a.correto ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <X className="h-4 w-4" />
                    )
                  ) : i >= 8 ? (
                    <Swords className="h-3.5 w-3.5" />
                  ) : (
                    i + 1
                  )}
                </li>
              );
            })}
          </ol>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            {done ? (
              <>
                <NextAction next={next} isPremium={isPremium} onUpgrade={onUpgrade} />
                <Link
                  to="/desafio"
                  className="rounded-sm text-sm font-medium underline underline-offset-4 hover:no-underline"
                >
                  Ver resultado de hoje
                </Link>
              </>
            ) : (
              <Button asChild className={cta}>
                <Link to="/desafio">
                  {answered > 0 ? "Continuar desafio" : "Começar agora"} <ArrowRight />
                </Link>
              </Button>
            )}
          </div>
        </div>
        <div className="hidden h-52 w-52 items-center justify-center rounded-full bg-primary-foreground/10 md:flex">
          <NexMascot mood={done ? "celebrating" : "neutral"} size={160} />
        </div>
      </div>
    </section>
  );
}

/** Botão do próximo passo do dia; o mesmo no painel e no resultado do desafio. */
export function NextAction({ next, isPremium, onUpgrade, className = cta }: Pick<Props, "next" | "isPremium" | "onUpgrade"> & { className?: string }) {
  if (!next) return null;
  switch (next.kind) {
    case "revisar":
      return (
        <Button asChild className={className}>
          <Link to="/erros">
            Fazer a revisão de hoje <ArrowRight />
          </Link>
        </Button>
      );
    case "redacao":
      return (
        <Button asChild className={className}>
          <Link to="/redacao">
            Escrever a redação de hoje <ArrowRight />
          </Link>
        </Button>
      );
    case "perfil":
      return (
        <Button asChild className={className}>
          <Link to="/perfil">
            Criar meu cronograma <ArrowRight />
          </Link>
        </Button>
      );
    case "treinar":
      return isPremium ? (
        <Button asChild className={className}>
          <Link to="/simulado" search={{ subject: AREA_INFO[next.area].subject }}>
            Treinar {AREA_LABELS[next.area]} <ArrowRight />
          </Link>
        </Button>
      ) : (
        <Button className={className} onClick={onUpgrade}>
          <Lock /> Treinar {AREA_LABELS[next.area]} com o Pro
        </Button>
      );
    default:
      return (
        <Button asChild className={className}>
          <Link to="/estatisticas">
            Ver minha evolução <ArrowRight />
          </Link>
        </Button>
      );
  }
}
