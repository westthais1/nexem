import { describe, expect, test } from "bun:test";
import { buildWeeklyRecap, mondayOf } from "./weekly-recap";

const run = (day, materia, hits) => ({
  day,
  questions: hits.map((_, i) => ({ id: `${day}-${i}`, materia, area_conhecimento: null })),
  answers: hits.map((correto, i) => ({ questionId: `${day}-${i}`, correto })),
});
// 2026-12-26 é sábado; a semana começou na segunda, 21.
const today = "2026-12-26";

describe("resumo da semana", () => {
  test("a semana começa na segunda", () => {
    expect(mondayOf(today)).toBe("2026-12-21");
    expect(mondayOf("2026-12-21")).toBe("2026-12-21");
    expect(mondayOf("2026-12-27")).toBe("2026-12-21");
  });
  test("sem estudo recente não há resumo", () => {
    expect(buildWeeklyRecap([], [], today)).toBeNull();
    expect(buildWeeklyRecap([run("2026-12-01", "Biologia", [true])], [], today)).toBeNull();
  });
  test("soma só a semana e aponta a matéria mais fraca", () => {
    const r = buildWeeklyRecap(
      [
        run("2026-12-22", "Biologia", [true, false, false]),
        run("2026-12-23", "História", [true, true, true]),
        run("2026-12-15", "Química", [true, false]),
      ],
      [
        { questionId: "x", correto: true, day: "2026-12-24" },
        { questionId: "y", correto: true, day: "2026-12-10" },
      ],
      today,
    );
    expect(r).toEqual({
      semana: "atual",
      atual: { desafios: 2, questoes: 6, acertos: 4, revisoes: 1 },
      anterior: { desafios: 1, questoes: 2, acertos: 1, revisoes: 0 },
      reforcar: { slug: "biologia", label: "Biologia", acertos: 1, total: 3 },
    });
  });
  test("poucas respostas ou tudo certo não apontam matéria", () => {
    expect(
      buildWeeklyRecap([run("2026-12-22", "Biologia", [false, false])], [], today).reforcar,
    ).toBeNull();
    expect(
      buildWeeklyRecap([run("2026-12-22", "Biologia", [true, true, true])], [], today).reforcar,
    ).toBeNull();
  });
  test("na segunda ainda sem respostas mostra a semana que fechou", () => {
    const r = buildWeeklyRecap([run("2026-12-22", "Biologia", [true])], [], "2026-12-28");
    expect(r).toMatchObject({ semana: "passada", anterior: null, atual: { desafios: 1 } });
  });
  test("desafio aberto sem resposta não conta", () =>
    expect(buildWeeklyRecap([{ day: today, questions: [], answers: [] }], [], today)).toBeNull());
});
