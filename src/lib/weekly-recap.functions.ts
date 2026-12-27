import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { RecapRun, WeeklyRecap } from "./weekly-recap";

/** Semana do próprio estudante. A coluna `questions` é privada, por isso o cliente de serviço; só somas saem daqui. */
export const getWeeklyRecap = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<WeeklyRecap | null> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { buildWeeklyRecap, mondayOf } = await import("./weekly-recap");
    const { REVIEW_PREFIX, addDays } = await import("./mistakes");
    const spDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const today = spDay(new Date());
    const since = addDays(mondayOf(today), -14);
    const [runs, reviews] = await Promise.all([
      supabaseAdmin
        .from("daily_challenge_runs")
        .select("day,questions,answers")
        .eq("user_id", context.userId)
        .gte("day", since),
      supabaseAdmin
        .from("enem_user_attempts")
        .select("question_id,foi_correto,created_at")
        .eq("user_id", context.userId)
        .like("question_id", `${REVIEW_PREFIX}%`)
        .gte("created_at", `${since}T00:00:00-03:00`),
    ]);
    if (runs.error || reviews.error) throw new Error("Não foi possível montar o resumo da semana.");
    return buildWeeklyRecap(
      (runs.data ?? []).map((r) => ({
        day: r.day,
        questions: Array.isArray(r.questions)
          ? (r.questions as unknown as RecapRun["questions"])
          : [],
        answers: Array.isArray(r.answers) ? (r.answers as unknown as RecapRun["answers"]) : [],
      })),
      (reviews.data ?? []).map((r) => ({
        questionId: r.question_id,
        correto: r.foi_correto,
        day: spDay(new Date(r.created_at)),
      })),
      today,
    );
  });
