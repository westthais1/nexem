import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Clock, Lock, Minus } from "lucide-react";

import { NexMascot } from "@/components/NexMascot";
import { ProPlanPicker, formatBRL } from "@/components/ProPlanPicker";
import { PublicPageShell } from "@/components/PublicPageShell";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { FREE_TUTOR_LIMIT, PRO_PLANS } from "@/lib/subscription";

const TITLE = "Nexem Pro — vantagens e comparação com o plano grátis";
const DESC = "O Nexem Pro libera as Etapas de Maestria, a Prova Completa nos dois dias e o Tutor Nex sem limite. Compare com o plano grátis.";

export const Route = createFileRoute("/nexem-pro")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://nexem.com.br/nexem-pro" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://nexem.com.br/nexem-pro" }],
  }),
  component: NexemProPage,
});

const UNLOCKS = [
  {
    figure: "15",
    unit: "trilhas",
    title: "Etapas de Maestria",
    text: "Uma trilha por matéria, com três etapas: Fundações, Aprofundamento e Domínio Avançado. Cada etapa só abre quando você está pronto para ela.",
  },
  {
    figure: "180",
    unit: "questões",
    title: "Prova Completa",
    text: "Os dois dias do ENEM do jeito que vão cair: cronômetro de 5h30, cartão-resposta e nota calculada pela TRI assim que você entrega.",
  },
  {
    figure: "∞",
    unit: "consultas",
    title: "Tutor Nex sem limite",
    text: `A raposa te dá pistas sem entregar a resposta. No plano grátis são ${FREE_TUTOR_LIMIT} consultas a cada 24 horas; no Pro, quantas você precisar.`,
  },
];

type Cell = boolean | string;
const COMPARE: { feature: string; free: Cell; pro: Cell }[] = [
  { feature: "Desafio Diário (10 questões por dia)", free: true, pro: true },
  { feature: "Caderno de Erros com revisão espaçada", free: true, pro: true },
  { feature: "Redação, Raio-X e Estatísticas", free: true, pro: true },
  { feature: "Tutor Nex", free: `${FREE_TUTOR_LIMIT} a cada 24h`, pro: "Sem limite" },
  { feature: "Etapas de Maestria", free: false, pro: true },
  { feature: "Prova Completa (2 dias, 180 questões)", free: false, pro: true },
];

const FAQ = [
  { q: "Posso cancelar quando quiser?", a: "Sim. No plano mensal você cancela quando quiser, sem multa." },
  { q: "O que continua grátis?", a: `O Desafio Diário, a Redação, o Raio-X do ENEM, as Estatísticas e ${FREE_TUTOR_LIMIT} consultas ao Tutor Nex a cada 24 horas.` },
  { q: "Perco meu progresso se assinar depois?", a: "Não. Sequência, XP e histórico do plano grátis continuam na sua conta." },
];

function CellView({ value }: { value: Cell }) {
  if (value === true) return <Check className="mx-auto h-5 w-5 text-primary" aria-label="Incluído" />;
  if (value === false) return <Minus className="mx-auto h-5 w-5 text-muted-foreground/60" aria-label="Não incluído" />;
  return <span className="text-sm font-medium">{value}</span>;
}

