import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Loader2, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useFlashcards, useMarkCard, todaySP } from "@/hooks/use-flashcards";
import { dailyCards, type DeckCard } from "@/lib/flashcards";

/** Sessão curta de flashcards. O baralho é fixado na abertura para não mudar no meio. */
export function FlashcardSession({
  cards,
  onDone,
  doneLabel = "Voltar ao caderno",
}: {
  cards: DeckCard[];
  onDone?: () => void;
  doneLabel?: string;
}) {
  const mark = useMarkCard();
  const [deck] = useState(cards);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [hits, setHits] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const card = deck[index];

  async function answer(lembrou: boolean) {
    if (!card || busy) return;
    setBusy(true);
    setError("");
    try {
      await mark(card, lembrou);
      if (lembrou) setHits((h) => h + 1);
      setIndex((i) => i + 1);
      setFlipped(false);
    } catch {
      setError("Sua resposta não foi salva. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  if (!card)
    return (
      <div role="status" className="mt-4">
        <p className="font-semibold">
          Pronto! Você lembrou de {hits} de {deck.length}.
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {hits < deck.length
            ? "O que faltou volta amanhã no seu Caderno de Erros."
            : "Eles voltam daqui a alguns dias para fixar."}
        </p>
        {onDone && (
          <Button className="mt-4" onClick={onDone}>
            {doneLabel}
          </Button>
        )}
      </div>
    );

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span className="min-w-0 truncate">{card.materialTitle}</span>
        <span className="shrink-0 tabular-nums">
          {index + 1} de {deck.length}
        </span>
      </div>
      <div
        aria-live="polite"
        className="mt-3 flex min-h-44 flex-col justify-center rounded-2xl border-2 border-primary/25 bg-background p-5 text-center"
      >
        <p className="text-lg font-semibold leading-relaxed">{card.front}</p>
        {flipped && (
          <p className="mt-4 border-t border-border pt-4 leading-relaxed text-muted-foreground">
            {card.back}
          </p>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="mt-4 grid gap-3 sm:flex sm:justify-center">
        {flipped ? (
          <>
            <Button size="lg" variant="outline" disabled={busy} onClick={() => void answer(false)}>
              <RotateCcw /> Não lembrei
            </Button>
            <Button size="lg" disabled={busy} onClick={() => void answer(true)}>
              {busy ? <Loader2 className="motion-safe:animate-spin" /> : <Check />} Lembrei
            </Button>
          </>
        ) : (
          <Button size="lg" onClick={() => setFlipped(true)}>
            Ver resposta
          </Button>
        )}
      </div>
    </div>
  );
}

/** Fim do Desafio Diário: até 3 cartões do que o próprio estudante enviou. */
export function DailyMaterialCards() {
  const { data } = useFlashcards();
  if (!data) return null;
  return <DailyMaterialCardsReady key="pronto" materials={data} />;
}

function DailyMaterialCardsReady({
  materials,
}: {
  materials: NonNullable<ReturnType<typeof useFlashcards>["data"]>;
}) {
  const [cards] = useState(() => dailyCards(materials, todaySP()));
  if (materials.length > 0 && cards.length === 0) return null;
  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h3 className="text-lg font-semibold">Do seu material</h3>
      {materials.length === 0 ? (
        <>
          <p className="mt-1 text-sm text-muted-foreground">
            Envie a matéria da sua próxima prova e ela aparece aqui todo dia, em cartões rápidos.
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link to="/materiais">Enviar um material</Link>
          </Button>
        </>
      ) : (
        <FlashcardSession cards={cards} />
      )}
    </section>
  );
}
