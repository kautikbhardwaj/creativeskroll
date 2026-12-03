import type { AnyRouter } from "@tanstack/react-router";
import { commonFaqs } from "../data/services";

export const SITE_URL = "https://www.creativeskroll.com";
export const SITE_NAME = "Creative Skroll";
export type StructuredData = Record<string, unknown>;
export type PageSeo = {
  title: string;
  description: string;
  schema?: StructuredData | StructuredData[];
  image?: string;
};
export type SeoPath = PageSeo & { path: string };
export type RouteSeo = PageSeo & { paths?: SeoPath[] };

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    seo?: RouteSeo;
  }
}

export const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: SITE_NAME,
  alternateName: "Creativeskroll",
  url: SITE_URL,
  description: "Graphic design and brand identity studio based in Jaipur, India.",
  telephone: "+91-7891447123",
  address: { "@type": "PostalAddress", addressLocality: "Jaipur", addressRegion: "Rajasthan", addressCountry: "IN" },
  areaServed: ["India", "Worldwide"],
  founder: { "@id": `${SITE_URL}/#founder` },
  sameAs: [
    "https://instagram.com/creativeskroll",
    "https://www.behance.net/sanchitabhatiadesign",
    "https://www.linkedin.com/in/sanchita-bhatia-0099b3135/",
  ],
};
export const founder = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": `${SITE_URL}/#founder`,
  name: "Sanchita Bhatia",
  jobTitle: "Graphic designer and brand identity expert",
  url: `${SITE_URL}/about`,
  image: `${SITE_URL}/assets/sanchita.webp`,
  sameAs: ["https://www.behance.net/sanchitabhatiadesign", "https://www.linkedin.com/in/sanchita-bhatia-0099b3135/"],
  worksFor: { "@id": `${SITE_URL}/#organization` },
};
export const website = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: SITE_NAME,
  url: SITE_URL,
  publisher: { "@id": `${SITE_URL}/#organization` },
};
export const homeSeo: PageSeo = {
  title: "Graphic Design & Branding Studio in Jaipur | Creative Skroll",
  description: "Creative Skroll is Sanchita Bhatia's Jaipur-based design studio for logo design, brand identity, packaging, social media creatives and motion graphics.",
  schema: [organization, founder, website],
};
export const aboutSeo: PageSeo = {
  title: "About Sanchita Bhatia | Creative Skroll",
  description: "Meet Sanchita Bhatia, founder of Creative Skroll and Jaipur-based graphic designer with experience in strategic brand identity and visual design.",
  schema: [organization, founder],
};
export const notFoundSeo: PageSeo = {
  title: "Page not found | Creative Skroll",
  description: "The requested page no longer exists. Explore Creative Skroll's design portfolio and services.",
};

export function normalizePath(path: string): string {
  return path.replace(/\/+$/, "") || "/";
}

export function getSeoPages(router: AnyRouter): SeoPath[] {
  const pages = new Map<string, SeoPath>();
  for (const [routePath, route] of Object.entries(router.routesByPath)) {
    const seo = route.options.staticData?.seo;
    if (!seo) continue;
    if (seo.paths) {
      for (const page of seo.paths) {
        const path = normalizePath(page.path);
        pages.set(path, { ...page, path });
      }
    }
    if (!routePath.includes("$") && !routePath.includes("*")) {
      const path = normalizePath(routePath);
      pages.set(path, { title: seo.title, description: seo.description, schema: seo.schema, image: seo.image, path });
    }
  }
  return [...pages.values()].sort((a, b) => a.path.localeCompare(b.path));
}

export function getSeoForPath(router: AnyRouter, pathname: string): { seo: PageSeo; canonical?: string } {
  const page = getSeoPages(router).find((entry) => entry.path === normalizePath(pathname));
  if (!page) return { seo: notFoundSeo };
  const canonical = SITE_URL + page.path;
  const types: Record<string, string> = {
    "/about": "AboutPage",
    "/contact": "ContactPage",
    "/portfolio": "CollectionPage",
    "/services": "CollectionPage",
    "/blog": "CollectionPage",
    "/tools": "CollectionPage",
    "/faqs": "FAQPage",
  };
  const basicData = {
    "@context": "https://schema.org",
    "@type": types[page.path] || "WebPage",
    "@id": canonical + "#webpage",
    url: canonical,
    name: page.title,
    description: page.description,
    inLanguage: "en",
    isPartOf: { "@id": SITE_URL + "/#website" },
    ...(page.path === "/faqs" && { mainEntity: commonFaqs.map(({ question, answer }) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })) }),
  };
  const provided = page.schema ? (Array.isArray(page.schema) ? page.schema : [page.schema]) : [];
  const enriched = provided.filter(node => ![organization["@id"], founder["@id"], website["@id"]].includes(String(node["@id"]))).map(node => node["@type"] === "Article" ? {
    ...node,
    "@id": node["@id"] || canonical + "#article",
    mainEntityOfPage: { "@id": canonical + "#webpage" },
    author: { "@id": organization["@id"] },
    publisher: { "@id": organization["@id"] },
  } : node);
  const extra: StructuredData[] = [];
  const crumbs: Record<string, string> = { "/services": "Services", "/faqs": "FAQs", "/agency-partnerships": "Agency partnerships", "/tools": "Free tools" };
  if (crumbs[page.path]) extra.push({
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL + "/" },
      { "@type": "ListItem", position: 2, name: crumbs[page.path], item: canonical },
    ],
  });
  const tools: Record<string, string> = {
    "/color-palette-generator": "Color Palette Generator",
    "/image-compressor": "Image Compressor",
    "/color-contrast-checker": "Color Contrast Checker",
    "/social-image-size-planner": "Social Image Size Planner",
    "/image-format-converter": "Image Format Converter",
    "/square-image-maker": "Square Image Maker",
    "/reel-size-maker": "Reel Size Maker",
    "/bulk-image-resizer": "Bulk Image Resizer",
    "/image-resizer": "Image Resizer",
    "/youtube-thumbnail-resizer": "YouTube Thumbnail Resizer",
    "/photo-signature-resizer": "Photo and Signature Resizer",
  };
  if (tools[page.path]) extra.push({
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL + "/" },
      { "@type": "ListItem", position: 2, name: "Free tools", item: SITE_URL + "/tools" },
      { "@type": "ListItem", position: 3, name: tools[page.path], item: canonical },
    ],
  }, {
    "@context": "https://schema.org", "@type": "WebApplication", "@id": canonical + "#application",
    name: tools[page.path], url: canonical, description: page.description, applicationCategory: "DesignApplication",
    operatingSystem: "Any", browserRequirements: "Requires a modern web browser", isAccessibleForFree: true,
    mainEntityOfPage: { "@id": canonical + "#webpage" },
    offers: { "@type": "Offer", price: 0, priceCurrency: "INR" }, publisher: { "@id": organization["@id"] },
  });
  return { seo: { ...page, schema: [organization, founder, website, ...enriched, ...extra, basicData] }, canonical };
}
export function imageUrl(seo: PageSeo): string {
  return new URL(seo.image || "/assets/social-share.jpg", SITE_URL).href;
}
export function safeJson(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}
