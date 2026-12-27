import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { CONTENT_SELECTOR } from "./lib/scroll";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // As páginas do app rolam dentro deste elemento, não na janela.
    scrollToTopSelectors: [CONTENT_SELECTOR],
    defaultPreloadStaleTime: 0,
  });

  return router;
};
