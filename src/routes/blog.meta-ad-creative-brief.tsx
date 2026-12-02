import { createFileRoute } from '@tanstack/react-router';
import { ArticlePage } from '@/components/ArticlePage';
import { articles } from '@/data/articles';
import { articleSeo } from '@/lib/article-seo';

const article = articles[6];
export const Route = createFileRoute('/blog/meta-ad-creative-brief')({
  staticData: { seo: articleSeo(article, 'Meta Ad Creative Brief Guide | Creative Skroll') },
  component: () => <ArticlePage index={6} />,
});
