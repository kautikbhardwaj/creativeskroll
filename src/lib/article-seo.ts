import { SITE_URL, type PageSeo } from "@/lib/seo";
import type { Article } from "@/data/articles";
import { portfolio } from "@/data/portfolio";

export function articleSeo(article: Article, title: string): PageSeo {
  const url = SITE_URL + "/blog/" + article.slug;
  const primaryImage = article.examples?.length
    ? portfolio.find(item => item.id === article.examples?.[0])?.src
    : undefined;
  return {
    title,
    description: article.description,
    image: primaryImage,
    schema: [
      {
        "@context": "https://schema.org",
        "@type": "Article",
        "@id": `${url}#article`,
        headline: article.title,
        description: article.description,
        mainEntityOfPage: url,
        author: { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: "Creative Skroll", url: SITE_URL },
        publisher: { "@id": `${SITE_URL}/#organization` },
        ...(primaryImage && { image: SITE_URL + primaryImage }),
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL + "/" },
          { "@type": "ListItem", position: 2, name: "Design journal", item: SITE_URL + "/blog" },
          { "@type": "ListItem", position: 3, name: article.title, item: url },
        ],
      },
    ],
  };
}
