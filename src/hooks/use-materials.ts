import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { MATERIALS_KEY } from "@/hooks/use-flashcards";
import { supabase } from "@/integrations/supabase/client";
import type { CardStatus } from "@/lib/flashcards";
import { getMaterialIndex } from "@/lib/material-index.functions";
import type { MaterialProgress } from "@/lib/material-path";
import type { Flashcard, PathStep } from "@/lib/materials";

/** Tudo parte de MATERIALS_KEY: gravar um cartão ou uma etapa atualiza lista, material aberto e cartões. */
export const MATERIAL_INDEX_KEY = [...MATERIALS_KEY, "index"] as const;
export const materialKey = (id: string) => [...MATERIALS_KEY, "one", id] as const;

export type Material = {
  id: string;
  file_name: string;
  title: string;
  bullets: string[];
  detailed: string;
  flashcards: Flashcard[];
  path: PathStep[];
  card_status: CardStatus;
  step_status: MaterialProgress;
};

export function useMaterialIndex() {
  const fn = useServerFn(getMaterialIndex);
  return useQuery({ queryKey: MATERIAL_INDEX_KEY, queryFn: () => fn(), staleTime: 60_000 });
}

export function useMaterial(id: string | undefined) {
  return useQuery({
    queryKey: materialKey(id ?? ""),
    enabled: Boolean(id),
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("study_materials")
        .select("id,file_name,title,bullets,detailed,flashcards,path,card_status,step_status")
        .eq("id", id!)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const m = data as unknown as Material;
      return { ...m, card_status: m.card_status ?? {}, step_status: m.step_status ?? {} };
    },
  });
}
