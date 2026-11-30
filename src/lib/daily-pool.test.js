import { describe, expect, mock, test } from "bun:test";

// O módulo importa o cliente do Supabase; o teste usa só a parte pura.
mock.module("@/lib/external-supabase", () => ({ questionsSupabase: {} }));
const { buildDailySetFromPool } = await import("./daily-challenge");

const AREAS = [
  "Matemática e suas Tecnologias\n",
  "Linguagens Códigos e suas Tecnologias\r\n",
  "Ciências Humanas",
  "Ciências da Natureza e suas Tecnologias",
];
const pool = Array.from({ length: 120 }, (_, i) => ({
  id: i + 1,
  area_conhecimento: AREAS[i % 4],
  dificuldade: 20 + ((i * 7) % 76),
  resposta_correta: i === 5 ? "c\n" : i === 6 ? "" : "B",
}));
const tracks = { matematica: 50, linguagens: 50, humanas: 50, natureza: 50 };
let seed = 1;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe("desafio diário montado do banco", () => {
  test("monta 10 questões distintas, com gabarito válido", () => {
    const set = buildDailySetFromPool(pool, tracks, [], random);
    expect(set).toHaveLength(10);
    expect(new Set(set.map((q) => q.id)).size).toBe(10);
    expect(set.some((q) => q.id === 7)).toBe(false);
  });

  test("prioriza questões inéditas", () => {
    const vistas = pool.slice(0, 100).map((q) => String(q.id));
    const set = buildDailySetFromPool(pool, tracks, vistas, random);
    expect(set).toHaveLength(10);
    expect(set.every((q) => !vistas.includes(String(q.id)))).toBe(true);
  });

  test("não trava quando o estudante já respondeu tudo", () => {
    const todas = pool.map((q) => String(q.id));
    const set = buildDailySetFromPool(pool, tracks, todas, random);
    expect(set).toHaveLength(10);
    expect(new Set(set.map((q) => q.id)).size).toBe(10);
  });
});

const { subjectOf } = await import("./mastery");
const build = buildDailySetFromPool;

describe("desafio personalizado pelo perfil", () => {
  const mix = [
    ...pool,
    ...Array.from({ length: 12 }, (_, i) => ({ id: 1000 + i, area_conhecimento: "Ciências da Natureza e suas Tecnologias", materia: "Química", dificuldade: 40 + i * 3, resposta_correta: "A" })),
  ];
  test("as questões de foco saem da matéria pedida", () => {
    const set = build(mix, tracks, [], random, ["quimica"]);
    expect(set).toHaveLength(10);
    expect(subjectOf(set[6].materia, set[6].area_conhecimento)?.slug).toBe("quimica");
    expect(new Set(set.map((q) => q.id)).size).toBe(10);
  });
  test("foco inexistente no banco não quebra o desafio", () => {
    expect(build(pool, tracks, [], random, ["filosofia", "quimica"])).toHaveLength(10);
  });
});
