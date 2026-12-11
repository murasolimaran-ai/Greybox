import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // The admin content scrolls in its own box, so a new page there must also start at the top.
    scrollToTopSelectors: ['[data-scroll-restoration-id="admin-main"]'],
    defaultPreloadStaleTime: 0,
  });

  return router;
};
