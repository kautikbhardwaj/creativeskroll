import { createFileRoute } from '@tanstack/react-router';
import { ArticlePage } from '@/components/ArticlePage';
import { articles } from '@/data/articles';
import { articleSeo } from '@/lib/article-seo';

const article = articles[7];
export const Route = createFileRoute('/blog/fashion-brand-launch-design')({
  staticData: { seo: articleSeo(article, 'Fashion Brand Launch Design Checklist | Creative Skroll') },
  component: () => <ArticlePage index={7} />,
});
