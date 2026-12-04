import { createFileRoute } from '@tanstack/react-router';
import { ArticlePage } from '@/components/ArticlePage';
import { articles } from '@/data/articles';
import { articleSeo } from '@/lib/article-seo';

const index = articles.findIndex(article => article.slug === 'design-file-handover-checklist');
const article = articles[index];
export const Route = createFileRoute('/blog/design-file-handover-checklist')({
  staticData: { seo: articleSeo(article, 'Design File Handover Checklist | Creative Skroll') },
  component: () => <ArticlePage index={index} />,
});
