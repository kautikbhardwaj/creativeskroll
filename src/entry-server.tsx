import { renderToString } from "react-dom/server";
import { RouterProvider } from "@tanstack/react-router";
import { makeRouter } from "./router";
import { getSeoForPath, getSeoPages, imageUrl, safeJson, SITE_NAME } from "./lib/seo";

export function getPages() {
  return getSeoPages(makeRouter("/"));
}
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, ch =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

export async function render(path: string) {
  const router = makeRouter(path);
  await router.load();
  const markup = renderToString(<RouterProvider router={router} />);
  const { seo, canonical } = getSeoForPath(router, path);
  const title = escapeHtml(seo.title);
  const description = escapeHtml(seo.description);
  const image = escapeHtml(imageUrl(seo));
  const head = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}">`,
    `<meta name="robots" content="${canonical ? "index, follow, max-image-preview:large" : "noindex, follow"}">`,
    canonical && `<link rel="canonical" href="${escapeHtml(canonical)}">`,
    `<meta property="og:site_name" content="${SITE_NAME}">`,
    `<meta property="og:type" content="${path.startsWith("/blog/") ? "article" : "website"}">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    canonical && `<meta property="og:url" content="${escapeHtml(canonical)}">`,
    `<meta property="og:image" content="${image}">`,
    `<meta property="og:image:alt" content="${escapeHtml(seo.image ? seo.title : "Creative Skroll graphic design and brand identity studio")}">`,
    !seo.image && '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${title}">`,
    `<meta name="twitter:description" content="${description}">`,
    `<meta name="twitter:image" content="${image}">`,
    `<meta name="twitter:image:alt" content="${escapeHtml(seo.image ? seo.title : "Creative Skroll graphic design and brand identity studio")}">`,
    seo.schema && `<script id="page-structured-data" type="application/ld+json">${safeJson(seo.schema)}</script>`,
  ].filter(Boolean).join("\n    ");
  return { markup, head, statusCode: router.state.statusCode };
}
