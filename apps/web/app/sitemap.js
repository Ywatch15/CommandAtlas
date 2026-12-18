import {
  getAllCommands,
  getAllCategories,
  getAllWorkflows,
  getAllTasks,
  getAllErrors,
} from '@/lib/content.js';

export default async function sitemap() {
  const baseUrl = 'https://commandatlas.dev';

  const [commands, categories, workflows, tasks, errors] = await Promise.all([
    getAllCommands(),
    getAllCategories(),
    getAllWorkflows(),
    getAllTasks(),
    getAllErrors(),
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
      url: `${baseUrl}/learning`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    ...categoryUrls,
    ...taskUrls,
    ...errorUrls,
    ...commandUrls,
    ...workflowUrls,
  ];
}
