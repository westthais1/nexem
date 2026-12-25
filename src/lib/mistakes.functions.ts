import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { DailyQuestion } from "./daily-challenge";
import type { Mistake, MistakeCounts } from "./mistakes";

/** Desafios recentes que alimentam o caderno (cerca de dois meses de uso diário). */
const NOTEBOOK_RUNS = 60;

export type NotebookItem = Mistake<DailyQuestion>;
export type ReviewResult = {
  correto: boolean;
  resposta: string;
  explicacao: string | null;
  etapa: number;
  volta: string | null;
};

const spDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

/** Lê só dados do próprio estudante; a coluna `questions` é privada, por isso o cliente de serviço. */
async function loadNotebook(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { REVIEW_PREFIX, buildNotebook } = await import("./mistakes");
  const [runs, reviews] = await Promise.all([
    supabaseAdmin
      .from("daily_challenge_runs")
      .select("day,questions,answers")
      .eq("user_id", userId)
      .order("day", { ascending: false })
      .limit(NOTEBOOK_RUNS),
    supabaseAdmin
      .from("enem_user_attempts")
      .select("question_id,foi_correto,created_at")
      .eq("user_id", userId)
      .like("question_id", `${REVIEW_PREFIX}%`)
      .order("created_at", { ascending: false })
      .limit(1000),
  ]);
  if (runs.error || reviews.error) throw new Error("Não foi possível abrir seu Caderno de Erros.");
  const today = spDay(new Date());
  const items = buildNotebook<DailyQuestion>(
    (runs.data ?? []).map((r) => ({
      day: r.day,
      questions: Array.isArray(r.questions) ? (r.questions as unknown as DailyQuestion[]) : [],
      answers: Array.isArray(r.answers)
        ? (r.answers as { questionId: string; letra: string; correto: boolean }[])
        : [],
    })),
    // A consulta vem da mais nova para a mais antiga; a regra precisa da ordem em que aconteceram.
    [...(reviews.data ?? [])].reverse().map((r) => ({
      questionId: r.question_id.slice(REVIEW_PREFIX.length),
      correto: r.foi_correto,
      day: spDay(new Date(r.created_at)),
    })),
    today,
  );
  return { today, items };
}

export const getMistakes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ today: string; items: NotebookItem[] }> => {
    const { today, items } = await loadNotebook(context.userId);
    // O gabarito das questões de hoje só sai do servidor depois da resposta.
    return {
      today,
      items: items.map((i) =>
        i.status === "hoje"
          ? { ...i, question: { ...i.question, resposta_correta: "", explicacao: null } }
          : i,
      ),
    };
  });

export const getMistakeCounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<MistakeCounts> => {
    const { countMistakes } = await import("./mistakes");
    return countMistakes((await loadNotebook(context.userId)).items);
  });

/** Corrige uma revisão no servidor. Não gera XP nem entra nas estatísticas de desempenho. */
export const answerMistake = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z
      .object({ questionId: z.string().min(1).max(200), letter: z.enum(["A", "B", "C", "D", "E"]) })
      .parse(input),
  )
  .handler(async ({ data, context }): Promise<ReviewResult> => {
    const { REVIEW_INTERVALS, REVIEW_PREFIX, addDays } = await import("./mistakes");
    const { today, items } = await loadNotebook(context.userId);
    const item = items.find((i) => String(i.question.id) === data.questionId);
    if (!item) throw new Error("Esta questão não está no seu Caderno de Erros.");
    const q = item.question;
    const resposta = q.resposta_correta.trim().toUpperCase();
    const correto = data.letter === resposta;
    const base = { correto, resposta, explicacao: q.explicacao };
    // Já respondida hoje (outra aba ou outro aparelho): mostra a correção sem contar duas vezes.
    if (item.status !== "hoje") return { ...base, etapa: item.etapa, volta: item.volta };

    const { error } = await context.supabase.from("enem_user_attempts").insert({
      user_id: context.userId,
      question_id: `${REVIEW_PREFIX}${data.questionId}`,
      foi_correto: correto,
      materia_questao: q.materia ?? q.area_conhecimento,
      dificuldade_questao: q.dificuldade == null ? null : String(q.dificuldade),
    });
    if (error) throw new Error("Sua revisão não foi salva. Tente de novo.");
    const etapa = correto ? item.etapa + 1 : 0;
    const wait = REVIEW_INTERVALS[etapa];
    return { ...base, etapa, volta: wait === undefined ? null : addDays(today, wait) };
  });
