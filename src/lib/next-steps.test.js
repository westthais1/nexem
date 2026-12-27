import { describe, expect, test } from "bun:test";
import { pickWeakest, planStep, planToday, weakestCompetencia, weekdayNamePt } from "./next-steps";

const schedule = [
  {
    day: "Segunda-feira",
    hours: 1,
    period: "Noite",
    sessions: [{ area: "matematica", minutes: 50, topic: "Funções", format: "Exercícios" }],
  },
  {
    day: "Terça-feira",
    hours: 1,
    period: "Noite",
    sessions: [{ area: "redacao", minutes: 50, topic: "Proposta", format: "Exercícios" }],
  },
];

describe("Card Hoje", () => {
  test("sem cronograma, o desafio ainda vem primeiro", () =>
    expect(planToday(null, "Segunda-feira", false).kind).toBe("desafio"));
  test("sem cronograma e com desafio feito leva ao perfil", () =>
    expect(planToday(null, "Segunda-feira", true).kind).toBe("perfil"));
  test("erros de hoje vêm logo depois do desafio", () => {
    expect(planToday(schedule, "Segunda-feira", false, 3).kind).toBe("desafio");
    expect(planToday(schedule, "Segunda-feira", true, 3).kind).toBe("revisar");
  });
  test("desafio não feito vem primeiro", () =>
    expect(planToday(schedule, "Segunda-feira", false).kind).toBe("desafio"));
  test("desafio feito leva à matéria planejada", () =>
    expect(planToday(schedule, "Segunda-feira", true)).toMatchObject({
      kind: "treinar",
      area: "matematica",
    }));
  test("sessão de redação leva à Redação", () =>
    expect(planToday(schedule, "Terça-feira", true).kind).toBe("redacao"));
  test("dia sem sessão é livre", () =>
    expect(planToday(schedule, "Domingo", true).kind).toBe("livre"));
  test("dia da semana em São Paulo", () =>
    expect(weekdayNamePt(new Date("2026-11-09T15:00:00Z"))).toBe("Segunda-feira"));
});

describe("Mais fraco", () => {
  test("menor taxa de acerto", () =>
    expect(
      pickWeakest([
        { key: "a", total: 10, acertos: 8 },
        { key: "b", total: 4, acertos: 1 },
        { key: "c", total: 0, acertos: 0 },
      ])?.key,
    ).toBe("b"));
  test("sem dados", () => expect(pickWeakest([{ key: "a", total: 0, acertos: 0 }])).toBeNull());
  test("competência mais fraca", () =>
    expect(weakestCompetencia({ c1: 160, c2: 80, c3: 120, c4: 80, c5: 200 })).toBe("c2"));
});

describe("sessão do plano", () => {
  const cito = { id: "a", title: "Citologia", areas: ["natureza"], concluido: false };
  const funcoes = { id: "b", title: "Funções", areas: ["matematica"], concluido: false };
  test("redação e dia livre não dependem de material", () => {
    expect(planStep(schedule[1], false, [cito]).kind).toBe("redacao");
    expect(planStep(null, true, [cito]).kind).toBe("cronograma");
  });
  test("material da mesma área vem antes do treino", () =>
    expect(planStep(schedule[0], true, [cito, funcoes])).toEqual({
      kind: "material",
      id: "b",
      title: "Funções",
    }));
  test("sem material: treino no Pro, cronograma no grátis", () => {
    expect(planStep(schedule[0], true, [cito]).kind).toBe("treinar");
    expect(planStep(schedule[0], false, [cito]).kind).toBe("cronograma");
    expect(planStep(schedule[0], false, [{ ...funcoes, concluido: true }]).kind).toBe("cronograma");
  });
});
