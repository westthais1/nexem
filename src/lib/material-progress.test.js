import { describe, expect, test } from "bun:test";
import { materialStanding, parseMaterialSearch } from "./material-progress";

const today = "2026-12-26";
const question = { prompt: "p", options: ["1", "2", "3", "4", "5"], answer: 0, explanation: "e" };
const path = [
  { title: "Fundamentos", questions: [question] },
  { title: "Aplicação", questions: [question] },
  { title: "Simulado", final: true, questions: [question] },
];
const base = { cardCount: 3, path, card_status: {}, step_status: {} };
const at = (extra) => materialStanding({ ...base, ...extra }, today);

describe("próximo passo do material", () => {
  test("material novo começa pelo resumo", () => {
    expect(at({}).proximo.secao).toBe("resumo");
    expect(at({ card_status: null, step_status: null }).dominio).toBe(0);
  });
  test("cartões que voltam hoje vêm primeiro", () => {
    const s = at({ card_status: { 0: "review", 1: "got" }, step_status: { 0: "done" } });
    expect(s.proximo).toEqual({ secao: "cartoes", texto: "1 cartão volta hoje" });
    expect(s.cartoes).toEqual({ total: 3, dominados: 1, hoje: 1, novos: 1 });
  });
  test("depois a etapa liberada", () => {
    const s = at({
      step_status: { 0: "done", "quiz:0": { answers: [0], score: 100, passed: true } },
    });
    expect(s.proximo).toMatchObject({ secao: "trilha", etapa: 1 });
    expect(s.etapas).toEqual({ total: 3, feitas: 1 });
  });
  test("cartão agendado para outro dia não chama hoje", () =>
    expect(
      at({ card_status: { 0: { etapa: 1, volta: "2026-12-28", dia: today } } }).proximo.secao,
    ).toBe("trilha"));
  test("trilha pronta leva aos cartões novos", () =>
    expect(at({ step_status: { 0: "done", 1: "done", 2: "done" } }).proximo.secao).toBe("cartoes"));
  test("tudo dominado", () => {
    const s = at({
      card_status: { 0: "got", 1: "got", 2: "got" },
      step_status: { 0: "done", 1: "done", 2: "done" },
    });
    expect(s).toMatchObject({ dominio: 100, concluido: true });
    expect(s.proximo.secao).toBe("resumo");
  });
  test("trilha antiga sem questões não conta nem abre etapa", () => {
    const s = at({ path: [{ title: "Ler" }], step_status: { 0: "done" }, cardCount: 0 });
    expect(s).toMatchObject({ dominio: 0, concluido: false, etapas: { total: 0, feitas: 0 } });
    expect(s.proximo.secao).toBe("resumo");
  });
  test("índice de cartão que não existe mais é ignorado", () =>
    expect(at({ card_status: { 9: "review" } }).cartoes.hoje).toBe(0));
});

describe("endereço de Meus Materiais", () => {
  const id = "22222222-2222-4222-8222-222222222222";
  test("aceita material, seção e etapa", () =>
    expect(parseMaterialSearch({ material: id, secao: "trilha", etapa: 2 })).toEqual({
      material: id,
      secao: "trilha",
      etapa: 2,
    }));
  test("ignora valores estranhos e mantém /materiais", () => {
    expect(parseMaterialSearch({})).toEqual({});
    expect(parseMaterialSearch({ material: "x", secao: "resumo" })).toEqual({});
    expect(parseMaterialSearch({ material: id, secao: "outra", etapa: 1 })).toEqual({
      material: id,
    });
    expect(parseMaterialSearch({ material: id, secao: "trilha", etapa: -1 })).toEqual({
      material: id,
      secao: "trilha",
    });
  });
});
