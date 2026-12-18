import fs from 'fs/promises';
import path from 'path';

export default async function genPacks(context, _options) {
  const packsDir = path.join(context.generatedDir, 'packs');
  await fs.mkdir(path.join(packsDir, 'commands'), { recursive: true });
  await fs.mkdir(path.join(packsDir, 'workflows'), { recursive: true });
  await fs.mkdir(path.join(packsDir, 'tasks'), { recursive: true });
  await fs.mkdir(path.join(packsDir, 'errors'), { recursive: true });
  await fs.mkdir(path.join(packsDir, 'builders'), { recursive: true });

  const packMap = new Map();
  const taskPackMap = new Map();
  const errorPackMap = new Map();
  const builderPackMap = new Map();

  const getOrCreatePack = (packId) => {
    if (!packMap.has(packId)) {
      packMap.set(packId, {
        packId,
        commands: [],
        workflows: [],
        categories: [],
      });
    }
    return packMap.get(packId);
  };

  const getOrCreateTaskPack = (packId) => {
    if (!taskPackMap.has(packId)) {
      taskPackMap.set(packId, {
        packId,
        tasks: [],
      });
    }
    return taskPackMap.get(packId);
  };

  const getOrCreateErrorPack = (packId) => {
    if (!errorPackMap.has(packId)) {
      errorPackMap.set(packId, {
        packId,
        errors: [],
      });
    }
    return errorPackMap.get(packId);
  };

  const getOrCreateBuilderPack = (packId) => {
    if (!builderPackMap.has(packId)) {
      builderPackMap.set(packId, {
        packId,
        builders: [],
      });
    }
    return builderPackMap.get(packId);
  };

  const commandCategoryMap = new Map();
  for (const record of context.records) {
    if (record.type === 'command') {
      commandCategoryMap.set(record.slug, record.frontmatter?.category?.split('/')[0] ?? 'unknown');
    }
  }

  // Build reverse "usedInWorkflows" lookup map
  const commandToWorkflowsMap = new Map();
  for (const record of context.records) {
    if (record.type === 'workflow' && record.frontmatter?.steps) {
      for (const step of record.frontmatter.steps) {
        if (step.command) {
          if (!commandToWorkflowsMap.has(step.command)) {
            commandToWorkflowsMap.set(step.command, []);
          }
          commandToWorkflowsMap.get(step.command).push({
            slug: record.slug,
            title: record.frontmatter.title,
            category: record.frontmatter.category,
          });
        }
      }
    }
  }

  for (const record of context.records) {
    if (record.type === 'command') {
      const topLevel = record.frontmatter.category?.split('/')[0] ?? 'unknown';
      const pack = getOrCreatePack(topLevel);
      const usedInWorkflows = commandToWorkflowsMap.get(record.slug) || [];
      pack.commands.push({
        slug: record.slug,
        name: record.frontmatter.name,
        category: record.frontmatter.category,
        contentVersion: record.contentVersion,
        frontmatter: {
          ...record.frontmatter,
          usedInWorkflows,
        },
        body: record.body,
      });
    } else if (record.type === 'task') {
      const topLevel = record.frontmatter.category?.split('/')[0] ?? record.folder ?? 'unknown';
      const taskPack = getOrCreateTaskPack(topLevel);
      taskPack.tasks.push({
        slug: record.slug,
        question: record.frontmatter.question,
        alsoAsked: record.frontmatter.alsoAsked || [],
        category: record.frontmatter.category,
        difficulty: record.frontmatter.difficulty,
        supportedOS: record.frontmatter.supportedOS || [],
        commands: record.frontmatter.commands || [],
        relatedTasks: record.frontmatter.relatedTasks || [],
        status: record.frontmatter.status,
        contentVersion: record.contentVersion,
        frontmatter: record.frontmatter,
        body: record.body,
      });
    } else if (record.type === 'error') {
      const topLevel = record.frontmatter.category?.split('/')[0] ?? record.folder ?? 'unknown';
      const errorPack = getOrCreateErrorPack(topLevel);
      errorPack.errors.push({
        slug: record.slug,
        title: record.frontmatter.title,
        tool: record.frontmatter.tool,
        category: record.frontmatter.category,
        platforms: record.frontmatter.platforms || [],
        difficulty: record.frontmatter.difficulty,
        signatures: record.frontmatter.signatures || [],
        alsoSeenAs: record.frontmatter.alsoSeenAs || [],
        commands: record.frontmatter.commands || [],
        relatedTasks: record.frontmatter.relatedTasks || [],
        relatedErrors: record.frontmatter.relatedErrors || [],
        status: record.frontmatter.status,
        contentVersion: record.contentVersion,
        frontmatter: record.frontmatter,
        body: record.body,
      });
    } else if (record.type === 'builder') {
      const cmdSlug = record.frontmatter?.command || record.slug;
      const topLevel = commandCategoryMap.get(cmdSlug) || 'general';
      const builderPack = getOrCreateBuilderPack(topLevel);
      builderPack.builders.push({
        slug: cmdSlug,
        command: cmdSlug,
        category: topLevel,
        contentVersion: record.contentVersion,
        ...record.frontmatter,
      });
    } else if (record.type === 'workflow') {
      const topLevel = record.frontmatter.category?.split('/')[0] ?? 'unknown';
      const pack = getOrCreatePack(topLevel);
      pack.workflows.push({
        slug: record.slug,
        title: record.frontmatter.title,
        category: record.frontmatter.category,
        contentVersion: record.contentVersion,
        frontmatter: record.frontmatter,
        body: record.body,
      });
    } else if (record.type === 'category') {
      const topLevel = record.frontmatter.parent || record.slug;
      const pack = getOrCreatePack(topLevel);
      pack.categories.push({
        slug: record.slug,
        name: record.frontmatter.name,
        description: record.frontmatter.description,
        parent: record.frontmatter.parent,
        status: record.frontmatter.status,
        frontmatter: record.frontmatter,
        body: record.body,
      });
    }
  }

  for (const [packId, packData] of packMap) {
    const outPath = path.join(packsDir, 'commands', `${packId}.json`);
    await fs.writeFile(outPath, JSON.stringify(packData, null, 2), 'utf-8');

    if (packData.workflows.length > 0) {
      const wfPath = path.join(packsDir, 'workflows', `${packId}.json`);
      await fs.writeFile(
        wfPath,
        JSON.stringify({ packId, workflows: packData.workflows }, null, 2),
        'utf-8'
      );
    }
  }

  for (const [packId, taskPackData] of taskPackMap) {
    const taskPath = path.join(packsDir, 'tasks', `${packId}.json`);
    await fs.writeFile(taskPath, JSON.stringify(taskPackData, null, 2), 'utf-8');
  }

  for (const [packId, errorPackData] of errorPackMap) {
    const errorPath = path.join(packsDir, 'errors', `${packId}.json`);
    await fs.writeFile(errorPath, JSON.stringify(errorPackData, null, 2), 'utf-8');
  }

  for (const [packId, builderPackData] of builderPackMap) {
    const builderPath = path.join(packsDir, 'builders', `${packId}.json`);
    await fs.writeFile(builderPath, JSON.stringify(builderPackData, null, 2), 'utf-8');
  }

  context.packs = packMap;
  context.taskPacks = taskPackMap;
  context.errorPacks = errorPackMap;
  context.builderPacks = builderPackMap;
  process.stdout.write(
    ` → ${packMap.size} pack(s), ${taskPackMap.size} task pack(s), ${errorPackMap.size} error pack(s), ${builderPackMap.size} builder pack(s) written`
  );
}
