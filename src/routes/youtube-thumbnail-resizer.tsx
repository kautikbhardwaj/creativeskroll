import { createFileRoute } from '@tanstack/react-router';
import { LocalImageTool } from '@/components/LocalImageTool';
import { imageTools } from '@/data/image-tools';

const tool = imageTools[5];
export const Route = createFileRoute('/youtube-thumbnail-resizer')({
  staticData: { seo: { title: tool.title, description: tool.description, image: '/assets/pinterest/youtube-thumbnail-resizer.png' } },
  component: () => <LocalImageTool tool={tool}/>,
});
