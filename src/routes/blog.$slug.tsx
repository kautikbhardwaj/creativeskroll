import { createFileRoute, notFound } from '@tanstack/react-router';
import { ArticlePage } from '@/components/ArticlePage';
import { articles } from '@/data/articles';
import { articleSeo } from '@/lib/article-seo';

const restoredTitles = {
  'youtube-thumbnail-design-cost-india-2026': 'YouTube Thumbnail Design Cost in India | Creative Skroll',
  'motion-graphics-cost-india-2026': 'Motion Graphics Cost in India: Quote Guide | Creative Skroll',
  'motion-graphics-vs-static-design': 'Motion Graphics vs Static Design | Creative Skroll',
  'social-media-design-packages-india-2026': 'Social Media Design Packages in India | Creative Skroll',
};
const restored = articles.filter(article => Object.prototype.hasOwnProperty.call(restoredTitles, article.slug));

export const Route = createFileRoute('/blog/$slug')({
  staticData: {
    seo: {
      title: 'Creative Skroll design guides',
      description: 'Practical design advice from Creative Skroll.',
      paths: restored.map(article => ({
        path: '/blog/' + article.slug,
        ...articleSeo(article, restoredTitles[article.slug as keyof typeof restoredTitles]),
      })),
    },
  },
  loader: ({ params }) => {
    if (!restored.some(article => article.slug === params.slug)) throw notFound();
    return articles.findIndex(article => article.slug === params.slug);
  },
  component: RestoredGuide,
});

function RestoredGuide() {
  return <ArticlePage index={Route.useLoaderData()} />;
}
