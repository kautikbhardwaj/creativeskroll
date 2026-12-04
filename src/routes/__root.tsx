import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet, Link, useRouter, useRouterState } from "@tanstack/react-router";

import { VisitAnalyticsChoice } from "@/components/VisitAnalyticsChoice";
import { getSeoForPath, imageUrl, safeJson } from "@/lib/seo";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error }: { error: Error }) {
  console.error(error);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {error.message || "An unexpected error occurred."}
        </p>
        <div className="mt-6">
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  useEffect(() => {
    const { seo, canonical } = getSeoForPath(router, pathname);
    document.title = seo.title;
    const setMeta = (key: "name" | "property", name: string, content?: string) => {
      let element = document.head.querySelector<HTMLMetaElement>(`meta[${key}="${name}"]`);
      if (content === undefined) { element?.remove(); return; }
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(key, name);
        document.head.append(element);
      }
      element.content = content;
    };
    setMeta("name", "description", seo.description);
    setMeta("name", "robots", canonical ? "index, follow, max-image-preview:large" : "noindex, follow");
    setMeta("property", "og:title", seo.title);
    setMeta("property", "og:description", seo.description);
    setMeta("property", "og:type", pathname.startsWith("/blog/") ? "article" : "website");
    setMeta("property", "og:site_name", "Creative Skroll");
    setMeta("property", "og:url", canonical);
    setMeta("property", "og:image", imageUrl(seo));
    const imageAlt = seo.image ? seo.title : "Creative Skroll graphic design and brand identity studio";
    setMeta("property", "og:image:alt", imageAlt);
    setMeta("property", "og:image:width", seo.image ? undefined : "1200");
    setMeta("property", "og:image:height", seo.image ? undefined : "630");
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", seo.title);
    setMeta("name", "twitter:description", seo.description);
    setMeta("name", "twitter:image", imageUrl(seo));
    setMeta("name", "twitter:image:alt", imageAlt);
    let canonicalLink = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) {
      if (!canonicalLink) {
        canonicalLink = document.createElement("link");
        canonicalLink.rel = "canonical";
        document.head.append(canonicalLink);
      }
      canonicalLink.href = canonical;
    } else canonicalLink?.remove();
    let schema = document.getElementById("page-structured-data");
    if (seo.schema) {
      if (!schema) {
        schema = document.createElement("script");
        schema.id = "page-structured-data";
        schema.setAttribute("type", "application/ld+json");
        document.head.append(schema);
      }
      schema.textContent = safeJson(seo.schema);
    } else schema?.remove();
  }, [router, pathname]);
  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <VisitAnalyticsChoice />
    </QueryClientProvider>
  );
}
