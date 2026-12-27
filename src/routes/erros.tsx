import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Check, ChevronDown, Loader2, RotateCcw, Sparkles, X } from "lucide-react";

import { KeyboardHint } from "@/components/KeyboardHint";
import { MaterialLink } from "@/components/MaterialLink";
import { NexMascot } from "@/components/NexMascot";
import { TutorChat } from "@/components/TutorChat";
import { Button } from "@/components/ui/button";
import { ANSWER_LETTERS, useAnswerKeys, type AnswerLetter } from "@/hooks/use-answer-keys";
import { FlashcardSession } from "@/components/FlashcardReview";
import { todaySP, useFlashcards } from "@/hooks/use-flashcards";
import { MISTAKES_KEY, useMistakes } from "@/hooks/use-mistakes";
import type { DailyQuestion } from "@/lib/daily-challenge";
import { CARD_SESSION_SIZE, dueCards, type DeckCard } from "@/lib/flashcards";
import { REVIEW_INTERVALS, REVIEW_SESSION_SIZE, countMistakes, daysUntil } from "@/lib/mistakes";
import { answerMistake, type NotebookItem, type ReviewResult } from "@/lib/mistakes.functions";
import { AREA_INFO, areaOfMateria, type AreaKey } from "@/lib/stats-areas";

const DESC =
  "O que você errou no Desafio Diário e nos seus materiais volta na hora certa, até você dominar.";

export const Route = createFileRoute("/erros")({
  head: () => ({
    meta: [
      { title: "Caderno de Erros — Nexem" },
      { name: "description", content: DESC },
      { property: "og:title", content: "Caderno de Erros — Nexem" },
      { property: "og:description", content: DESC },
    ],
  }),
  component: ErrosPage,
});

const optionText = (q: DailyQuestion, l: AnswerLetter) =>
  ({ A: q.opcao_a, B: q.opcao_b, C: q.opcao_c, D: q.opcao_d, E: q.opcao_e })[l];
const areaOf = (q: DailyQuestion) => areaOfMateria(q.materia) ?? areaOfMateria(q.area_conhecimento);
const originOf = (q: NotebookItem["question"]) =>
  [q.materia ?? q.area_conhecimento, q.material && `Do seu material: ${q.material.title}`]
    .filter(Boolean)
    .join(" · ");
