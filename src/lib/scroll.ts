/** Área que rola nas páginas do app (o menu e a barra de progresso ficam fixos). */
export const CONTENT_ID = "conteudo";
export const CONTENT_SELECTOR = `#${CONTENT_ID}`;

/** Leva a página do app ao topo; `window.scrollTo` não tem efeito nela. */
export function scrollContentTop() {
  if (typeof document === "undefined") return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document
    .getElementById(CONTENT_ID)
    ?.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
}
