import { createRouter, createBrowserHistory, createMemoryHistory } from "@tanstack/react-router";
import { QueryClient } from "@tanstack/react-query";
import { routeTree } from "./routeTree.gen";

export function makeRouter(pathname?: string) {
  return createRouter({
    routeTree,
    history: pathname === undefined
      ? createBrowserHistory()
      : createMemoryHistory({ initialEntries: [pathname] }),
    context: { queryClient: new QueryClient() },
    trailingSlash: "never",
  });
}
declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof makeRouter>;
  }
}
