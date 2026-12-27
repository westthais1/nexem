import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Loader2, Trash2, Trophy } from "lucide-react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { MATERIALS_KEY } from "@/hooks/use-flashcards";
import { MISTAKES_KEY } from "@/hooks/use-mistakes";
import { supabase } from "@/integrations/supabase/client";
import type { MaterialSummary } from "@/lib/material-index.functions";

/** Barra de domínio com o valor escrito ao lado. */
export function MasteryBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className ?? ""}`}>
      <div
        role="progressbar"
        aria-label="Quanto do material você domina"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-3 flex-1 overflow-hidden rounded-full bg-secondary"
      >
        <div
          className="h-full rounded-full bg-highlight transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="shrink-0 text-sm font-semibold tabular-nums">{value}% dominado</span>
    </div>
  );
}

/** Um material: matéria, quanto já domina e um botão que abre o próximo passo certo. */
export function MaterialCard({ material: m }: { material: MaterialSummary }) {
  const due = m.cartoes.hoje > 0;
  return (
    <li className="flex flex-col rounded-2xl border border-border bg-card p-5">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-accent">
            {m.materias.length ? m.materias.join(" e ") : "Seu material"}
          </p>
          <h2 className="mt-0.5 break-words text-xl font-semibold leading-snug">
            <Link
              to="/materiais"
              search={{ material: m.id, secao: "resumo" }}
              className="rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {m.title}
            </Link>
          </h2>
        </div>
        <DeleteMaterial id={m.id} title={m.title} />
      </div>
      <MasteryBar value={m.dominio} className="mt-4" />
      <p className="mt-2 text-sm text-muted-foreground">
        {[
          m.cartoes.total && `${m.cartoes.dominados} de ${m.cartoes.total} cartões`,
          m.etapas.total && `${m.etapas.feitas} de ${m.etapas.total} etapas`,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <div className="mt-auto pt-5">
        <p className="mb-2 flex items-center gap-2 text-sm font-medium">
          {due && <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-highlight" />}
          {m.concluido && <Trophy aria-hidden="true" className="h-4 w-4 text-accent" />}
          {m.proximo.texto}
        </p>
        <Button asChild size="lg" className="h-12 w-full rounded-xl text-base">
          <Link
            to="/materiais"
            search={{ material: m.id, secao: m.proximo.secao, etapa: m.proximo.etapa }}
            aria-label={`${m.concluido ? "Abrir" : "Continuar"}: ${m.title}`}
          >
            {m.concluido ? "Abrir" : "Continuar"} <ArrowRight />
          </Link>
        </Button>
      </div>
    </li>
  );
}

function DeleteMaterial({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const client = useQueryClient();

  async function remove() {
    setBusy(true);
    setError(false);
    const { error: failed } = await supabase.from("study_materials").delete().eq("id", id);
    if (failed) {
      setError(true);
      setBusy(false);
      return;
    }
    void client.invalidateQueries({ queryKey: MISTAKES_KEY });
    await client.invalidateQueries({ queryKey: MATERIALS_KEY });
    setBusy(false);
    setOpen(false);
  }

  return (
    <>
      <Button
        size="icon"
        variant="ghost"
        aria-label={`Excluir ${title}`}
        className="-mr-2 -mt-2 h-11 w-11 shrink-0 text-muted-foreground hover:text-foreground"
        onClick={() => {
          setError(false);
          setOpen(true);
        }}
      >
        <Trash2 />
      </Button>
      <AlertDialog open={open} onOpenChange={(v) => !busy && setOpen(v)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir este material?</AlertDialogTitle>
            <AlertDialogDescription className="break-words">
              O resumo, os cartões e a trilha de “{title}” serão apagados, e as questões dele saem do
              Caderno de Erros. Seu XP continua. Não dá para desfazer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {error && (
            <p role="alert" className="text-sm font-medium">
              Não conseguimos excluir. Seu material continua aqui; tente de novo.
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Manter material</AlertDialogCancel>
            <Button variant="destructive" disabled={busy} onClick={() => void remove()}>
              {busy && <Loader2 className="motion-safe:animate-spin" />} Excluir
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
