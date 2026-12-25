/**
 * scripts/lib/roadmaps.js — Build-time loader, validator, and pack generator for Career Roadmaps.
 */

import fs from 'node:fs';
import path from 'node:path';
import yaml from 'yaml';
import { computeRoadmapLayout, validateRoadmapRecord } from '../../packages/shared/roadmaps.js';

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { data: {}, content: raw };
  return { data: yaml.parse(match[1]) || {}, content: match[2] || '' };
}

function collectRefSets(records = [], visuals = [], builders = []) {
  const refSets = {
    command: new Set(),
    task: new Set(),
    error: new Set(),
    workflow: new Set(),
    visual: new Set((visuals || []).map((v) => v.slug || v.id).filter(Boolean)),
    builder: new Set((builders || []).map((b) => b.command || b.slug).filter(Boolean)),
    practice: new Set(),
  };

  for (const rec of records) {
    if (rec.type === 'command') {
      refSets.command.add(rec.slug);
      const topic = (rec.frontmatter?.category || rec.folder || '').split('/')[0];
      if (topic) refSets.practice.add(topic);
    } else if (rec.type === 'task') refSets.task.add(rec.slug);
    else if (rec.type === 'error') refSets.error.add(rec.slug);
    else if (rec.type === 'workflow') refSets.workflow.add(rec.slug);
    else if (rec.type === 'category') refSets.practice.add(rec.slug);
  }
  return refSets;
}

export function validateAndBuildRoadmaps(contentDir, records = [], visuals = [], builders = []) {
  const roadmapsDir = path.join(contentDir, 'roadmaps');
  const failures = [];
  const warnings = [];
  const packs = [];
  const index = [];

  if (!fs.existsSync(roadmapsDir)) {
    return { failures, warnings, packs, index };
  }

  const refSets = collectRefSets(records, visuals, builders);
  const files = fs
    .readdirSync(roadmapsDir)
    .filter((f) => f.endsWith('.md'))
    .sort();

  for (const file of files) {
    const slug = file.replace(/\.md$/, '');
    const filePath = path.join(roadmapsDir, file);
    const { data, content } = parseFrontmatter(fs.readFileSync(filePath, 'utf8'));
    const roadmap = { slug, ...data, body: (content || '').trim() };

    const { errors, warnings: warns } = validateRoadmapRecord(roadmap, refSets);
    for (const e of errors) failures.push({ file: path.relative(contentDir, filePath), ...e });
    for (const w of warns) warnings.push({ file: path.relative(contentDir, filePath), ...w });

    if (errors.length === 0) {
      // Annotate each item with exists flag so UI hides dead optional links cleanly
      const enrichedNodes = (roadmap.nodes || []).map((n) => ({
        ...n,
        items: (n.items || []).map((it) => {
          const pool = refSets[it.type];
          const exists = pool instanceof Set ? pool.has(it.ref) : true;
          return { ...it, exists };
        }),
      }));
      const enriched = { ...roadmap, nodes: enrichedNodes };
      const layout = computeRoadmapLayout(enriched);
      const pack = { ...enriched, layout };
      packs.push(pack);

      const totalItems = enrichedNodes.reduce((sum, n) => sum + (n.items?.length || 0), 0);
      index.push({
        slug,
        title: roadmap.title,
        audience: roadmap.audience,
        level: roadmap.level,
        estimatedWeeks: roadmap.estimatedWeeks || 0,
        icon: roadmap.icon || 'server',
        summary: roadmap.summary || '',
        comingSoon: Boolean(roadmap.comingSoon),
        nodeCount: enrichedNodes.length,
        itemCount: totalItems,
      });
    }
  }

  return { failures, warnings, packs, index };
}
