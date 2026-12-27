import { subjectOf } from "./mastery";
import { addDays } from "./mistakes";
import { pickWeakest } from "./next-steps";

/**
 * Resumo da semana (segunda a domingo) montado só com o que o estudante fez.
 * Puro: recebe os desafios e as revisões já corrigidos no servidor.
 */
export type RecapRun = {
  day: string;
  questions: { id: number | string; materia: string | null; area_conhecimento: string | null }[];
  answers: { questionId: string; correto: boolean }[];
};
export type RecapReview = { questionId: string; correto: boolean; day: string };
export type WeekNumbers = {
  desafios: number;
  questoes: number;
  acertos: number;
  revisoes: number;
};
export type WeeklyRecap = {
  /** Na segunda, antes de qualquer resposta, o resumo mostra a semana que fechou. */
  semana: "atual" | "passada";
  atual: WeekNumbers;
  /** Semana imediatamente anterior à mostrada, só quando houve estudo nela. */
  anterior: WeekNumbers | null;
  /** Matéria com menor acerto na semana mostrada (mínimo de respostas e pelo menos um erro). */
  reforcar: { slug: string; label: string; acertos: number; total: number } | null;
};
/** Com menos respostas que isso, a semana ainda não aponta uma matéria. */
export const RECAP_MIN_ANSWERS = 3;

export function mondayOf(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  return addDays(day, -((d.getUTCDay() + 6) % 7));
}

export function buildWeeklyRecap(
  runs: RecapRun[],
  reviews: RecapReview[],
  today: string,
): WeeklyRecap | null {
  const inicio = mondayOf(today);
  const semanaDe = (start: string) => {
    const fim = addDays(start, 6);
    const dentro = (d: string) => d >= start && d <= fim;
    const r = runs.filter((x) => dentro(x.day) && x.answers.length > 0);
    const respostas = r.flatMap((x) => x.answers);
    const n: WeekNumbers = {
      desafios: r.length,
      questoes: respostas.length,
      acertos: respostas.filter((a) => a.correto).length,
      revisoes: reviews.filter((v) => dentro(v.day)).length,
    };
    return { n, r, vazia: n.questoes === 0 && n.revisoes === 0 };
  };
  const esta = semanaDe(inicio);
  const passada = semanaDe(addDays(inicio, -7));
  if (esta.vazia && passada.vazia) return null;
  const mostrada = esta.vazia ? passada : esta;
  const antes = esta.vazia ? semanaDe(addDays(inicio, -14)) : passada;

  const porMateria = new Map<
    string,
    { key: string; slug: string; label: string; total: number; acertos: number }
  >();
  for (const run of mostrada.r) {
    const porId = new Map(run.questions.map((q) => [String(q.id), q]));
    for (const a of run.answers) {
      const q = porId.get(String(a.questionId));
      const s = q && subjectOf(q.materia, q.area_conhecimento);
      if (!s) continue;
      const t = porMateria.get(s.slug) ?? {
        key: s.slug,
        slug: s.slug,
        label: s.label,
        total: 0,
        acertos: 0,
      };
      t.total += 1;
      if (a.correto) t.acertos += 1;
      porMateria.set(s.slug, t);
    }
  }
  const fraca = pickWeakest(
    [...porMateria.values()].filter((t) => t.total >= RECAP_MIN_ANSWERS && t.acertos < t.total),
  );
  return {
    semana: esta.vazia ? "passada" : "atual",
    atual: mostrada.n,
    anterior: antes.vazia ? null : antes.n,
    reforcar: fraca && {
      slug: fraca.slug,
      label: fraca.label,
      acertos: fraca.acertos,
      total: fraca.total,
    },
  };
}

