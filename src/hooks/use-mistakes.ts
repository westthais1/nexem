import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { getMistakeCounts, getMistakes } from "@/lib/mistakes.functions";

/** Prefixo comum: invalidar MISTAKES_KEY atualiza o caderno e os contadores do menu. */
export const MISTAKES_KEY = ["mistakes"] as const;

export function useMistakes() {
  const fn = useServerFn(getMistakes);
  return useQuery({ queryKey: [...MISTAKES_KEY, "list"], queryFn: () => fn(), staleTime: 60_000 });
}

export function useMistakeCounts() {
  const fn = useServerFn(getMistakeCounts);
  return useQuery({
    queryKey: [...MISTAKES_KEY, "counts"],
    queryFn: () => fn(),
    staleTime: 5 * 60_000,
  });
}
