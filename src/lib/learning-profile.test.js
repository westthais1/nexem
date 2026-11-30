import { describe, expect, test } from "bun:test";
import { buildLearningProfile, MIN_ANSWERS } from "./learning-profile";

const NAT = "Ciências da Natureza e suas Tecnologias";
const MAT = "Matemática e suas Tecnologias\n";
const HUM = "Ciências Humanas";

let id = 0;
/** Gera um desafio com as respostas dadas: [materia, area, dificuldade, acertou]. */
function run(day, rows) {
  const questions = rows.map(([materia, area, dificuldade]) => ({ id: ++id, materia, area_conhecimento: area, dificuldade }));
  const answers = rows.map((r, i) => ({ questionId: String(questions[i].id), correto: r[3], dificuldade: r[2] }));
  return { day, questions, answers };
}

describe("perfil de aprendizagem", () => {
  test("sem desafios, perfil vazio e sem foco", () => {
    const p = buildLearningProfile([]);
    expect(p.respostas).toBe(0);
    expect(p.materias).toEqual([]);
    expect(p.foco).toEqual([]);
  });

  test("separa forças e o que treinar, com motivo e assuntos errados", () => {
    const runs = [
      run("2026-11-01", [["Física", NAT, 70, true], ["Física", NAT, 75, true], ["Química - Reações", NAT, 50, false], ["Química", NAT, 30, false]]),
      run("2026-11-02", [["Física - Dinâmica", NAT, 68, true], ["Física", NAT, 50, true], ["Química - Soluções", NAT, 45, false], ["Química", NAT, 35, true]]),
      run("2026-11-03", [["Física", NAT, 60, true], ["Química - Reações", NAT, 50, false]]),
    ];
    const p = buildLearningProfile(runs);
    expect(p.respostas).toBe(10);
    expect(p.diasDeDesafio).toBe(3);
    expect(p.fortes.map((f) => f.slug)).toEqual(["fisica"]);
    expect(p.fortes[0].motivo).toContain("difíceis");
    expect(p.treinar.map((f) => f.slug)).toEqual(["quimica"]);
    expect(p.treinar[0].motivo).toMatch(/Reações|fáceis|Acertou/);
    const quimica = p.materias.find((m) => m.slug === "quimica");
    expect(quimica.assuntosErrados[0]).toEqual({ nome: "Reações", erros: 2 });
    expect(p.foco[0]).toBe("quimica");
  });

  test("poucas respostas não viram força nem fraqueza, mas entram no foco para explorar", () => {
    const p = buildLearningProfile([run("2026-11-01", [["Filosofia", HUM, 50, false], ["Filosofia", HUM, 50, false]])]);
    expect(p.treinar).toEqual([]);
    expect(p.fortes).toEqual([]);
    expect(p.poucoVistas[0]).toMatchObject({ slug: "filosofia", total: 2 });
    expect(p.poucoVistas[0].total).toBeLessThan(MIN_ANSWERS);
    expect(p.foco).toEqual(["filosofia"]);
  });

  test("detecta queda recente e o padrão de errar fáceis", () => {
    const rows = [
      ...Array.from({ length: 5 }, () => ["Matemática Algébrica", MAT, 70, true]),
      ...Array.from({ length: 5 }, () => ["Matemática Algébrica", MAT, 30, false]),
    ];
    const p = buildLearningProfile([run("2026-11-01", rows)]);
    const alg = p.materias.find((m) => m.slug === "mat-algebrica");
    expect(alg.tendencia).toBe("caindo");
    expect(alg.recentePct).toBe(0);
    expect(p.padrao).toBe("erra-faceis");
    expect(p.treinar[0].motivo).toContain("Caiu");
  });

  test("questão sem matéria do catálogo vai para 'outros temas' e não vira foco", () => {
    const rows = Array.from({ length: 5 }, () => ["Inglês", "Linguagens Códigos e suas Tecnologias\r\n", 50, false]);
    const p = buildLearningProfile([run("2026-11-01", rows)]);
    expect(p.treinar[0].slug).toBe("outros-linguagens");
    expect(p.foco).toEqual([]);
  });
});
