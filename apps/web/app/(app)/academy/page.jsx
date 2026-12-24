import { loadAcademyData } from '@/lib/academy/data.js';
import AcademyClient from './AcademyClient.jsx';

export const metadata = {
  title: 'Academy | CommandAtlas',
  description:
    'Structured CLI tracks, ordered practice sheets, deterministic quizzes, and course completion certificates.',
};

export default function AcademyPage() {
  const data = loadAcademyData();
  return (
    <AcademyClient
      courses={data.courses || []}
      sheets={data.sheets || []}
      quizzes={data.quizzes || []}
    />
  );
}