const inDays = (n: number) => (n <= 0 ? "hoje" : n === 1 ? "amanhã" : `em ${n} dias`);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function ErrosPage() {
  const query = useMistakes();
  const flashcards = useFlashcards();
  const [cardSession, setCardSession] = useState<DeckCard[] | null>(null);
  const cards = dueCards(flashcards.data ?? [], todaySP());
  const [area, setArea] = useState<AreaKey | null>(null);
  const [session, setSession] = useState<NotebookItem[] | null>(null);

  const all = useMemo(() => query.data?.items ?? [], [query.data]);
  const items = useMemo(
    () => (area ? all.filter((i) => areaOf(i.question) === area) : all),
    [all, area],
  );
  const counts = countMistakes(items);
  const areas = (Object.keys(AREA_INFO) as AreaKey[]).filter((k) =>
    all.some((i) => areaOf(i.question) === k),
  );
  const due = items.filter((i) => i.status === "hoje");
  const waiting = items.filter((i) => i.status === "agendada");
  const mastered = items.filter((i) => i.status === "dominada");
  const today = query.data?.today ?? "";
  const nextBack = waiting[0]?.volta;

  if (session)
    return (
      <main className="w-full">
        <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 md:py-10">
          <ReviewSession items={session} onExit={() => setSession(null)} />
        </div>
      </main>
    );

  if (cardSession)
    return (
      <main className="w-full">
        <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 md:py-10">
          <h1 className="text-lg font-semibold">Cartões de hoje</h1>
          <FlashcardSession cards={cardSession} onDone={() => setCardSession(null)} />
        </div>
      </main>
    );

  return (
    <main className="w-full">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 md:py-10">
        <h1 className="text-3xl font-semibold">Caderno de Erros</h1>
        <p className="mt-2 max-w-2xl text-pretty text-muted-foreground">{DESC}</p>

        {query.isPending && (
          <p role="status" className="mt-8 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> Abrindo seu caderno…
          </p>
        )}
        {query.isError && (
          <div
            role="alert"
            className="mt-8 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm"
          >
            <p>Não conseguimos abrir seu Caderno de Erros.</p>
            <Button variant="outline" className="mt-3" onClick={() => void query.refetch()}>
              <RotateCcw /> Tentar de novo
            </Button>
          </div>
        )}

        {query.data && all.length === 0 && (
          <section className="mt-8 flex flex-col items-start gap-5 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center">
            <NexMascot mood="neutral" size={88} />
            <div>
              <h2 className="text-xl font-semibold">Nenhum erro por aqui ainda</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Quando você errar uma questão no Desafio Diário ou na trilha de um material, ela
                aparece aqui no dia seguinte.
              </p>
              <Button asChild size="lg" className="mt-4">
                <Link to="/desafio">
                  Ir para o Desafio Diário <ArrowRight />
                </Link>
              </Button>
            </div>
          </section>
        )}

        {query.data && all.length > 0 && (
          <>
            {areas.length > 1 && (
              <div role="group" aria-label="Filtrar por área" className="mt-6 flex flex-wrap gap-2">
                {[null, ...areas].map((k) => (
                  <button
                    key={k ?? "todas"}
                    type="button"
                    aria-pressed={area === k}
                    onClick={() => setArea(k)}
                    className="min-h-10 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                  >
                    {k ? AREA_INFO[k].name : "Todas"}
                  </button>
                ))}
              </div>
            )}

            <section className="mt-6 rounded-2xl border border-border bg-card p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-5">
                <div>
                  <h2 className="text-2xl font-semibold">
                    {counts.hoje > 0
                      ? `${plural(counts.hoje, "questão volta", "questões voltam")} hoje`
                      : "Tudo em dia por hoje"}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {counts.hoje > 0
                      ? "Tente resolver de novo antes de olhar a explicação."
                      : nextBack
                        ? `A próxima questão volta ${inDays(daysUntil(nextBack, today))}.`
                        : "Você dominou todas as questões deste caderno."}
                  </p>
                </div>
                {counts.hoje > 0 && (
                  <Button
                    size="lg"
                    className="w-full sm:w-auto"
                    onClick={() => setSession(due.slice(0, REVIEW_SESSION_SIZE))}
                  >
                    {counts.hoje > REVIEW_SESSION_SIZE
                      ? `Revisar ${REVIEW_SESSION_SIZE} agora`
                      : "Revisar agora"}{" "}
                    <ArrowRight />
                  </Button>
                )}
              </div>
              <p className="mt-5 border-t border-border pt-4 text-sm text-muted-foreground">
                Cada acerto espaça a volta: {REVIEW_INTERVALS[1]} dias, depois {REVIEW_INTERVALS[2]}
                . No terceiro acerto seguido, a questão está dominada.
              </p>
            </section>
          </>
        )}

        {cards.length > 0 && (
          <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 sm:px-7">
            <div>
              <h2 className="text-lg font-semibold">
                {plural(cards.length, "cartão volta", "cartões voltam")} hoje
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">Dos seus materiais.</p>
            </div>
            <Button
              size="lg"
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => setCardSession(cards.slice(0, CARD_SESSION_SIZE))}
            >
              Revisar cartões <ArrowRight />
            </Button>
          </section>
        )}

        <MistakeList title="Agendadas" items={waiting} today={today} />
        <MistakeList title="Dominadas" items={mastered} today={today} />
      </div>
    </main>
  );
}

