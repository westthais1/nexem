/**
 * Perfil de aprendizagem do aluno, calculado a partir das respostas do
 * Desafio Diário (corrigidas pelo servidor em daily_challenge_runs).
 * Puro e browser-safe: a mesma regra alimenta a tela de perfil, o resumo do
 * desafio e a escolha das questões do dia seguinte.
 */
import { subjectOf } from "@/lib/mastery";
import { trackOf, type TrackKey } from "@/lib/progress";

/** Respostas mínimas numa matéria antes de chamá-la de forte ou fraca. */
export const MIN_ANSWERS = 4;
/** Peso do "palpite neutro" (50%) usado para suavizar matérias com poucas respostas. */
const PRIOR_WEIGHT = 3;
const STRONG_AT = 0.65;
const WEAK_BELOW = 0.55;
const EASY_MAX = 40;
const HARD_MIN = 65;

export type ProfileQuestion = {
  id: number | string;
  materia: string | null;
  area_conhecimento: string | null;
  dificuldade?: number | string | null;
};
export type ProfileAnswer = { questionId: string; correto: boolean; dificuldade?: number | string | null };
export type ProfileRun = { day: string; questions: ProfileQuestion[]; answers: ProfileAnswer[] };

type Tally = { total: number; acertos: number };
export type SubjectStat = {
  slug: string;
  label: string;
  track: TrackKey | null;
  total: number;
  acertos: number;
  /** Acerto bruto, 0–100. */
  pct: number;
  /** Acerto suavizado (0–1) usado para ordenar; evita julgar por 1 ou 2 questões. */
  score: number;
  facil: Tally;
  dificil: Tally;
  /** Acerto nas últimas 5 respostas da matéria, 0–100 (null com menos de 5). */
  recentePct: number | null;
  tendencia: "subindo" | "caindo" | null;
  /** Assuntos específicos (coluna `materia`) em que mais errou. */
  assuntosErrados: { nome: string; erros: number }[];
  ultimoDia: string;
};
export type ProfileInsight = { slug: string; label: string; motivo: string };
export type LearningProfile = {
  respostas: number;
  acertos: number;
  diasDeDesafio: number;
  materias: SubjectStat[];
  fortes: ProfileInsight[];
  treinar: ProfileInsight[];
  poucoVistas: { slug: string; label: string; total: number }[];
  porDificuldade: { facil: Tally; medio: Tally; dificil: Tally };
  padrao: "erra-faceis" | "trava-dificeis" | null;
  /** Matérias que o próximo desafio deve reforçar (slugs), da mais urgente para a menos. */
  foco: string[];
};

const TRACK_FALLBACK: Record<TrackKey, string> = {
  matematica: "Matemática: outros temas",
  linguagens: "Linguagens: outros temas",
  humanas: "Humanas: outros temas",
  natureza: "Natureza: outros temas",
};

function cleanTopic(v: string | null): string | null {
  const t = (v ?? "").replace(/\s+/g, " ").trim();
  return t || null;
}

/** Agrupa a questão numa das 15 matérias; o que não casa vira "outros temas" da área. */
function bucketOf(q: ProfileQuestion): { slug: string; label: string; track: TrackKey | null } | null {
  const s = subjectOf(cleanTopic(q.materia), q.area_conhecimento);
  if (s) return { slug: s.slug, label: s.label, track: s.track };
  const tr = trackOf(q.area_conhecimento);
  return tr ? { slug: `outros-${tr}`, label: TRACK_FALLBACK[tr], track: tr } : null;
}

/** Nome curto do assunto: "Química - Reações" vira "Reações"; o nome da própria matéria não conta. */
function topicName(materia: string | null, label: string): string | null {
  const t = cleanTopic(materia);
  if (!t) return null;
  const parts = t.split(/\s+[-/]\s+/);
  const nome = parts.length > 1 ? parts.slice(1).join(" / ") : t;
  return nome.toLowerCase() === label.toLowerCase() ? null : nome;
}

