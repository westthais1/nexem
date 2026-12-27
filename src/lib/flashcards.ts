import { REVIEW_INTERVALS, addDays, type MistakeStatus } from "./mistakes";

/**
 * Agenda dos flashcards de Meus Materiais, com os mesmos intervalos do Caderno de Erros.
 * Puro e browser-safe. O estado fica em study_materials.card_status, por índice do cartão.
 * Flashcards são autoavaliação: não dão XP nem entram em Estatísticas ou na estimativa TRI.
 */

/** Cartões do material mostrados depois do Desafio Diário. */
export const DAILY_CARDS = 3;
export const CARD_SESSION_SIZE = 10;

/** `dia` é o dia da última resposta; `volta` é null quando o cartão está dominado. */
export type CardSchedule = { etapa: number; volta: string | null; dia: string };
/** "got" e "review" são os valores gravados antes da agenda. */
export type CardMark = "got" | "review" | CardSchedule;
export type CardStatus = Record<string, CardMark>;
export type CardState = MistakeStatus | "nova";

type CardSource = {
  id: string;
  title: string;
  flashcards: { front: string; back: string }[];
  card_status: CardStatus | null;
};
export type DeckCard = {
  materialId: string;
  materialTitle: string;
  index: number;
  front: string;
  back: string;
};

export function cardState(mark: CardMark | undefined, today: string): CardState {
  if (!mark) return "nova";
  if (mark === "got") return "dominada";
  if (mark === "review") return "hoje";
  if (mark.volta === null) return "dominada";
  return mark.volta <= today ? "hoje" : "agendada";
}

/** Lembrou avança uma etapa; não lembrou volta amanhã. Repetir antes da hora não adianta a fila. */
export function markCard(mark: CardMark | undefined, lembrou: boolean, today: string): CardMark {
  if (!lembrou) return { etapa: 0, volta: addDays(today, REVIEW_INTERVALS[0]), dia: today };
  const state = cardState(mark, today);
  if (mark && (state === "agendada" || state === "dominada")) return mark;
  const etapa = (typeof mark === "object" ? mark.etapa : 0) + 1;
  const wait = REVIEW_INTERVALS[etapa];
  return { etapa, volta: wait === undefined ? null : addDays(today, wait), dia: today };
}

export function countDueCards(materials: { card_status: CardStatus | null }[], today: string) {
  return materials.reduce(
    (n, m) =>
      n + Object.values(m.card_status ?? {}).filter((c) => cardState(c, today) === "hoje").length,
    0,
  );
}

function cards(materials: CardSource[], today: string, wanted: CardState): DeckCard[] {
  return materials.flatMap((m) =>
    m.flashcards.flatMap((c, index) =>
      cardState(m.card_status?.[index], today) === wanted
        ? [{ materialId: m.id, materialTitle: m.title, index, front: c.front, back: c.back }]
        : [],
    ),
  );
}

export function dueCards(materials: CardSource[], today: string): DeckCard[] {
  return cards(materials, today, "hoje");
}

/** Depois do desafio: primeiro o que venceu, depois cartões novos do material mais recente. */
export function dailyCards(materials: CardSource[], today: string): DeckCard[] {
  const feitos = materials
    .flatMap((m) => Object.values(m.card_status ?? {}))
    .filter((c) => typeof c === "object" && c.dia === today).length;
  return [...dueCards(materials, today), ...cards(materials, today, "nova")].slice(
    0,
    Math.max(0, DAILY_CARDS - feitos),
  );
}
