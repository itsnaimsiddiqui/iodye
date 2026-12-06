import { MetadataRoute } from 'next';
import { getAvailableTools } from '@/lib/registry';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://iodye.com';
  const availableTools = getAvailableTools();

  const toolRoutes: MetadataRoute.Sitemap = availableTools.map((tool) => ({
    url: `${baseUrl}${tool.route}/`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  return [
    {
      url: `${baseUrl}/`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/tools/`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    ...toolRoutes,
  ];
}
