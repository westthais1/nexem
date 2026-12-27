/**
 * Caderno de Erros: decide quando cada questão errada no Desafio Diário ou na trilha de um material volta.
 * Puro e browser-safe. As respostas vêm sempre de dados já corrigidos no servidor:
 * daily_challenge_runs (erro original) e enem_user_attempts com prefixo REVIEW_PREFIX (revisões).
 */

/** Prefixo que separa revisões das tentativas que medem desempenho (estatísticas e TRI ignoram). */
export const REVIEW_PREFIX = "revisao:";
/** Dias até a próxima revisão depois do erro, do 1º e do 2º acerto seguidos. */
export const REVIEW_INTERVALS = [1, 3, 7] as const;
/** Máximo por sessão: cabe com folga na rotina de 15 minutos. */
export const REVIEW_SESSION_SIZE = 10;

export type MistakeRun<Q extends { id: number | string }> = {
  day: string;
  questions: Q[];
  answers: { questionId: string; letra: string; correto: boolean }[];
};
export type ReviewEvent = { questionId: string; correto: boolean; day: string };
export type MistakeStatus = "hoje" | "agendada" | "dominada";
export type Mistake<Q> = {
  question: Q;
  /** Letra marcada no último erro do desafio. */
  letraErrada: string;
  erros: number;
  /** Acertos seguidos em revisões, de 0 a 3. */
  etapa: number;
  status: MistakeStatus;
  /** Dia em que a questão volta (null quando dominada). */
  volta: string | null;
};

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function daysUntil(day: string, today: string): number {
  return Math.round(
    (Date.parse(`${day}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86_400_000,
  );
}

/** Um acerto avança uma etapa; qualquer erro volta para o começo. */
export function buildNotebook<Q extends { id: number | string }>(
  runs: MistakeRun<Q>[],
  reviews: ReviewEvent[],
  today: string,
): Mistake<Q>[] {
  type Acc = { question: Q; letra: string; erros: number; etapa: number; volta: string | null };
  const items = new Map<string, Acc>();

  const events: {
    day: string;
    order: number;
    id: string;
    correto: boolean;
    letra?: string;
    question?: Q;
  }[] = [];
  for (const run of runs) {
    const byId = new Map(run.questions.map((q) => [String(q.id), q]));
    for (const a of run.answers) {
      const question = byId.get(String(a.questionId));
      if (question)
        events.push({
          day: run.day,
          order: 0,
          id: String(a.questionId),
          correto: a.correto,
          letra: a.letra,
          question,
        });
    }
  }
  reviews.forEach((r) =>
    events.push({ day: r.day, order: 1, id: r.questionId, correto: r.correto }),
  );
  events.sort((a, b) => a.day.localeCompare(b.day) || a.order - b.order);

  for (const e of events) {
    const item = items.get(e.id);
    if (!e.correto) {
      const question = e.question ?? item?.question;
      if (!question) continue;
      items.set(e.id, {
        question,
        letra: e.letra ?? item?.letra ?? "",
        erros: (item?.erros ?? 0) + 1,
        etapa: 0,
        volta: addDays(e.day, REVIEW_INTERVALS[0]),
      });
    } else if (item && item.volta && e.day >= item.volta) {
      // Repetir antes da hora não adianta a fila: o intervalo é o que fixa o conteúdo.
      item.etapa += 1;
      const wait = REVIEW_INTERVALS[item.etapa];
      item.volta = wait === undefined ? null : addDays(e.day, wait);
    }
  }

  return [...items.values()]
    .map(({ letra, ...i }): Mistake<Q> => ({
      ...i,
      letraErrada: letra,
      status: i.volta === null ? "dominada" : i.volta <= today ? "hoje" : "agendada",
    }))
    .sort(
      (a, b) =>
        rank(a.status) - rank(b.status) ||
        (a.volta ?? "").localeCompare(b.volta ?? "") ||
        b.erros - a.erros,
    );
}

const rank = (s: MistakeStatus) => (s === "hoje" ? 0 : s === "agendada" ? 1 : 2);

export type MistakeCounts = {
  hoje: number;
  agendadas: number;
  dominadas: number;
  /** Flashcards de Meus Materiais que voltam hoje. */
  cartoes: number;
};
export function countMistakes(items: { status: MistakeStatus }[], cartoes = 0): MistakeCounts {
  const n = (s: MistakeStatus) => items.filter((i) => i.status === s).length;
  return { hoje: n("hoje"), agendadas: n("agendada"), dominadas: n("dominada"), cartoes };
}
