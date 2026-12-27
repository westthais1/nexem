import { useCallback, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Lock, Upload, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { MATERIALS_KEY } from "@/hooks/use-flashcards";
import { useSubscription } from "@/hooks/use-subscription";
import { processMaterial } from "@/lib/materials.functions";
import { FREE_MATERIAL_LIMIT } from "@/lib/materials";
import { cn } from "@/lib/utils";

type UploadItem = {
  key: string;
  name: string;
  state: "reading" | "processing" | "error" | "limit";
  error?: string;
};
const MAX_BYTES = 10 * 1024 * 1024;

function toBase64(buf: ArrayBuffer) {
  let bin = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000)
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

async function readFile(file: File): Promise<{ kind: "text" | "pdf" | "image"; content: string }> {
  const name = file.name.toLowerCase();
  if (file.type === "application/pdf" || name.endsWith(".pdf"))
    return { kind: "pdf", content: toBase64(await file.arrayBuffer()) };
  if (file.type.startsWith("image/"))
    return { kind: "image", content: toBase64(await file.arrayBuffer()) };
  if (name.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    if (!value.trim()) throw new Error("Documento sem texto.");
    return { kind: "text", content: value };
  }
  if (file.type.startsWith("text/") || name.endsWith(".txt") || name.endsWith(".md")) {
    const text = await file.text();
    if (!text.trim()) throw new Error("Arquivo vazio.");
    return { kind: "text", content: text };
  }
  throw new Error("Formato não suportado. Use PDF, TXT, DOCX ou imagem.");
}

/** Envio de arquivos: grande quando não há materiais, uma linha quando já há. */
export function MaterialUpload({
  count,
  children,
  onReady,
}: {
  count: number;
  children?: ReactNode;
  onReady: (id: string) => void;
}) {
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  const process = useServerFn(processMaterial);
  const { isPremium, isLoading, openUpgrade } = useSubscription();
  const remaining = isPremium ? Infinity : Math.max(0, FREE_MATERIAL_LIMIT - count);
  const locked = !isLoading && remaining <= 0;
  const dismiss = (key: string) => setUploads((l) => l.filter((u) => u.key !== key));

  const send = useCallback(
    (files: File[]) => {
      let slots =
        remaining -
        uploads.filter((u) => u.state === "reading" || u.state === "processing").length;
      const only = files.length === 1;
      for (const file of files) {
        const key = crypto.randomUUID();
        const set = (patch: Partial<UploadItem>) =>
          setUploads((list) => list.map((u) => (u.key === key ? { ...u, ...patch } : u)));
        if (slots <= 0) {
          setUploads((l) => [...l, { key, name: file.name, state: "limit" }]);
          continue;
        }
        slots--;
        setUploads((l) => [...l, { key, name: file.name, state: "reading" }]);
        void (async () => {
          try {
            if (file.size > MAX_BYTES) throw new Error("Arquivo maior que 10 MB.");
            const { kind, content } = await readFile(file);
            set({ state: "processing" });
            const res = await process({
              data: { fileName: file.name, mimeType: file.type, kind, content, size: file.size },
            });
            if (res.limitReached) {
              set({ state: "limit" });
              return;
            }
            setUploads((l) => l.filter((u) => u.key !== key));
            await client.invalidateQueries({ queryKey: MATERIALS_KEY });
            if (only) onReady(res.id);
          } catch (e) {
            set({ state: "error", error: e instanceof Error ? e.message : "Falha ao processar." });
          }
        })();
      }
    },
    [remaining, uploads, process, client, onReady],
  );

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (!locked) send(Array.from(e.dataTransfer.files));
        }}
        className={cn(
          "rounded-2xl border-2 border-dashed p-5 transition-colors",
          drag ? "border-primary bg-primary/5" : "border-primary/30 bg-card",
          children
            ? "flex flex-col items-center text-center sm:p-10"
            : "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between",
        )}
      >
        {children || (
          <div>
            <p className="font-semibold">Enviar outro material</p>
            <Rules isPremium={isPremium} remaining={remaining} />
          </div>
        )}
        {locked ? (
          <Button size="lg" onClick={openUpgrade}>
            <Lock /> Limite grátis atingido · Nexem Pro
          </Button>
        ) : (
          <Button
            size="lg"
            variant={children ? "default" : "outline"}
            onClick={() => input.current?.click()}
          >
            <Upload /> Enviar arquivo
          </Button>
        )}
        {children && <Rules isPremium={isPremium} remaining={remaining} />}
        <input
          ref={input}
          type="file"
          multiple
          hidden
          aria-label="Escolher arquivos"
          accept=".pdf,.txt,.md,.docx,image/*"
          onChange={(e) => {
            send(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
      </div>

      <div aria-live="polite" className="space-y-2">
        {uploads.map((u) => {
          const working = u.state === "reading" || u.state === "processing";
          return (
            <div
              key={u.key}
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-3"
            >
              {working ? (
                <Loader2 className="h-5 w-5 shrink-0 text-primary motion-safe:animate-spin" />
              ) : (
                <X aria-hidden="true" className="h-5 w-5 shrink-0 text-destructive" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{u.name}</p>
                {working && (
                  <p className="text-xs text-muted-foreground">
                    {u.state === "reading"
                      ? "Lendo o arquivo…"
                      : "Montando resumo, cartões e trilha. Pode levar um minuto; deixe esta página aberta."}
                  </p>
                )}
                {u.state === "error" && <p className="text-xs text-foreground">{u.error}</p>}
                {u.state === "limit" && (
                  <p className="text-xs text-foreground">
                    Você usou os {FREE_MATERIAL_LIMIT} arquivos do plano grátis.{" "}
                    <button className="font-semibold text-primary underline" onClick={openUpgrade}>
                      Assinar Nexem Pro
                    </button>
                  </p>
                )}
              </div>
              {!working && (
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Dispensar aviso de ${u.name}`}
                  onClick={() => dismiss(u.key)}
                >
                  <X />
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Rules({ isPremium, remaining }: { isPremium: boolean; remaining: number }) {
  return (
    <p className="mt-1 text-sm text-muted-foreground">
      PDF, foto, DOCX ou TXT, até 10 MB.
      {!isPremium && ` Plano grátis: ${remaining} de ${FREE_MATERIAL_LIMIT} disponíveis.`}
    </p>
  );
}
