import { getAllCategories, getAllCommands } from '@/lib/content.js';
import {
  parseBodySections,
  parseInterviewQuestions,
  parsePracticeProblems,
} from '@/lib/markdown.js';
import ReviewDeckClient from './ReviewDeckClient.jsx';

export const metadata = {
  title: 'Review Deck — CommandAtlas',
  description:
    'Spaced-repetition flashcards (SM-2) from CLI Interview Q&A and Practice problems, 100% offline.',
};

export default async function ReviewPage() {
  const [commands, categories] = await Promise.all([getAllCommands(), getAllCategories()]);

  const catalogCards = [];
  for (const cmd of commands) {
    const deck = (cmd.frontmatter?.category || cmd.category || 'general').split('/')[0];
    const sections = parseBodySections(cmd.body || '');

    const iqPairs = parseInterviewQuestions(sections['Interview Questions'] || '');
    iqPairs.forEach((pair, idx) => {
      catalogCards.push({
        id: `${cmd.slug}:${idx}`,
        front: pair.question,
        back: pair.answer,
        deck,
        sourceType: 'interview',
        sourceSlug: cmd.slug,
      });
    });

    const problems = parsePracticeProblems(sections['Practice Problems'] || '');
    problems.forEach((prob, idx) => {
      if (!prob.problem || !prob.solution) return;
      catalogCards.push({
        id: `${cmd.slug}:p:${idx}`,
        front: prob.problem,
        back: prob.solution,
        deck,
        sourceType: 'practice',
        sourceSlug: cmd.slug,
      });
    });
  }

  return <ReviewDeckClient catalogCards={catalogCards} categories={categories} />;
}