function Steps({ value }: { value: number }) {
  return (
    <span
      role="img"
      aria-label={`${value} de ${REVIEW_INTERVALS.length} acertos seguidos`}
      className="flex gap-1"
    >
      {REVIEW_INTERVALS.map((_, i) => (
        <span
          key={i}
          className={`h-2 w-5 rounded-full ${i < value ? "bg-highlight" : "bg-border"}`}
        />
      ))}
    </span>
  );
}

function MistakeList({
  title,
  items,
  today,
}: {
  title: string;
  items: NotebookItem[];
  today: string;
}) {
  if (!items.length) return null;
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">
        {title}{" "}
        <span className="font-normal text-muted-foreground tabular-nums">{items.length}</span>
      </h2>
      <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {items.map((i) => {
          const q = i.question;
          const answer = ANSWER_LETTERS.find((l) => l === q.resposta_correta.trim().toUpperCase());
          return (
            <li key={String(q.id)}>
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center gap-4 px-4 py-3 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{q.enunciado}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {originOf(q)}
                      {i.volta ? ` · volta ${inDays(daysUntil(i.volta, today))}` : ""}
                    </span>
                  </span>
                  <Steps value={i.etapa} />
                  <ChevronDown
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                  />
                </summary>
                <div className="space-y-3 px-4 pb-5 pt-1 text-sm">
                  <p className="whitespace-pre-line break-words leading-relaxed">{q.enunciado}</p>
                  {q.imagem_url && (
                    <img
                      src={q.imagem_url}
                      alt="Imagem de apoio da questão"
                      loading="lazy"
                      className="max-h-80 max-w-full rounded-lg object-contain"
                    />
                  )}
                  {answer && (
                    <p>
                      <strong>Resposta: {answer}.</strong> {optionText(q, answer)}
                    </p>
                  )}
                  {q.explicacao && <p className="text-muted-foreground">{q.explicacao}</p>}
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ReviewSession({ items, onExit }: { items: NotebookItem[]; onExit: () => void }) {
  const submit = useServerFn(answerMistake);
  const client = useQueryClient();
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<AnswerLetter | null>(null);
  const [results, setResults] = useState<ReviewResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tutorOpen, setTutorOpen] = useState(false);
  const [hintToken, setHintToken] = useState(0);

  const item = items[index];
  const result = results[index];

  async function confirm() {
    if (busy || !selected || result || !item) return;
    setBusy(true);
    setError("");
    try {
      const r = await submit({ data: { questionId: String(item.question.id), letter: selected } });
      setResults((prev) => [...prev, r]);
      void client.invalidateQueries({ queryKey: MISTAKES_KEY });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sua revisão não foi salva. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }
  function next() {
    setIndex((i) => i + 1);
    setSelected(null);
    setTutorOpen(false);
    setHintToken(0);
  }
  useAnswerKeys({
    enabled: Boolean(item) && !tutorOpen && !busy,
    onPick: (l) => {
      if (!result) setSelected(l);
    },
    onEnter: () => (result ? next() : void confirm()),
  });

  if (!item) {
    const hits = results.filter((r) => r.correto).length;
    const mastered = results.filter((r) => r.volta === null).length;
    return (
      <section className="flex flex-col items-center py-8 text-center">
        <NexMascot mood={hits > 0 ? "celebrating" : "encouraging"} size={112} />
        <h1 className="mt-4 text-3xl font-semibold">Revisão concluída</h1>
        <p className="mt-2 max-w-md text-pretty text-muted-foreground">
          Você acertou {hits} de {results.length}.
          {mastered > 0 ? ` ${plural(mastered, "questão dominada", "questões dominadas")}.` : ""}
          {hits < results.length ? " As que faltaram voltam amanhã." : ""}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button size="lg" onClick={onExit}>
            Voltar ao caderno
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/">Ir para o início</Link>
          </Button>
        </div>
      </section>
    );
  }

  const q = item.question;
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">
          Revisão{" "}
          <span className="font-normal text-muted-foreground tabular-nums">
            {index + 1} de {items.length}
          </span>
        </h1>
        <Button variant="ghost" onClick={onExit}>
          <X /> Sair
        </Button>
      </div>
      <progress
        className="sr-only"
        aria-label="Progresso da revisão"
        max={items.length}
        value={results.length}
      />
      <div aria-hidden="true" className="mt-3 h-2 overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${(results.length / items.length) * 100}%` }}
        />
      </div>

      <section
        key={String(q.id)}
        className="mt-6 rounded-2xl border border-border bg-card p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>{originOf(q)}</span>
          <Steps value={result ? result.etapa : item.etapa} />
        </div>
        <p className="mt-4 whitespace-pre-line break-words leading-relaxed">{q.enunciado}</p>
        {q.imagem_url && (
          <img
            src={q.imagem_url}
            alt="Imagem de apoio da questão"
            className="mx-auto mt-4 max-h-[420px] max-w-full rounded-lg object-contain"
          />
        )}
        <div role="group" aria-label="Alternativas" className="mt-5 space-y-3">
          {ANSWER_LETTERS.map((l) => {
            const correct = result?.resposta === l;
            const chosen = selected === l;
            const tone = correct
              ? "border-success bg-success/10"
              : result && chosen
                ? "border-answer-error/50 bg-answer-error/5"
                : chosen
                  ? "border-primary bg-primary/5"
                  : "border-border bg-background enabled:hover:border-primary/50";
            return (
              <button
                key={l}
                type="button"
                data-answer-option
                aria-pressed={chosen}
                disabled={busy || Boolean(result)}
                onClick={() => setSelected(l)}
                className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-3 py-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${tone}`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border text-xs font-semibold">
                  {l}
                </span>
                <span className="min-w-0 flex-1">{optionText(q, l)}</span>
                {correct ? (
                  <Check className="h-4 w-4 shrink-0" aria-label="Correta" />
                ) : result && chosen ? (
                  <X className="h-4 w-4 shrink-0" aria-label="Incorreta" />
                ) : null}
              </button>
            );
          })}
        </div>

        {error && (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {error}
          </p>
        )}
        {result && (
          <div
            role="status"
            className={`mt-5 rounded-xl border p-4 ${result.correto ? "border-success/40 bg-success/5" : "border-answer-error/40 bg-answer-error/5"}`}
          >
            <p className="font-semibold">
              {result.correto
                ? result.volta === null
                  ? "Dominada! Três acertos seguidos."
                  : `Acertou! Ela volta em ${REVIEW_INTERVALS[result.etapa] ?? 1} dias.`
                : "Ainda não. Ela volta amanhã."}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Resposta correta: {result.resposta}.{" "}
              {result.explicacao ?? "Esta questão ainda não tem explicação."}
            </p>
            {!result.correto && <MaterialLink question={q} className="mt-4" />}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button
            size="lg"
            disabled={busy || (!result && !selected)}
            onClick={() => (result ? next() : void confirm())}
          >
            {busy && <Loader2 className="motion-safe:animate-spin" />}
            {result
              ? index === items.length - 1
                ? "Ver resultado"
                : "Próxima questão"
              : "Confirmar resposta"}
          </Button>
          {!result && (
            <Button
              size="lg"
              variant="outline"
              onClick={() => {
                setTutorOpen(true);
                setHintToken((t) => t + 1);
              }}
            >
              <Sparkles /> Pedir uma pista
            </Button>
          )}
          <KeyboardHint />
        </div>
      </section>
      <TutorChat
        key={`erro-${q.id}`}
        open={tutorOpen}
        onOpenChange={setTutorOpen}
        question={q.enunciado}
        options={ANSWER_LETTERS.map((l) => `${l}) ${optionText(q, l)}`)}
        area={q.area_conhecimento ?? "ENEM"}
        explicacao={null}
        materia={q.materia}
        materialId={q.material?.id}
        hintToken={hintToken}
      />
    </>
  );
}
