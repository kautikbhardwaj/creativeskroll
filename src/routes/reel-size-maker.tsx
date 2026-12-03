import { createFileRoute } from '@tanstack/react-router';
import { LocalImageTool } from '@/components/LocalImageTool';
import { imageTools } from '@/data/image-tools';

const tool = imageTools[2];
export const Route = createFileRoute('/reel-size-maker')({
  staticData: { seo: { title: tool.title, description: tool.description } },
  component: () => <LocalImageTool tool={tool}/>,
});
