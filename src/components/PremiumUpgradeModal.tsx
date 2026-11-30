import { useState } from "react";
import { ArrowRight, FileText, Layers, MessageCircle } from "lucide-react";

import { NexMascot } from "@/components/NexMascot";
import { ProPlanPicker, type ProPlanKey } from "@/components/ProPlanPicker";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FREE_TUTOR_LIMIT } from "@/lib/subscription";

const UNLOCKS = [
  { icon: Layers, title: "Etapas de Maestria", text: "15 trilhas por matéria, 3 etapas cada, do básico ao nível de chefe." },
  { icon: FileText, title: "Prova Completa", text: "Os dois dias do ENEM: 180 questões com cronômetro e nota pela TRI." },
  { icon: MessageCircle, title: "Tutor Nex sem limite", text: `No grátis são ${FREE_TUTOR_LIMIT} consultas a cada 24 horas.` },
];

export function PremiumUpgradeModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [plan, setPlan] = useState<ProPlanKey>("annual");
  const [notice, setNotice] = useState(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] w-[calc(100%-2rem)] max-w-2xl gap-0 overflow-y-auto rounded-2xl border-border p-0 [&>button]:!bg-transparent [&>button]:!text-primary-foreground data-[state=open]:slide-in-from-bottom-4">
        <DialogHeader className="relative overflow-hidden rounded-t-2xl bg-primary px-6 pt-6 pb-5 text-left text-primary-foreground sm:px-8 sm:text-left">
          <p className="text-xs font-bold tracking-[0.14em] text-highlight uppercase">Nexem Pro</p>
          <DialogTitle className="max-w-[22ch] pr-24 font-display text-2xl leading-tight font-bold text-primary-foreground sm:text-3xl">
            Treine o ENEM inteiro, não só o desafio do dia.
          </DialogTitle>
          <DialogDescription className="max-w-[40ch] pr-24 text-primary-foreground/80">
            Seu progresso do plano grátis continua com você.
          </DialogDescription>
          <NexMascot mood="celebrating" size={96} className="absolute right-4 bottom-0 sm:right-6" />
        </DialogHeader>

        <div className="space-y-5 px-6 py-6 sm:px-8">
          <ul className="space-y-3">
            {UNLOCKS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-fox/15 text-accent">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="text-sm leading-snug">
                  <span className="block font-semibold text-foreground">{title}</span>
                  <span className="text-muted-foreground">{text}</span>
                </span>
              </li>
            ))}
          </ul>

          <ProPlanPicker value={plan} onChange={(next) => { setPlan(next); setNotice(false); }} />

          <Button
            size="lg"
            className="h-12 w-full text-base font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] motion-reduce:transition-none"
            onClick={() => setNotice(true)}
          >
            Assinar o {plan === "annual" ? "plano anual" : "plano mensal"} <ArrowRight />
          </Button>
          {notice && (
            <p role="status" className="rounded-lg border border-border bg-muted p-3 text-center text-sm text-muted-foreground">
              O pagamento ainda não está disponível. Nenhuma cobrança foi feita.
            </p>
          )}
          <p className="text-center text-xs text-muted-foreground">
            Continua grátis: Desafio Diário, Redação, Raio-X e Estatísticas.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
