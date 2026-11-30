import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { LearningProfile } from "./learning-profile";

/** Desafios recentes considerados no perfil (≈ dois meses de uso diário). */
const PROFILE_RUNS = 60;

/**
 * Perfil de aprendizagem do aluno logado, montado só a partir das respostas do
 * Desafio Diário já corrigidas pelo servidor. Não expõe gabaritos.
 */
export const getLearningProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<LearningProfile> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { buildLearningProfile, profileRunsFromRows } = await import("./learning-profile");
    const { data, error } = await supabaseAdmin
      .from("daily_challenge_runs")
      .select("day,questions,answers")
      .eq("user_id", context.userId)
      .order("day", { ascending: false })
      .limit(PROFILE_RUNS);
    if (error) throw new Error("Não foi possível montar seu perfil de estudo.");
    return buildLearningProfile(profileRunsFromRows(data ?? []));
  });
