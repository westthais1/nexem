import { SUBJECTS, SUBJECT_BY_SLUG, type Subject } from "./mastery";
import type { DetailedSection, PathStep } from "./materials";
import { areaOfMateria } from "./stats-areas";

/**
 * Liga uma questão ao material que o próprio estudante enviou sobre a mesma matéria.
 * Puro e browser-safe. Conservador de propósito: na dúvida, não há ligação.
 */
export type MaterialRef = {
  id: string;
  title: string;
  /** Matérias cobertas (slugs de SUBJECTS ou de AMPLAS), da mais presente para a menos. */
  subjects: string[];
  /** Palavras do material, usadas só para desempatar entre materiais da mesma matéria. */
  termos: string[];
};
export type MatchQuestion = {
  enunciado: string;
  materia: string | null;
  area_conhecimento: string | null;
};
export type MaterialLink = { id: string; title: string; materia: string };

const clean = (v: string | null | undefined) =>
  (v ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Expressões que parecem de outra matéria quando lidas palavra por palavra. */
const FRASES: [RegExp, string][] = [
  [/\bgeografia fisica\b/, "geografia"],
  [/\bfuncoes (in)?organicas?\b|\bfuncao (in)?organica\b|\bgeometria molecular\b/, "quimica"],
  [
    /\bfuncoes da linguagem\b|\bgeneros? textua(l|is)\b|\binterpretacao de textos?\b/,
    "portugues",
  ],
  [
    /\bfunc(ao|oes) (afim|afins|linear(es)?|quadraticas?|exponencia(l|is)|logaritmicas?|trigonometricas?)\b|^func(ao|oes)$/,
    "mat-algebrica",
  ],
  [/\beducacao fisica\b|\bhistoria da (arte|matematica|ciencia)\b/, ""],
];
const NOMES: Record<string, string> = {
  biologia: "biologia",
  fisica: "fisica",
  quimica: "quimica",
  historia: "historia",
  geografia: "geografia",
  sociologia: "sociologia",
  filosofia: "filosofia",
  portugues: "portugues",
  portuguesa: "portugues",
};
/** Palavras de SUBJECTS que aparecem em qualquer matéria: sozinhas não provam nada. */
const GENERICAS = new Set(
  "calor conjuntos dinamic escala etica funcao funcoes genero interpretac leitura linguagem populacao razao soluc sociedade texto unidade variacao".split(
    " ",
  ),
);
const CHAVES = SUBJECTS.flatMap((s) =>
  [...new Set(s.match.map(clean))]
    .filter((k) => !GENERICAS.has(k))
    .map((k) => ({ slug: s.slug, regra: new RegExp(`\\b${k}`) })),
);

/** Matéria única de um nome livre, ou null quando há dúvida (nenhuma pista ou mais de uma). */
export function sureSubject(raw: string | null | undefined): Subject | null {
  const direct = raw ? SUBJECT_BY_SLUG.get(raw) : undefined;
  if (direct) return direct;
  const text = clean(raw);
  if (!text) return null;
  const frase = FRASES.find(([r]) => r.test(text));
  if (frase) return SUBJECT_BY_SLUG.get(frase[1]) ?? null;
  const nomes = new Set(text.split(" ").flatMap((w) => NOMES[w] ?? []));
  const achadas = nomes.size
    ? nomes
    : new Set(CHAVES.filter((k) => k.regra.test(text)).map((k) => k.slug));
  if (achadas.size !== 1) return null;
  return SUBJECT_BY_SLUG.get([...achadas][0]!) ?? null;
}

const COMUNS = new Set(
  "sobre entre como para pela pelo mais menos qual quais quando onde esse essa este esta isso aquele texto questao alternativa correta resposta seguinte partir segundo pode foram sido seus suas muito cada tambem porque material resumo conteudo fundamentos aplicacao dominio".split(
    " ",
  ),
);
/** Palavras com peso: minúsculas, sem acento, com 4 letras ou mais e fora das comuns. */
export function keywords(text: string): string[] {
  return [
    ...new Set(
      clean(text)
        .split(" ")
        .filter((w) => w.length >= 4 && !COMUNS.has(w)),
    ),
  ];
}

/**
 * Matérias amplas demais para ligar a uma questão, mas que contam no Raio-X:
 * "Matemática" sem dizer qual trilha e língua estrangeira, que não tem trilha própria.
 */
const AMPLAS: [RegExp, string][] = [
  [/\bmatematica\b/, "matematica"],
  [/\b(ingles|espanhol|lingua estrangeira)\b/, "lingua-estrangeira"],
];
const subjectSlug = (raw: string | undefined) =>
  sureSubject(raw)?.slug ?? AMPLAS.find(([r]) => r.test(clean(raw)))?.[1];

/** Slugs que contam como material de cada matéria do Raio-X. */
export function slugsOfExamSubject(nome: string): string[] {
  if (nome === "Matemática")
    return ["matematica", ...SUBJECTS.filter((s) => s.track === "matematica").map((s) => s.slug)];
  if (nome.startsWith("Inglês")) return ["lingua-estrangeira"];
  const s = sureSubject(nome);
  return s ? [s.slug] : [];
}

export function materialRef(m: { id: string; title: string; path: PathStep[] }): MaterialRef {
  const steps = m.path.filter((s) => !s.final);
  const votos = new Map<string, number>();
  for (const s of steps) {
    const slug = subjectSlug(s.subject);
    if (slug) votos.set(slug, (votos.get(slug) ?? 0) + 1);
  }
  const doTitulo = votos.size ? null : subjectSlug(m.title);
  return {
    id: m.id,
    title: m.title,
    subjects: doTitulo
      ? [doTitulo]
      : [...votos].sort((a, b) => b[1] - a[1]).map(([slug]) => slug),
    termos: keywords(
      [m.title, ...steps.flatMap((s) => [s.subject ?? "", s.title, ...(s.concepts ?? [])])].join(
        " ",
      ),
    ).slice(0, 80),
  };
}

/** Matéria da questão. Se ela contradiz a área informada, não há certeza. */
export function questionSubject(
  q: Pick<MatchQuestion, "materia" | "area_conhecimento">,
): Subject | null {
  const s = sureSubject(q.materia);
  if (!s) return null;
  const area = areaOfMateria(q.area_conhecimento);
  return area && area !== s.track ? null : s;
}

/** Material do estudante sobre a mesma matéria da questão. Sem certeza, devolve null. */
export function findMaterialFor(q: MatchQuestion, materials: MaterialRef[]): MaterialLink | null {
  const s = questionSubject(q);
  if (!s) return null;
  const palavras = new Set(keywords(q.enunciado));
  const pontos = (m: MaterialRef) => m.termos.filter((t) => palavras.has(t)).length;
  const melhor = materials
    .filter((m) => m.subjects.includes(s.slug))
    // sort é estável: no empate vale a ordem recebida (mais recente primeiro).
    .sort((a, b) => pontos(b) - pontos(a))[0];
  return melhor ? { id: melhor.id, title: melhor.title, materia: s.label } : null;
}

const EXCERPT_MAX = 1200;
const EXCERPT_LINE = 360;
const MIN_SHARED = 2;

/**
 * Trecho do resumo do estudante para o Tutor Nex lembrar um conceito.
 * Só entram linhas que falam do tema da questão; linhas que repetem uma alternativa ficam de fora,
 * porque poderiam entregar a resposta. Sem nada seguro, devolve null.
 */
export function tutorExcerpt(
  question: { enunciado: string; options: string[] },
  material: { bullets: string[]; detailed: DetailedSection[] },
): string | null {
  const alvo = new Set(keywords(question.enunciado));
  const opcoes = question.options
    .map((o) => clean(o.replace(/^\s*[A-E]\s*[).:-]\s*/, "")))
    .filter((o) => o.length >= 2);
  const linhas = [...material.bullets, ...material.detailed.flatMap((s) => s.paragraphs)]
    .map((raw, ordem) => {
      const texto = raw
        .replace(/\*\*|[<>]/g, "")
        .replace(/\s+/g, " ")
        .trim();
      const base = ` ${clean(texto)} `;
      return {
        ordem,
        texto,
        entrega: opcoes.some((o) => base.includes(` ${o} `)),
        pontos: keywords(texto).filter((w) => alvo.has(w)).length,
      };
    })
    .filter((l) => l.texto && !l.entrega && l.pontos >= MIN_SHARED)
    .sort((a, b) => b.pontos - a.pontos || a.ordem - b.ordem)
    .slice(0, 4)
    .sort((a, b) => a.ordem - b.ordem);
  let total = 0;
  const partes: string[] = [];
  for (const l of linhas) {
    const corte =
      l.texto.length > EXCERPT_LINE ? `${l.texto.slice(0, EXCERPT_LINE - 1)}…` : l.texto;
    if (total + corte.length > EXCERPT_MAX) break;
    total += corte.length;
    partes.push(`- ${corte}`);
  }
  return partes.length ? partes.join("\n") : null;
}

export type Coverage<T> = { item: T; material: MaterialRef | null };

/**
 * Raio-X: para cada matéria da prova, o material que o estudante já tem.
 * `slugs` traz as matérias equivalentes (Matemática reúne as sete trilhas de matemática).
 */
export function coverageOf<T extends { slugs: string[] }>(
  items: T[],
  materials: MaterialRef[],
): Coverage<T>[] {
  return items.map((item) => ({
    item,
    material: materials.find((m) => m.subjects.some((s) => item.slugs.includes(s))) ?? null,
  }));
}
