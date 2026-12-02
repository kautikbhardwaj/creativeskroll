import { createFileRoute } from '@tanstack/react-router';
import { ArticlePage } from '@/components/ArticlePage';
import { articles } from '@/data/articles';
import { articleSeo } from '@/lib/article-seo';

const article = articles[5];
export const Route = createFileRoute('/blog/print-ready-packaging-design')({
  staticData: { seo: articleSeo(article, 'Print-Ready Packaging Design Guide | Creative Skroll') },
  component: () => <ArticlePage index={5} />,
});