const pct = (t: Tally) => (t.total ? Math.round((t.acertos / t.total) * 100) : 0);
const smooth = (t: Tally) => (t.acertos + 0.5 * PRIOR_WEIGHT) / (t.total + PRIOR_WEIGHT);
const num = (v: unknown, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

function whyWeak(s: SubjectStat): string {
  if (s.tendencia === "caindo" && s.recentePct !== null) return `Caiu para ${s.recentePct}% nas últimas questões`;
  if (s.facil.total >= 2 && s.facil.acertos / s.facil.total < 0.6)
    return `Errou ${s.facil.total - s.facil.acertos} de ${s.facil.total} questões fáceis`;
  const temas = s.assuntosErrados.slice(0, 2).map((a) => a.nome);
  const base = `Acertou ${s.acertos} de ${s.total}`;
  return temas.length ? `${base} · errou em ${temas.join(" e ")}` : base;
}

function whyStrong(s: SubjectStat): string {
  if (s.dificil.acertos >= 2) return `Acertou ${s.dificil.acertos} de ${s.dificil.total} questões difíceis`;
  if (s.tendencia === "subindo" && s.recentePct !== null) return `Subiu para ${s.recentePct}% nas últimas questões`;
  return `Acertou ${s.acertos} de ${s.total}`;
}

export function buildLearningProfile(runs: ProfileRun[]): LearningProfile {
  type Acc = SubjectStat & { seq: boolean[]; topicos: Map<string, number> };
  const acc = new Map<string, Acc>();
  const dif = { facil: { total: 0, acertos: 0 }, medio: { total: 0, acertos: 0 }, dificil: { total: 0, acertos: 0 } };
  let respostas = 0;
  let acertos = 0;
  const dias = new Set<string>();

  const ordered = [...runs].sort((a, b) => a.day.localeCompare(b.day));
  for (const run of ordered) {
    const byId = new Map(run.questions.map((q) => [String(q.id), q]));
    for (const a of run.answers) {
      const q = byId.get(String(a.questionId));
      if (!q) continue;
      const b = bucketOf(q);
      if (!b) continue;
      dias.add(run.day);
      respostas++;
      if (a.correto) acertos++;
      const d = num(a.dificuldade ?? q.dificuldade, 50);
      const faixa = d < EASY_MAX ? dif.facil : d >= HARD_MIN ? dif.dificil : dif.medio;
      faixa.total++;
      if (a.correto) faixa.acertos++;

      const s =
        acc.get(b.slug) ??
        ({
          ...b,
          total: 0,
          acertos: 0,
          pct: 0,
          score: 0,
          facil: { total: 0, acertos: 0 },
          dificil: { total: 0, acertos: 0 },
          recentePct: null,
          tendencia: null,
          assuntosErrados: [],
          ultimoDia: run.day,
          seq: [],
          topicos: new Map(),
        } as Acc);
      s.total++;
      if (a.correto) s.acertos++;
      if (d < EASY_MAX) {
        s.facil.total++;
        if (a.correto) s.facil.acertos++;
      } else if (d >= HARD_MIN) {
        s.dificil.total++;
        if (a.correto) s.dificil.acertos++;
      }
      s.seq.push(a.correto);
      s.ultimoDia = run.day;
      const topico = topicName(q.materia, s.label);
      if (!a.correto && topico) {
        s.topicos.set(topico, (s.topicos.get(topico) ?? 0) + 1);
      }
      acc.set(b.slug, s);
    }
  }

  const materias: SubjectStat[] = [...acc.values()].map(({ seq, topicos, ...s }) => {
    const recentes = seq.slice(-5);
    const antes = seq.slice(0, -5);
    const recentePct = recentes.length >= 5 ? Math.round((recentes.filter(Boolean).length / 5) * 100) : null;
    const antesPct = antes.length >= 3 ? (antes.filter(Boolean).length / antes.length) * 100 : null;
    const tendencia =
      recentePct !== null && antesPct !== null
        ? recentePct - antesPct >= 20
          ? "subindo"
          : antesPct - recentePct >= 20
            ? "caindo"
            : null
        : null;
    return {
      ...s,
      pct: pct(s),
      score: smooth(s),
      recentePct,
      tendencia,
      assuntosErrados: [...topicos.entries()]
        .map(([nome, erros]) => ({ nome, erros }))
        .sort((x, y) => y.erros - x.erros || x.nome.localeCompare(y.nome))
        .slice(0, 3),
    };
  });
  // Matérias com respostas suficientes primeiro (da mais forte à mais fraca); as recém-vistas no fim.
  materias.sort(
    (a, b) =>
      Number(b.total >= MIN_ANSWERS) - Number(a.total >= MIN_ANSWERS) || b.score - a.score || b.total - a.total,
  );

  const confiaveis = materias.filter((m) => m.total >= MIN_ANSWERS);
  const fortesStats = confiaveis.filter((m) => m.score >= STRONG_AT).slice(0, 3);
  const fracasStats = [...confiaveis]
    .filter((m) => m.score < WEAK_BELOW || m.tendencia === "caindo")
    .sort((a, b) => a.score - b.score)
    .slice(0, 3);
  const poucoVistas = materias
    .filter((m) => m.total < MIN_ANSWERS)
    .sort((a, b) => a.total - b.total)
    .map((m) => ({ slug: m.slug, label: m.label, total: m.total }));

  const facilPct = dif.facil.total >= 4 ? dif.facil.acertos / dif.facil.total : null;
  const dificilPct = dif.dificil.total >= 4 ? dif.dificil.acertos / dif.dificil.total : null;
  const padrao =
    facilPct !== null && dificilPct !== null && facilPct < 0.6 && dificilPct >= facilPct
      ? "erra-faceis"
      : facilPct !== null && facilPct >= 0.75 && dificilPct !== null && dificilPct < 0.3
        ? "trava-dificeis"
        : null;

  // Só matérias do catálogo podem virar foco (o sorteio filtra por elas).
  const foco = [...fracasStats.map((m) => m.slug), ...poucoVistas.map((m) => m.slug)]
    .filter((slug) => !slug.startsWith("outros-"))
    .slice(0, 2);

  return {
    respostas,
    acertos,
    diasDeDesafio: dias.size,
    materias,
    fortes: fortesStats.map((m) => ({ slug: m.slug, label: m.label, motivo: whyStrong(m) })),
    treinar: fracasStats.map((m) => ({ slug: m.slug, label: m.label, motivo: whyWeak(m) })),
    poucoVistas,
    porDificuldade: dif,
    padrao,
    foco,
  };
}

/** Converte linhas de daily_challenge_runs no formato do perfil. */
export function profileRunsFromRows(rows: { day: string; questions: unknown; answers: unknown }[]): ProfileRun[] {
  return rows.map((r) => ({
    day: r.day,
    questions: Array.isArray(r.questions) ? (r.questions as ProfileQuestion[]) : [],
    answers: Array.isArray(r.answers) ? (r.answers as ProfileAnswer[]) : [],
  }));
}

