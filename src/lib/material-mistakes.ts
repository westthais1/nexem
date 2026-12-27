import type { DailyQuestion } from "./daily-challenge";
import type { PathStep } from "./materials";
import type { MistakeRun } from "./mistakes";

/**
 * Leva para o Caderno de Erros as questões erradas na trilha de Meus Materiais.
 * Puro: recebe tentativas já corrigidas no servidor e a trilha salva do material.
 */
export const MATERIAL_PREFIX = "material:";
export type NotebookQuestion = DailyQuestion & { material?: { id: string; title: string } };
export type MaterialAttempt = { questionId: string; correto: boolean; day: string };

export function parseMaterialId(questionId: string) {
  const m = /^material:([^:]+):(\d+):(\d+)$/.exec(questionId);
  return m ? { materialId: m[1]!, step: Number(m[2]), question: Number(m[3]) } : null;
}

export function materialRuns(
  attempts: MaterialAttempt[],
  materials: { id: string; title: string; path: PathStep[] }[],
): MistakeRun<NotebookQuestion>[] {
  const byId = new Map(materials.map((m) => [m.id, m]));
  return attempts.flatMap((a) => {
    const ref = parseMaterialId(a.questionId);
    const material = ref && byId.get(ref.materialId);
    const step = ref && material?.path[ref.step];
    const q = ref && step?.questions?.[ref.question];
    // Material apagado ou trilha refeita: a questão sai do caderno.
    if (!material || !step || !q || q.options.length !== 5) return [];
    const [a1, b, c, d, e] = q.options as [string, string, string, string, string];
    const question: NotebookQuestion = {
      id: a.questionId,
      enunciado: q.prompt,
      opcao_a: a1,
      opcao_b: b,
      opcao_c: c,
      opcao_d: d,
      opcao_e: e,
      resposta_correta: "ABCDE"[q.answer] ?? "A",
      area_conhecimento: step.final ? null : step.subject || null,
      materia: step.final ? null : step.subject || null,
      dificuldade: null,
      explicacao: q.explanation || null,
      imagem_url: null,
      material: { id: material.id, title: material.title },
    };
    return [
      {
        day: a.day,
        questions: [question],
        answers: [{ questionId: a.questionId, letra: "", correto: a.correto }],
      },
    ];
  });
}
