import { SITE_URL } from "./site";

/** Resumo do desafio para compartilhar. Mostra acertos e erros sem revelar questões nem respostas. */
export function shareText(input: {
  day: string;
  answers: { correto: boolean }[];
  streak: number;
}): string {
  const [, month, day] = input.day.split("-");
  const hits = input.answers.filter((a) => a.correto).length;
  const squares = input.answers.map((a) => (a.correto ? "🟩" : "🟧"));
  const lines = [
    `Nexem · Desafio de ${day}/${month}`,
    `${squares.slice(0, 5).join("")}\n${squares.slice(5).join("")}`,
    `${hits}/${input.answers.length} acertos${input.streak > 1 ? ` · 🔥 ${input.streak} dias seguidos` : ""}`,
    `Faz o seu em 15 minutos: ${SITE_URL}`,
  ];
  return lines.join("\n");
}
