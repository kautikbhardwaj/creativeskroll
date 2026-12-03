import { createFileRoute } from '@tanstack/react-router';
import { LocalImageTool } from '@/components/LocalImageTool';
import { imageTools } from '@/data/image-tools';

const tool = imageTools[1];
export const Route = createFileRoute('/square-image-maker')({
  staticData: { seo: { title: tool.title, description: tool.description } },
  component: () => <LocalImageTool tool={tool}/>,
});
