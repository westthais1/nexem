/**
 * Menu do estudante: cinco grupos. Páginas do mesmo grupo aparecem como abas no topo da tela.
 * Puro e browser-safe; os ícones ficam em __root.tsx.
 */
export const NAV_GROUPS = [
  { id: "inicio", label: "Início", short: "Início", pages: [{ to: "/", label: "Início" }] },
  {
    id: "desafio",
    label: "Desafio Diário",
    short: "Desafio",
    pages: [{ to: "/desafio", label: "Desafio Diário" }],
  },
  {
    id: "praticar",
    label: "Praticar",
    short: "Praticar",
    pages: [
      { to: "/simulado", label: "Tutor Nex" },
      { to: "/full-simulado", label: "Prova Completa" },
      { to: "/redacao", label: "Redação" },
    ],
  },
  {
    id: "revisar",
    label: "Revisar",
    short: "Revisar",
    pages: [
      { to: "/erros", label: "Caderno de Erros" },
      { to: "/materiais", label: "Meus Materiais" },
    ],
  },
  {
    id: "progresso",
    label: "Meu progresso",
    short: "Progresso",
    pages: [
      { to: "/estatisticas", label: "Estatísticas" },
      { to: "/perfil", label: "Perfil e cronograma" },
      { to: "/raio-x", label: "Como funciona o ENEM" },
    ],
  },
] as const;

export type NavGroup = (typeof NAV_GROUPS)[number];

const clean = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") : path);

export function groupOfPath(pathname: string): NavGroup | null {
  const path = clean(pathname);
  // As provas antigas (/prova/...) são abertas a partir da Prova Completa.
  if (path === "/prova" || path.startsWith("/prova/"))
    return NAV_GROUPS.find((g) => g.id === "praticar") ?? null;
  return NAV_GROUPS.find((g) => g.pages.some((p) => p.to === path)) ?? null;
}
