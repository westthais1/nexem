import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Loader2, RotateCcw, TrendingUp } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getTriEstimate, type TriBucket } from "@/lib/tri.functions";

const pct = (b: TriBucket) => (b.total === 0 ? "—" : `${Math.round(b.taxa * 100)}%`);
const ICONS = { chute: AlertTriangle, consistente: CheckCircle2, neutro: TrendingUp } as const;

/** Estimativa TRI: nota, distância da meta, acerto por dificuldade e os últimos 7 dias. */
export function TriSimulator({ notaAlvo }: { notaAlvo: number | null }) {
  const triFn = useServerFn(getTriEstimate);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["tri-estimate"],
    queryFn: () => triFn(),
    retry: false,
  });
  const fmt = (n: number) => n.toLocaleString("pt-BR");

  return (
    <section
      aria-labelledby="tri-titulo"
      className="rounded-2xl border border-border bg-card p-5 sm:p-7"
    >
      <h2 id="tri-titulo" className="text-xl font-semibold">
        Sua nota estimada
      </h2>
      {isPending ? (
        <p role="status" className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> Calculando…
        </p>
      ) : isError ? (
        <div role="alert" className="mt-4 text-sm">
          <p>Não conseguimos calcular sua nota agora.</p>
          <Button variant="outline" className="mt-3" onClick={() => void refetch()}>
            <RotateCcw /> Tentar de novo
          </Button>
        </div>
      ) : data.status === "sem_dados" ? (
        <p className="mt-3 text-muted-foreground">
          Ela aparece aqui depois do seu primeiro Desafio Diário.
        </p>
      ) : (
        <>
          <div className="mt-4 grid gap-8 md:grid-cols-2">
            <div>
              <p className="font-display text-6xl font-bold tabular-nums text-primary">
                {fmt(data.nota)}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {notaAlvo === null ? (
                  <Link
                    to="/perfil"
                    className="font-semibold text-primary underline underline-offset-4"
                  >
                    Definir minha meta
                  </Link>
                ) : notaAlvo > data.nota ? (
                  <>
                    Meta: {fmt(notaAlvo)}. Faltam{" "}
                    <strong className="text-foreground">{fmt(notaAlvo - data.nota)} pontos</strong>.
                  </>
                ) : (
                  <>Você chegou à sua meta de {fmt(notaAlvo)}.</>
                )}
              </p>
              <ul className="mt-5 space-y-3">
                {(
                  [
                    ["Fáceis", data.faceis],
                    ["Médias", data.medias],
                    ["Difíceis", data.dificeis],
                  ] as const
                ).map(([label, b]) => (
                  <li
                    key={label}
                    className="grid grid-cols-[4.5rem_1fr_6rem] items-center gap-3 text-sm"
                  >
                    <span>{label}</span>
                    <span
                      aria-hidden="true"
                      className="h-2.5 overflow-hidden rounded-full bg-secondary"
                    >
                      <span
                        className="block h-full rounded-full bg-primary"
                        style={{ width: `${Math.round(b.taxa * 100)}%` }}
                      />
                    </span>
                    <span className="text-right tabular-nums text-muted-foreground">
                      {pct(b)} ({b.acertos}/{b.total})
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Últimos 7 dias</h3>
              <ol className="mt-3 flex h-44 items-end gap-2">
                {data.serieSemanal.map((p) => (
                  <li
                    key={p.dia}
                    className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1 text-xs"
                  >
                    <span className="font-semibold tabular-nums">{p.nota ?? "—"}</span>
                    <span
                      aria-hidden="true"
                      className={`w-full max-w-10 rounded-t-md ${p.tentativas ? "bg-highlight" : "bg-secondary"}`}
                      style={{ height: `${Math.max(3, ((p.nota ?? 0) / 1000) * 100)}%` }}
                    />
                    <span className="text-muted-foreground">
                      {new Date(`${p.dia}T12:00:00Z`)
                        .toLocaleDateString("pt-BR", { weekday: "short" })
                        .replace(".", "")}
                      <span className="sr-only">
                        : {p.tentativas ? `${p.tentativas} respostas` : "sem respostas"}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-2 text-xs text-muted-foreground">
                Barras claras são dias sem respostas: a nota só repete a anterior.
              </p>
            </div>
          </div>
          <Diagnosis status={data.status} title={data.rotuloStatus} text={data.diagnostico} />
          <p className="mt-4 text-xs text-muted-foreground">
            Estimativa do Nexem a partir de {data.totalTentativas}{" "}
            {data.totalTentativas === 1 ? "resposta sua" : "respostas suas"}. Não é a nota oficial
            do ENEM.{" "}
            <Link
              to="/entenda-tri"
              className="font-semibold text-primary underline underline-offset-4"
            >
              Entenda a TRI
            </Link>
          </p>
        </>
      )}
    </section>
  );
}

function Diagnosis({
  status,
  title,
  text,
}: {
  status: keyof typeof ICONS;
  title: string;
  text: string;
}) {
  const Icon = ICONS[status];
  return (
    <div
      className={`mt-6 flex gap-3 rounded-xl p-4 ${status === "chute" ? "bg-fox/10" : "bg-secondary"}`}
    >
      <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
      <div>
        <h3 className="font-semibold">{title}</h3>
        <p className="mt-1 text-sm leading-relaxed">{text}</p>
      </div>
    </div>
  );
}
