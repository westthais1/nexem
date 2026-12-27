import { describe, expect, test } from "bun:test";
import { cardState, countDueCards, dailyCards, dueCards, markCard } from "./flashcards";

const D = "2026-12-10";
const mat = (id, n, card_status = {}) => ({
  id,
  title: id,
  flashcards: Array.from({ length: n }, (_, i) => ({ front: `${id}${i}`, back: "r" })),
  card_status,
});

describe("flashcards", () => {
  test("não lembrou volta amanhã; três acertos na hora certa dominam", () => {
    let m = markCard(undefined, false, D);
    expect(m).toMatchObject({ etapa: 0, volta: "2026-12-11" });
    m = markCard(m, true, "2026-12-11");
    expect(m).toMatchObject({ etapa: 1, volta: "2026-12-14" });
    m = markCard(m, true, "2026-12-14");
    expect(m).toMatchObject({ etapa: 2, volta: "2026-12-21" });
    m = markCard(m, true, "2026-12-21");
    expect(cardState(m, "2026-12-21")).toBe("dominada");
  });
  test("repetir no mesmo dia não adianta a fila", () => {
    const m = markCard(undefined, true, D);
    expect(markCard(m, true, D)).toEqual(m);
  });
  test("errar um cartão dominado traz ele de volta", () =>
    expect(markCard("got", false, D)).toMatchObject({ etapa: 0, volta: "2026-12-11" }));
  test("entende os valores antigos", () => {
    expect(cardState("got", D)).toBe("dominada");
    expect(cardState("review", D)).toBe("hoje");
    expect(
      countDueCards([{ card_status: { 0: "got", 1: "review" } }, { card_status: null }], D),
    ).toBe(1);
  });
  test("o dia traz até 3 cartões, com os vencidos primeiro", () => {
    const list = dailyCards([mat("a", 5), mat("b", 2, { 1: "review" })], D);
    expect(list.map((c) => c.front)).toEqual(["b1", "a0", "a1"]);
    expect(dueCards([mat("a", 5)], D)).toEqual([]);
  });
  test("o que já foi respondido hoje conta para o limite do dia", () => {
    const m = markCard(undefined, true, D);
    expect(dailyCards([mat("a", 9, { 0: m, 1: m })], D)).toHaveLength(1);
    expect(dailyCards([mat("a", 9, { 0: m, 1: m, 2: m })], D)).toHaveLength(0);
  });
});
