import { notFound } from 'next/navigation';
import { getQuizById, loadAcademyData } from '@/lib/academy/data.js';
import QuizRunnerClient from './QuizRunnerClient.jsx';

export function generateStaticParams() {
  const data = loadAcademyData();
  return (data.quizzes || []).map((q) => ({ id: q.id.split('/') }));
}

export default function QuizPage({ params }) {
  const rawId = Array.isArray(params.id) ? params.id.join('/') : params.id;
  const quiz = getQuizById(rawId);
  if (!quiz) notFound();
  return <QuizRunnerClient quiz={quiz} />;
}
