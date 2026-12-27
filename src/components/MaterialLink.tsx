import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen } from "lucide-react";

import { useMaterialIndex } from "@/hooks/use-materials";
import { findMaterialFor, type MatchQuestion } from "@/lib/material-match";

type Question = MatchQuestion & { material?: { id: string; title: string } | undefined };

/** Depois de um erro: atalho para o resumo do próprio estudante sobre a matéria. Sem certeza, nada aparece. */
export function MaterialLink({ question, className }: { question: Question; className?: string }) {
  const { data } = useMaterialIndex();
  // Questão que nasceu de um material aponta para ele mesmo.
  const own = question.material;
  const found = own
    ? { id: own.id, title: own.title, materia: null }
    : data && findMaterialFor(question, data);
  if (!found) return null;
  return (
    <Link
      to="/materiais"
      search={{ material: found.id, secao: "resumo" }}
      className={`flex min-h-12 items-center gap-3 rounded-xl border-2 border-primary/25 bg-card px-3 py-2 text-sm text-foreground transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${className ?? ""}`}
    >
      <BookOpen aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-primary">
          {found.materia ? `Seu resumo de ${found.materia}` : "Veja no seu resumo"}
        </span>
        <span className="block truncate text-xs text-muted-foreground">{found.title}</span>
      </span>
      <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />
    </Link>
  );
}
