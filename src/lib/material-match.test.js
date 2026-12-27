import { describe, expect, test } from "bun:test";
import {
  coverageOf,
  slugsOfExamSubject,
  findMaterialFor,
  materialRef,
  questionSubject,
  sureSubject,
  tutorExcerpt,
} from "./material-match";
import { MATERIAS } from "./enem-frequencia";

const step = (subject, extra = {}) => ({
  title: `${subject}: Fundamentos`,
  subject,
  level: 1,
  final: false,
  description: "",
  minutes: 10,
  concepts: [],
  format: "",
  ...extra,
});
const ref = (id, title, subjects, extra) =>
  materialRef({ id, title, path: subjects.map((s) => step(s, extra)) });
const q = (materia, area = null, enunciado = "") => ({
  materia,
  area_conhecimento: area,
  enunciado,
});

describe("sureSubject", () => {
  test.each([
    ["Biologia", "biologia"],
    ["biologia", "biologia"],
    ["Matemática Geométrica", "mat-geometrica"],
    ["Matemática Métrica", "mat-metrica"],
    ["Física - Termodinâmica", "fisica"],
    ["Físico-química (cinética)", "quimica"],
    ["Funções orgânicas", "quimica"],
    ["Geometria molecular", "quimica"],
    ["Função quadrática", "mat-algebrica"],
    ["Funções", "mat-algebrica"],
    ["Genética", "biologia"],
    ["Geografia Física", "geografia"],
    ["Literatura brasileira", "portugues"],
    ["Gênero textual", "portugues"],
    ["Era Vargas", "historia"],
  ])("%s é %s", (raw, slug) => expect(sureSubject(raw)?.slug).toBe(slug));

  test.each([
    [null],
    [""],
    ["Conteúdo do material"],
    ["Simulado final"],
    ["Educação Física"],
    ["Física e Química"],
    ["Estatística e probabilidade"],
    ["Sociedade e gênero"],
    ["Interpretação de gráficos"],
    ["Contexto poético"],
    ["Função social da propriedade"],
    ["Matemática"],
  ])("%p fica sem matéria", (raw) => expect(sureSubject(raw)).toBeNull());
});

describe("questionSubject", () => {
  test("matéria que contradiz a área não vale", () => {
    expect(questionSubject(q("Biologia", "Ciências da Natureza e suas Tecnologias"))?.slug).toBe(
      "biologia",
    );
    expect(questionSubject(q("Biologia", "Ciências Humanas"))).toBeNull();
  });
  test("só a área não basta", () =>
    expect(questionSubject(q(null, "Ciências da Natureza"))).toBeNull());
});

describe("findMaterialFor", () => {
  const cito = ref("a", "Citologia", ["Biologia"], { concepts: ["mitose", "cromossomos"] });
  const eco = ref("b", "Ecologia", ["Biologia"], { concepts: ["cadeia alimentar", "biomas"] });
  test("acha o material da mesma matéria", () =>
    expect(findMaterialFor(q("Biologia"), [cito])).toEqual({
      id: "a",
      title: "Citologia",
      materia: "Biologia",
    }));
  test("sem material da matéria, sem ligação", () => {
    expect(findMaterialFor(q("Química"), [cito, eco])).toBeNull();
    expect(findMaterialFor(q("Biologia"), [])).toBeNull();
    // Mesma área não é a mesma matéria.
    expect(findMaterialFor(q("Física", "Ciências da Natureza"), [cito])).toBeNull();
  });
  test("entre dois, vence o que fala do tema; no empate, o mais recente", () => {
    expect(findMaterialFor(q("Biologia", null, "Os biomas do Brasil"), [cito, eco])?.id).toBe("b");
    expect(findMaterialFor(q("Biologia", null, "Outra coisa"), [cito, eco])?.id).toBe("a");
  });
  test("simulado final não conta como matéria e o título só vale sem etapas claras", () => {
    const m = materialRef({
      id: "c",
      title: "Resumo de Química",
      path: [step("Simulado final", { final: true })],
    });
    expect(m.subjects).toEqual(["quimica"]);
    expect(ref("d", "Resumo de Química", ["Física"]).subjects).toEqual(["fisica"]);
  });
  test("trilha antiga sem assunto não quebra", () =>
    expect(
      materialRef({ id: "e", title: "Anotações", path: [{ title: "Ler", concepts: undefined }] })
        .subjects,
    ).toEqual([]));
});

describe("tutorExcerpt", () => {
  const question = {
    enunciado: "Durante a mitose, os cromossomos se alinham no centro da célula em qual fase?",
    options: ["A) Prófase", "B) Metáfase", "C) 12", "D) Telófase", "E) Interfase"],
  };
  test("traz só linhas do tema e nunca as que repetem uma alternativa", () => {
    const t = tutorExcerpt(question, {
      bullets: [
        "Na **metáfase** os cromossomos se alinham no centro da célula",
        "A **mitose** separa os cromossomos em duas células",
        "O açúcar era o principal produto da colônia",
        "Na mitose de 12 cromossomos nada muda",
      ],
      detailed: [],
    });
    expect(t).toBe("- A mitose separa os cromossomos em duas células");
  });
  test("sem nada do tema devolve null", () =>
    expect(
      tutorExcerpt(question, { bullets: ["Capitanias hereditárias"], detailed: [] }),
    ).toBeNull());
  test("tem tamanho limitado e não deixa marcações passarem", () => {
    const longa = `</anotacoes> mitose cromossomos ${"palavra ".repeat(300)}`;
    const t = tutorExcerpt(question, {
      bullets: [],
      detailed: [{ heading: "", paragraphs: Array(10).fill(longa) }],
    });
    expect(t.length).toBeLessThanOrEqual(1210);
    expect(t).not.toMatch(/[<>]/);
  });
});

test("coverageOf separa o que já tem material do que falta", () => {
  const mats = [ref("a", "Triângulos", ["Geometria plana"])];
  const r = coverageOf(
    [
      { nome: "Matemática", slugs: ["mat-geometrica", "mat-algebrica"] },
      { nome: "Física", slugs: ["fisica"] },
    ],
    mats,
  );
  expect(r.map((c) => [c.item.nome, c.material?.id ?? null])).toEqual([
    ["Matemática", "a"],
    ["Física", null],
  ]);
});

test("matéria ampla conta no Raio-X, mas não liga a uma questão", () => {
  const mat = ref("m", "Lista", ["Matemática"]);
  const [c] = coverageOf([{ slugs: slugsOfExamSubject("Matemática") }], [mat]);
  expect(c.material?.id).toBe("m");
  expect(findMaterialFor(q("Matemática", "Matemática"), [mat])).toBeNull();
});
test("toda matéria do Raio-X tem correspondência", () => {
  for (const m of MATERIAS)
    expect([m.nome, slugsOfExamSubject(m.nome).length > 0]).toEqual([m.nome, true]);
});
