import { describe, expect, test } from "bun:test";
import { materialRuns } from "./material-mistakes";
import { buildNotebook } from "./mistakes";

const id = "material:m1:0:1";
const q = { prompt: "P", options: ["a", "b", "c", "d", "e"], answer: 2, explanation: "x" };
const materials = [
  { id: "m1", title: "Citologia", path: [{ subject: "Biologia", questions: [q, q] }] },
];

describe("erros da trilha", () => {
  test("questão errada na trilha volta no dia seguinte", () => {
    const runs = materialRuns([{ questionId: id, correto: false, day: "2026-12-01" }], materials);
    const [item] = buildNotebook(runs, [], "2026-12-02");
    expect(item).toMatchObject({ status: "hoje", erros: 1 });
    expect(item.question).toMatchObject({
      resposta_correta: "C",
      materia: "Biologia",
      material: { title: "Citologia" },
    });
  });
  test("a revisão avança a questão do material", () => {
    const runs = materialRuns([{ questionId: id, correto: false, day: "2026-12-01" }], materials);
    const [item] = buildNotebook(
      runs,
      [{ questionId: id, correto: true, day: "2026-12-02" }],
      "2026-12-02",
    );
    expect(item).toMatchObject({ etapa: 1, volta: "2026-12-05" });
  });
  test("material apagado ou questão inexistente não quebra o caderno", () => {
    const at = (questionId) => ({ questionId, correto: false, day: "2026-12-01" });
    expect(materialRuns([at(id)], [])).toEqual([]);
    expect(materialRuns([at("material:m1:0:9"), at("qualquer")], materials)).toEqual([]);
  });
});
