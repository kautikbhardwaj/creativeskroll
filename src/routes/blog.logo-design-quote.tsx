import { createFileRoute } from '@tanstack/react-router';
import { ArticlePage } from '@/components/ArticlePage';
import { articles } from '@/data/articles';
import { articleSeo } from '@/lib/article-seo';

const article = articles[4];
export const Route = createFileRoute('/blog/logo-design-quote')({
  staticData: { seo: articleSeo(article, 'Logo Design Cost & Quote Guide | Creative Skroll') },
  component: () => <ArticlePage index={4} />,
});
