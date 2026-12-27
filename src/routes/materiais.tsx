import { useCallback } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2, RotateCcw } from "lucide-react";

import { MaterialCard } from "@/components/MaterialCard";
import { MaterialUpload } from "@/components/MaterialUpload";
import { MaterialView } from "@/components/MaterialView";
import { NexMascot } from "@/components/NexMascot";
import { Button } from "@/components/ui/button";
import { useMaterialIndex } from "@/hooks/use-materials";
import { parseMaterialSearch } from "@/lib/material-progress";

const DESC =
  "Envie a matéria da escola e receba resumo, cartões e uma trilha de questões. O que você errar volta para revisar.";

export const Route = createFileRoute("/materiais")({
  validateSearch: parseMaterialSearch,
  head: () => ({
    meta: [
      { title: "Meus Materiais — Nexem" },
      { name: "description", content: DESC },
      { property: "og:title", content: "Meus Materiais — Nexem" },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MateriaisPage,
});

function MateriaisPage() {
  const { material, secao, etapa } = Route.useSearch();
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 md:py-10">
      {material ? (
        <MaterialView
          key={material}
          id={material}
          secao={secao ?? "resumo"}
          etapa={etapa ?? null}
        />
      ) : (
        <MaterialList />
      )}
    </main>
  );
}

function MaterialList() {
  const query = useMaterialIndex();
  const navigate = useNavigate();
  const materials = query.data ?? [];
  const open = useCallback(
    (id: string) => void navigate({ to: "/materiais", search: { material: id, secao: "resumo" } }),
    [navigate],
  );

  return (
    <>
      <h1 className="text-3xl font-semibold">Meus Materiais</h1>
      {materials.length > 0 && (
        <p className="mt-2 max-w-2xl text-pretty text-muted-foreground">
          O que você errar aqui volta no Caderno de Erros, e os cartões aparecem depois do Desafio
          Diário.
        </p>
      )}

      {query.isPending && (
        <p role="status" className="mt-8 flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> Abrindo seus materiais…
        </p>
      )}
      {query.isError && (
        <div role="alert" className="mt-8 rounded-2xl border border-border bg-card p-6">
          <p>Não conseguimos abrir seus materiais agora.</p>
          <Button className="mt-4" onClick={() => void query.refetch()}>
            <RotateCcw /> Tentar de novo
          </Button>
        </div>
      )}

      {query.data && (
        <div className="mt-6 space-y-6">
          {materials.length > 0 && (
            <ul className="grid gap-4 md:grid-cols-2">
              {materials.map((m) => (
                <MaterialCard key={m.id} material={m} />
              ))}
            </ul>
          )}
          <MaterialUpload count={materials.length} onReady={open}>
            {materials.length === 0 && (
              <>
                <NexMascot mood="neutral" size={112} />
                <h2 className="mt-4 text-balance text-2xl font-semibold">
                  Me manda a matéria da sua próxima prova
                </h2>
                <p className="mb-6 mt-2 max-w-md text-pretty text-muted-foreground">
                  Eu devolvo um resumo, cartões para lembrar e uma trilha de questões. O que você
                  errar volta para revisar até fixar.
                </p>
              </>
            )}
          </MaterialUpload>
        </div>
      )}
    </>
  );
}
