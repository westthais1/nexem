import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { CardStatus } from "./flashcards";
import type { MaterialRef } from "./material-match";
import type { MaterialProgress } from "./material-path";
import type { MaterialStanding } from "./material-progress";
import type { PathStep } from "./materials";

export type MaterialSummary = MaterialRef & {
  arquivo: string;
  imagem: boolean;
  /** Nome das matérias para mostrar ao estudante. */
  materias: string[];
} & MaterialStanding;

/**
 * Lista leve dos materiais do próprio estudante. A trilha completa (com questões e gabaritos)
 * fica no servidor: só a página do material aberto carrega o conteúdo.
 */
export const getMaterialIndex = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<MaterialSummary[]> => {
    const { materialRef } = await import("./material-match");
    const { materialStanding } = await import("./material-progress");
    const { canonicalSubjectName } = await import("./stats-areas");
    const { SUBJECT_BY_SLUG } = await import("./mastery");
    const { data, error } = await context.supabase
      .from("study_materials")
      .select("id,title,file_name,file_type,path,flashcards,card_status,step_status")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error("Não foi possível abrir seus materiais.");
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    return (data ?? []).map((m) => {
      const path = Array.isArray(m.path) ? (m.path as unknown as PathStep[]) : [];
      const ref = materialRef({ id: m.id, title: m.title || m.file_name, path });
      const nomes = ref.subjects.flatMap((s) => SUBJECT_BY_SLUG.get(s)?.label ?? []);
      // Sem matéria reconhecida, vale o assunto que a trilha do próprio material informa.
      const livre = path.find((s) => !s.final && s.subject)?.subject;
      return {
        ...ref,
        arquivo: m.file_name,
        imagem: m.file_type.startsWith("image/"),
        materias: nomes.length ? nomes : livre ? [canonicalSubjectName(livre) ?? livre] : [],
        ...materialStanding(
          {
            cardCount: Array.isArray(m.flashcards) ? m.flashcards.length : 0,
            path,
            card_status: m.card_status as unknown as CardStatus | null,
            step_status: m.step_status as unknown as MaterialProgress | null,
          },
          today,
        ),
      };
    });
  });
