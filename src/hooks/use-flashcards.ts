import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { MISTAKES_KEY } from "@/hooks/use-mistakes";
import { supabase } from "@/integrations/supabase/client";
import { markCard, type CardStatus, type DeckCard } from "@/lib/flashcards";
import type { Flashcard } from "@/lib/materials";

/** Mesma chave base da página Meus Materiais: invalidar uma atualiza a outra. */
export const MATERIALS_KEY = ["study-materials"] as const;
export const FLASHCARDS_KEY = [...MATERIALS_KEY, "cards"] as const;

export type CardMaterial = {
  id: string;
  title: string;
  flashcards: Flashcard[];
  card_status: CardStatus;
};

export const todaySP = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

export function useFlashcards() {
  return useQuery({
    queryKey: FLASHCARDS_KEY,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("study_materials")
        .select("id,title,flashcards,card_status")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as CardMaterial[];
    },
    staleTime: 60_000,
  });
}

/** Grava a resposta de um cartão. Lê o estado atual antes, para não apagar respostas de outra tela. */
export function useMarkCard() {
  const client = useQueryClient();
  return useCallback(
    async (card: Pick<DeckCard, "materialId" | "index">, lembrou: boolean) => {
      const { data, error } = await supabase
        .from("study_materials")
        .select("card_status")
        .eq("id", card.materialId)
        .single();
      if (error) throw error;
      const status = (data.card_status ?? {}) as unknown as CardStatus;
      const mark = markCard(status[card.index], lembrou, todaySP());
      const { error: saveError } = await supabase
        .from("study_materials")
        .update({ card_status: { ...status, [card.index]: mark } })
        .eq("id", card.materialId);
      if (saveError) throw saveError;
      await Promise.all([
        client.invalidateQueries({ queryKey: MATERIALS_KEY }),
        client.invalidateQueries({ queryKey: MISTAKES_KEY }),
      ]);
      return mark;
    },
    [client],
  );
}
