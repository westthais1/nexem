import { Check } from "lucide-react";

import { PRO_PLANS } from "@/lib/subscription";

export type ProPlanKey = keyof typeof PRO_PLANS;

export const formatBRL = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const PLAN_NOTES: Record<ProPlanKey, string> = {
  monthly: "Cobrado todo mês. Cancele quando quiser.",
  annual: `Um pagamento de ${formatBRL(PRO_PLANS.annual.billedCents)} cobre o ano até o ENEM.`,
};

const savingPct = Math.round((1 - PRO_PLANS.annual.monthlyCents / PRO_PLANS.monthly.monthlyCents) * 100);

/**
 * Seletor de plano do Nexem Pro, compartilhado pela janela de upgrade e pela
 * página pública. Sem `onChange` vira só uma vitrine (sem radios).
 */
export function ProPlanPicker({
  value,
  onChange,
}: {
  value?: ProPlanKey;
  onChange?: (plan: ProPlanKey) => void;
}) {
  const selectable = Boolean(onChange);
  return (
    <div
      role={selectable ? "radiogroup" : undefined}
      aria-label={selectable ? "Plano de assinatura" : undefined}
      className="grid gap-3 sm:grid-cols-2"
    >
      {(["annual", "monthly"] as const).map((key) => {
        const plan = PRO_PLANS[key];
        const active = selectable ? value === key : key === "annual";
        const body = (
          <>
            <span className="flex w-full items-center justify-between gap-3">
              <span className="text-sm font-semibold text-foreground">{plan.label}</span>
              {key === "annual" ? (
                <span className="shrink-0 whitespace-nowrap rounded-full bg-highlight px-2.5 py-0.5 text-xs font-bold text-highlight-foreground">
                  {savingPct}% mais barato
                </span>
              ) : null}
            </span>
            <span className="whitespace-nowrap font-display text-3xl font-bold tabular-nums text-foreground">
              {formatBRL(plan.monthlyCents)}
              <span className="ml-1 font-sans text-sm font-normal text-muted-foreground">por mês</span>
            </span>
            <span className="text-sm leading-snug text-muted-foreground">{PLAN_NOTES[key]}</span>
            {selectable ? (
              <span
                aria-hidden="true"
                className={`absolute right-4 bottom-4 flex h-5 w-5 items-center justify-center rounded-full border transition-colors ${
                  active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"
                }`}
              >
                {active ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
              </span>
            ) : null}
          </>
        );
        const cls = `pro-plan relative flex flex-col items-start gap-2 rounded-xl border p-5 pr-12 text-left transition-[border-color,background-color,transform] duration-200 ${
          active ? "border-primary bg-primary/[0.06]" : "border-border bg-card"
        }`;
        return selectable ? (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange?.(key)}
            className={`${cls} hover:-translate-y-0.5 hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:translate-y-0`}
          >
            {body}
          </button>
        ) : (
          <div key={key} className={cls}>
            {body}
          </div>
        );
      })}
    </div>
  );
}
