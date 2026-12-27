import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { BookOpen, Send, X, Loader2 } from "lucide-react";

import { askTutor } from "@/lib/tutor.functions";
import { Button } from '@/components/ui/button';
import { NexMascot } from '@/components/NexMascot';
import { useSubscription } from '@/hooks/use-subscription';

type Msg = { role: "user" | "assistant"; content: string };
type Source = { id: string; title: string };

export function TutorChat({
  open,
  onOpenChange,
  question,
  options,
  area,
  explicacao,
  hintToken,
  review,
  materia,
  materialId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  question: string;
  options: string[];
  area: string;
  explicacao?: string | null;
  /** Incrementa a cada clique no botão de ajuda: dispara a primeira pista proativa. */
  hintToken: number;
  review?: { day:string; questionId:string };
  /** Com a matéria, o Nex pode lembrar algo do resumo que o próprio estudante enviou. */
  materia?: string | null;
  materialId?: string | undefined;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const { openUpgrade, isPremium } = useSubscription();
  const ask = useServerFn(askTutor);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastToken = useRef(0);

  async function request(next: Msg[]) {
    if (loading || (limitReached && !isPremium)) return;
    setError(null);
    setLoading(true);
    try {
      const res = await ask({
        data: { question, options, area, explicacao: explicacao ?? null, messages: next, review, materia: materia ?? null, materialId },
      });
      if (res.limitReached) { setLimitReached(true); return; }
      setLimitReached(false);
      if (review) window.dispatchEvent(new Event('nexem-game-change'));
      if (res.material) setSource(res.material);
      setMessages([...next, { role: "assistant", content: res.content }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "O Nex não respondeu agora. Tenta de novo?");
    } finally {
      setLoading(false);
    }
  }

  // Pista proativa: ao clicar no botão, se ainda não houver conversa, o Nex começa sozinho.
  useEffect(() => {
    if (!open || hintToken === 0 || hintToken === lastToken.current) return;
    lastToken.current = hintToken;
    if (messages.length === 0 && !loading) void request([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hintToken, open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onOpenChange(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    const next = [...messages, { role: "user" as const, content: trimmed }];
    setMessages(next);
    setInput("");
    void request(next);
  }

  return (
    <>
      {/* fundo escuro enquanto o painel cobre a questão; em telas largas ele fica ao lado */}
      <div
        onClick={() => onOpenChange(false)}
        className={`fixed inset-0 z-40 bg-foreground/40 transition-opacity duration-300 xl:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        aria-label="Tutor Nex"
        aria-hidden={!open}
        inert={!open}
        data-tutor={open ? "open" : "closed"}
        className={`fixed inset-x-0 bottom-0 z-50 flex h-[78dvh] flex-col overflow-hidden rounded-t-3xl border border-border bg-card shadow-2xl transition-[transform,opacity,visibility] duration-300 ease-out motion-reduce:transition-none xl:inset-x-auto xl:bottom-4 xl:right-4 xl:h-[calc(100dvh-6rem)] xl:w-96 xl:rounded-2xl xl:shadow-xl ${
          open
            ? "visible translate-y-0 xl:opacity-100"
            : "invisible pointer-events-none translate-y-full xl:translate-x-8 xl:translate-y-0 xl:opacity-0"
        }`}
      >
        <div className="mx-auto mt-2 h-1.5 w-12 rounded-full bg-border xl:hidden" />
        <header className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <NexMascot mood={loading ? "thinking" : "neutral"} size={40} />
            <div>
              <p className="text-base font-semibold text-foreground">Tutor Nex</p>
              <p className="text-xs text-muted-foreground">Dá pistas, nunca a resposta</p>
            </div>
          </div>
          <Button variant="ghost" size="icon"
            onClick={() => onOpenChange(false)}
            aria-label="Fechar chat do tutor"
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <X size={16} />
          </Button>
        </header>

        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {messages.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="flex justify-end">
                <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3.5 py-2 text-sm text-primary-foreground">
                  {m.content}
                </p>
              </div>
            ) : (
              <p
                key={i}
                className="animate-fade-in-up max-w-full whitespace-pre-wrap text-sm leading-relaxed text-foreground"
              >
                {m.content}
              </p>
            ),
          )}

          {source && !loading && (
            <Link
              to="/materiais"
              search={{ material: source.id, secao: "resumo" }}
              className="flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3 text-xs font-medium text-foreground hover:border-primary"
            >
              <BookOpen aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span className="min-w-0 break-words">O Nex consultou o seu resumo: {source.title}</span>
            </Link>
          )}

          {loading && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 size={14} className="animate-spin" />
              Nex está preparando uma pista...
            </p>
          )}
          {error && (
            <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-foreground">
              {error}
            </p>
          )}
          {limitReached && !isPremium && <div role="alert" className="animate-fade-in-up rounded-lg border border-primary/40 bg-primary/10 p-4 text-sm text-foreground">
            <p>Você atingiu o limite gratuito de 3 consultas diárias. Faça o upgrade para o Nexem Pro para ter ajuda socrática ilimitada!</p>
            <Button variant="link" className="mt-2 block px-0" onClick={openUpgrade}>Assinar Agora</Button>
          </div>}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="flex items-end gap-2 border-t border-border p-3"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            rows={2}
            aria-label="Mensagem para o Nex"
            placeholder="Responda ao Nex ou peça outra pista..."
            className="max-h-32 flex-1 resize-none rounded-xl border border-border bg-background/50 px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary/50"
          />
          <Button
            type="submit"
            disabled={loading || !input.trim() || (limitReached && !isPremium)}
            aria-label="Enviar pergunta"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-opacity disabled:opacity-40"
          >
            <Send size={15} />
          </Button>
        </form>
      </aside>
    </>
  );
}
