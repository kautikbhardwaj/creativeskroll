import { createFileRoute } from '@tanstack/react-router';
import { LocalImageTool } from '@/components/LocalImageTool';
import { imageTools } from '@/data/image-tools';

const tool = imageTools[6];
export const Route = createFileRoute('/photo-signature-resizer')({
  staticData: { seo: { title: tool.title, description: tool.description } },
  component: () => <LocalImageTool tool={tool}/>,
});
