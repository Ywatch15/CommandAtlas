import {
  getAllCommands,
  getAllCategories,
  getAllWorkflows,
  getAllTasks,
  getAllErrors,
  getAllBuilders,
} from '@/lib/content.js';
import { getAllVisualScenarios } from '@/lib/content/visuals.js';
import { loadAllPublishedRoadmaps } from '@/lib/roadmaps/data.js';

export default async function sitemap() {
  const baseUrl = 'https://commandatlas.dev';

  const [commands, categories, workflows, tasks, errors, builders, visuals] = await Promise.all([
    getAllCommands(),
    getAllCategories(),
    getAllWorkflows(),
    getAllTasks(),
    getAllErrors(),
    getAllBuilders(),
    getAllVisualScenarios(),
  ]);

  const commandUrls = commands.map((c) => ({
    url: `${baseUrl}/command/${c.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const taskUrls = tasks.map((t) => ({
    url: `${baseUrl}/how/${t.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const categoryUrls = categories.map((cat) => ({
    url: `${baseUrl}/category/${cat.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.9,
  }));

  const workflowUrls = workflows.map((wf) => ({
    url: `${baseUrl}/workflow/${wf.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const errorUrls = errors.map((errRec) => ({
    url: `${baseUrl}/errors/${errRec.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const builderUrls = builders.map((b) => ({
    url: `${baseUrl}/build/${b.command || b.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const visualUrls = visuals.map((v) => ({
    url: `${baseUrl}/visualize/${v.id}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const roadmapUrls = loadAllPublishedRoadmaps().map((rm) => ({
    url: `${baseUrl}/roadmaps/${rm.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/categories`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/workflows`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/academy`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/learning`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/visualize`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/visualizers`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/visuals`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/roadmaps`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    ...roadmapUrls,
    ...categoryUrls,
    ...taskUrls,
    ...errorUrls,
    ...builderUrls,
    ...visualUrls,
    ...commandUrls,
    ...workflowUrls,
  ];
}