/** Recorte da tela da Prova Completa e da trilha de Maestria, montado em HTML. */
function ProductPreview() {
  const marcadas = new Set([0, 1, 2, 4, 5, 7, 8, 9, 11, 12, 13, 16]);
  return (
    <div className="relative mx-auto w-full max-w-md lg:mx-0">
      <div className="rounded-2xl border border-border bg-card p-5 shadow-[0_24px_60px_-30px_color-mix(in_oklab,var(--primary)_45%,transparent)]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-primary uppercase">Prova Completa · Dia 1</p>
            <p className="mt-0.5 text-sm text-muted-foreground">Linguagens e Humanas</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-muted px-2.5 py-1 font-mono text-sm font-semibold tabular-nums">
            <Clock className="h-3.5 w-3.5 text-primary" /> 4:12:37
          </span>
        </div>
        <div className="mt-4 grid grid-cols-10 gap-1.5" aria-hidden="true">
          {Array.from({ length: 20 }, (_, i) => (
            <span
              key={i}
              className={`flex aspect-square items-center justify-center rounded-md text-[10px] font-semibold ${
                i === 14 ? "border-2 border-accent text-accent" : marcadas.has(i) ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              {i + 1}
            </span>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">12 de 90 marcadas · questão 15 aberta</p>
      </div>

      <div className="relative z-10 -mt-4 ml-6 rounded-2xl border border-border bg-card p-4 shadow-lg sm:ml-12">
        <p className="text-sm font-semibold">Matemática · Funções</p>
        <ol className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <li className="flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 font-medium text-primary">
            <Check className="h-3.5 w-3.5" /> Fundações
          </li>
          <li className="rounded-full bg-highlight px-2.5 py-1 font-semibold text-highlight-foreground">Aprofundamento</li>
          <li className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-muted-foreground">
            <Lock className="h-3 w-3" /> Domínio
          </li>
        </ol>
      </div>
      <NexMascot mood="thinking" size={88} className="absolute -top-20 right-2 sm:-top-12 sm:-right-6" />
    </div>
  );
}

function NexemProPage() {
  return (
    <PublicPageShell>
      <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-14 px-5 py-14 md:px-8 md:py-20 lg:grid-cols-[1.05fr_1fr]">
        <div className="min-w-0">
          <p className="text-sm font-bold tracking-[0.14em] text-accent uppercase">Nexem Pro</p>
          <h1 className="mt-4 max-w-[15ch] font-display text-4xl leading-[1.05] font-bold md:text-6xl">
            A preparação completa para o ENEM
          </h1>
          <p className="mt-5 max-w-[46ch] text-lg text-muted-foreground">
            O Desafio Diário cria o hábito. O Pro te leva além: trilhas por matéria, a prova inteira cronometrada e o
            Tutor Nex sempre que travar.
          </p>
          <p className="mt-6 font-semibold">
            {formatBRL(PRO_PLANS.annual.monthlyCents)} por mês no plano anual
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-12 px-6 transition-transform hover:-translate-y-0.5 active:translate-y-0">
              <Link to="/landing" search={{ preview: true }}>
                Criar conta grátis <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 px-6 transition-transform hover:-translate-y-0.5 active:translate-y-0">
              <a href="#planos">Ver os planos</a>
            </Button>
          </div>
        </div>
        <ProductPreview />
      </section>

      <section className="border-y border-border bg-card/60">
        <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-20">
          <h2 className="max-w-[22ch] font-display text-3xl font-bold md:text-4xl">O que o Pro libera</h2>
          <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
            {UNLOCKS.map((u) => (
              <article key={u.title} className="border-t-2 border-primary pt-5">
                <p className="font-display text-5xl font-bold text-primary tabular-nums">
                  {u.figure}
                  <span className="ml-2 font-sans text-base font-semibold text-accent">{u.unit}</span>
                </p>
                <h3 className="mt-4 text-lg font-semibold">{u.title}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{u.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-20">
        <h2 className="font-display text-3xl font-bold md:text-4xl">Grátis e Pro, lado a lado</h2>
        <div className="mt-8 hidden max-w-4xl overflow-hidden rounded-2xl border border-border md:block">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-muted/60">
                <th className="p-4 font-semibold">Recurso</th>
                <th className="w-40 p-4 text-center font-semibold">Grátis</th>
                <th className="w-40 bg-primary p-4 text-center font-semibold text-primary-foreground">Pro</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map((row) => (
                <tr key={row.feature} className="border-t border-border">
                  <td className="p-4">{row.feature}</td>
                  <td className="p-4 text-center"><CellView value={row.free} /></td>
                  <td className="bg-primary/[0.06] p-4 text-center"><CellView value={row.pro} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-8 space-y-3 md:hidden">
          {COMPARE.map((row) => (
            <div key={row.feature} className="rounded-xl border border-border bg-card p-4">
              <p className="font-semibold">{row.feature}</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                <div className="rounded-lg bg-muted p-2"><p className="mb-1 text-xs text-muted-foreground">Grátis</p><CellView value={row.free} /></div>
                <div className="rounded-lg bg-primary/10 p-2"><p className="mb-1 text-xs font-semibold text-primary">Pro</p><CellView value={row.pro} /></div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="planos" className="scroll-mt-20 bg-muted/40">
        <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-20">
          <h2 className="font-display text-3xl font-bold md:text-4xl">Planos do Nexem Pro</h2>
          <p className="mt-3 text-muted-foreground">Você escolhe o plano depois de criar a conta, dentro do app.</p>
          <div className="mt-8 max-w-4xl">
            <ProPlanPicker />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-20">
        <h2 className="font-display text-3xl font-bold md:text-4xl">Perguntas sobre o Pro</h2>
        <Accordion type="single" collapsible className="mt-6 max-w-3xl rounded-2xl border border-border bg-card px-5">
          {FAQ.map((f, i) => (
            <AccordionItem key={f.q} value={`q${i}`}>
              <AccordionTrigger className="text-left text-base">{f.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <section className="px-5 pb-20 md:px-8">
        <div className="relative mx-auto flex max-w-6xl flex-col items-start gap-6 overflow-hidden rounded-3xl bg-primary px-8 py-10 text-primary-foreground md:flex-row md:items-center md:justify-between md:px-12">
          <div className="max-w-[40ch]">
            <h2 className="font-display text-3xl font-bold">Comece pelo Desafio de hoje</h2>
            <p className="mt-3 text-primary-foreground/80">
              10 questões, uns 15 minutos e você já sai com sua proficiência estimada. Grátis.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Button asChild size="lg" className="h-12 bg-highlight px-6 font-semibold text-highlight-foreground transition-transform hover:-translate-y-0.5 hover:bg-highlight/90 active:translate-y-0">
              <Link to="/landing" search={{ preview: true }}>
                Fazer o desafio <ArrowRight />
              </Link>
            </Button>
            <NexMascot mood="encouraging" size={88} className="hidden sm:block" />
          </div>
        </div>
      </section>
    </PublicPageShell>
  );
}
