import { describe, expect, test } from "bun:test";
import { addDays, buildNotebook, countMistakes, daysUntil } from "./mistakes";

const q = (id) => ({ id, enunciado: `Questão ${id}` });
const run = (day, answers) => ({
  day,
  questions: answers.map(([id]) => q(id)),
  answers: answers.map(([id, correto]) => ({ questionId: String(id), letra: "A", correto })),
});
const rev = (questionId, correto, day) => ({ questionId, correto, day });

describe("Caderno de Erros", () => {
  test("só guarda o que foi errado", () =>
    expect(
      buildNotebook(
        [
          run("2026-12-01", [
            [1, true],
            [2, false],
          ]),
        ],
        [],
        "2026-12-02",
      ).map((m) => m.question.id),
    ).toEqual([2]));
  test("o erro volta no dia seguinte, não no mesmo dia", () => {
    const runs = [run("2026-12-01", [[1, false]])];
    expect(buildNotebook(runs, [], "2026-12-01")[0]).toMatchObject({
      status: "agendada",
      volta: "2026-12-02",
    });
    expect(buildNotebook(runs, [], "2026-12-02")[0].status).toBe("hoje");
  });
  test("três acertos espaçados dominam a questão", () => {
    const runs = [run("2026-12-01", [[1, false]])];
    const one = [rev("1", true, "2026-12-02")];
    expect(buildNotebook(runs, one, "2026-12-02")[0]).toMatchObject({
      etapa: 1,
      volta: "2026-12-05",
    });
    const two = [...one, rev("1", true, "2026-12-05")];
    expect(buildNotebook(runs, two, "2026-12-05")[0]).toMatchObject({
      etapa: 2,
      volta: "2026-12-12",
    });
    expect(
      buildNotebook(runs, [...two, rev("1", true, "2026-12-12")], "2026-12-12")[0],
    ).toMatchObject({ status: "dominada", volta: null });
  });
  test("acertar de novo no mesmo dia não pula etapas", () =>
    expect(
      buildNotebook(
        [run("2026-12-01", [[1, false]])],
        [rev("1", true, "2026-12-02"), rev("1", true, "2026-12-02")],
        "2026-12-02",
      )[0].etapa,
    ).toBe(1));
  test("errar na revisão recomeça", () =>
    expect(
      buildNotebook(
        [run("2026-12-01", [[1, false]])],
        [rev("1", true, "2026-12-02"), rev("1", false, "2026-12-05")],
        "2026-12-05",
      )[0],
    ).toMatchObject({ etapa: 0, erros: 2, volta: "2026-12-06" }));
  test("errar no desafio depois de dominar traz a questão de volta", () => {
    const reviews = [
      rev("1", true, "2026-12-02"),
      rev("1", true, "2026-12-05"),
      rev("1", true, "2026-12-12"),
    ];
    expect(
      buildNotebook(
        [run("2026-12-20", [[1, false]]), run("2026-12-01", [[1, false]])],
        reviews,
        "2026-12-21",
      )[0].status,
    ).toBe("hoje");
  });
  test("revisão sem erro correspondente é ignorada", () =>
    expect(buildNotebook([], [rev("9", false, "2026-12-02")], "2026-12-03")).toEqual([]));
  test("contagem e datas", () => {
    expect(countMistakes([{ status: "hoje" }, { status: "hoje" }, { status: "dominada" }])).toEqual(
      { hoje: 2, agendadas: 0, dominadas: 1, cartoes: 0 },
    );
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(daysUntil("2027-01-03", "2026-12-31")).toBe(3);
  });
});
