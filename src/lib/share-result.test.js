import { expect, test } from "bun:test";
import { shareText } from "./share-result";

const answers = Array.from({ length: 10 }, (_, i) => ({ correto: i !== 2 && i !== 9 }));

test("resumo do desafio sem spoilers", () =>
  expect(shareText({ day: "2026-12-25", answers, streak: 6 })).toBe(
    "Nexem · Desafio de 25/12\n🟩🟩🟧🟩🟩\n🟩🟩🟩🟩🟧\n8/10 acertos · 🔥 6 dias seguidos\nFaz o seu em 15 minutos: https://nexem.com.br",
  ));
test("não anuncia sequência de um dia", () =>
  expect(shareText({ day: "2026-12-25", answers, streak: 1 })).not.toContain("seguidos"));
