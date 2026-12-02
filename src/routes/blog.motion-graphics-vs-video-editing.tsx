import { createFileRoute } from '@tanstack/react-router';
import { ArticlePage } from '@/components/ArticlePage';
import { articles } from '@/data/articles';
import { articleSeo } from '@/lib/article-seo';

const article = articles[8];
export const Route = createFileRoute('/blog/motion-graphics-vs-video-editing')({
  staticData: { seo: articleSeo(article, 'Motion Graphics vs Video Editing | Creative Skroll') },
  component: () => <ArticlePage index={8} />,
});
