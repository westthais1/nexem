import { useEffect, useRef } from "react";

export const ANSWER_LETTERS = ["A", "B", "C", "D", "E"] as const;
export type AnswerLetter = (typeof ANSWER_LETTERS)[number];

/**
 * Atalhos de questão: A–E (ou 1–5) escolhe, Enter confirma ou avança.
 * Não interfere em campos de texto, em outros botões focados nem com o tutor aberto.
 * As alternativas precisam do atributo `data-answer-option`.
 */
export function useAnswerKeys(options: {
  enabled: boolean;
  onPick: (letter: AnswerLetter) => void;
  onEnter: () => void;
}) {
  const latest = useRef(options);
  latest.current = options;
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const { enabled, onPick, onEnter } = latest.current;
      if (!enabled || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target instanceof HTMLElement ? e.target : null;
      if (target?.closest("input,textarea,select,[contenteditable=true],[role=dialog],[role=menu]"))
        return;
      if (e.key === "Enter") {
        const control = target?.closest("button,a");
        if (control && !control.hasAttribute("data-answer-option")) return;
        e.preventDefault();
        onEnter();
        return;
      }
      const byNumber = ANSWER_LETTERS[Number(e.key) - 1];
      const letter = byNumber ?? ANSWER_LETTERS.find((l) => l === e.key.toUpperCase());
      if (letter) onPick(letter);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
