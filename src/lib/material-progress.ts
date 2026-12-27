import { cardState, type CardStatus } from "./flashcards";
import { hasAchievementPath, statusOf, type MaterialProgress } from "./material-path";
import type { PathStep } from "./materials";

/**
 * Quanto de um material o estudante já domina e qual é o próximo passo dele.
 * Puro e browser-safe: a lista de Meus Materiais, o painel e os testes usam a mesma regra.
 */
export const MATERIAL_SECTIONS = ["resumo", "cartoes", "trilha"] as const;
export type MaterialSection = (typeof MATERIAL_SECTIONS)[number];

export type MaterialNext = {
  secao: MaterialSection;
  /** Etapa da trilha a abrir, quando o próximo passo é uma etapa. */
  etapa?: number;
  texto: string;
};
export type MaterialStanding = {
  /** 0 a 100: cartões dominados e etapas conquistadas sobre o total dos dois. */
  dominio: number;
  cartoes: { total: number; dominados: number; hoje: number; novos: number };
  etapas: { total: number; feitas: number };
  concluido: boolean;
  proximo: MaterialNext;
};

export function materialStanding(
  m: {
    cardCount: number;
    path: PathStep[];
    card_status: CardStatus | null;
    step_status: MaterialProgress | null;
  },
  today: string,
): MaterialStanding {
  const estados = Array.from({ length: m.cardCount }, (_, i) =>
    cardState(m.card_status?.[i], today),
  );
  const conta = (s: string) => estados.filter((e) => e === s).length;
  const cartoes = {
    total: m.cardCount,
    dominados: conta("dominada"),
    hoje: conta("hoje"),
    novos: conta("nova"),
  };
  const passos = m.step_status ?? {};
  const trilha = hasAchievementPath(m.path);
  const feito = (_: PathStep, i: number) => statusOf(passos[i]) === "done";
  // Trilhas do formato antigo não têm questões: contam só depois de atualizadas.
  const etapas = {
    total: trilha ? m.path.length : 0,
    feitas: trilha ? m.path.filter(feito).length : 0,
  };
  const total = cartoes.total + etapas.total;
  const pronto = cartoes.dominados + etapas.feitas;
  const concluido = total > 0 && pronto === total;
  const comecou = Object.keys(m.card_status ?? {}).length > 0 || Object.keys(passos).length > 0;
  const atual = trilha ? m.path.findIndex((s, i) => !feito(s, i)) : -1;

  let proximo: MaterialNext;
  if (cartoes.hoje > 0)
    proximo = {
      secao: "cartoes",
      texto: cartoes.hoje === 1 ? "1 cartão volta hoje" : `${cartoes.hoje} cartões voltam hoje`,
    };
  else if (!comecou) proximo = { secao: "resumo", texto: "Comece pelo resumo" };
  else if (atual >= 0)
    proximo = {
      secao: "trilha",
      etapa: atual,
      texto: `${m.path[atual]!.final ? "Falta só o" : "Próxima etapa:"} ${stepName(m.path[atual]!)}`,
    };
  else if (cartoes.novos > 0)
    proximo = {
      secao: "cartoes",
      texto:
        cartoes.novos === 1
          ? "1 cartão que você ainda não viu"
          : `${cartoes.novos} cartões que você ainda não viu`,
    };
  else
    proximo = {
      secao: "resumo",
      texto: concluido ? "Tudo dominado. Releia quando quiser" : "Em dia. Releia o resumo",
    };

  return {
    dominio: total ? Math.round((pronto / total) * 100) : 0,
    cartoes,
    etapas,
    concluido,
    proximo,
  };
}

/** Nome curto da etapa; o simulado final do material aparece sempre com o mesmo nome. */
export function stepName(s: PathStep): string {
  return s.final ? "simulado do material" : s.title.replace(/\bnível (?=[1-3]\b)/gi, "Etapa ");
}

/** Parâmetros de /materiais; valores desconhecidos são ignorados e o endereço antigo continua valendo. */
export type MaterialSearch = {
  material?: string | undefined;
  secao?: MaterialSection | undefined;
  etapa?: number | undefined;
};
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export function parseMaterialSearch(search: Record<string, unknown>): MaterialSearch {
  const id = search["material"];
  // Chaves sempre presentes: o roteador mantém o valor original das que ficarem de fora.
  if (typeof id !== "string" || !UUID.test(id))
    return { material: undefined, secao: undefined, etapa: undefined };
  const secao = MATERIAL_SECTIONS.find((s) => s === search["secao"]);
  const etapa = Number(search["etapa"]);
  const temEtapa =
    secao === "trilha" && search["etapa"] !== undefined && Number.isInteger(etapa) && etapa >= 0;
  return { material: id, secao, etapa: temEtapa ? etapa : undefined };
}
