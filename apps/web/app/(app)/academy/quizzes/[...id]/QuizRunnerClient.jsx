'use client';
import { useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Callout from '@/components/ui/Callout.jsx';
import { recordLocalQuizScore } from '@/lib/academy/store.js';
import { gradeQuiz, isQuestionCorrect } from '@commandatlas/shared/academy.js';

export default function QuizRunnerClient({ quiz }) {
  const [questionPool, setQuestionPool] = useState(quiz.questions || []);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [revealed, setRevealed] = useState(false);
  const [summary, setSummary] = useState(null);

  const current = questionPool[index];
  const currentAnswer = current ? answers[current.id] : undefined;

  function selectOption(optIdx) {
    if (!current || revealed) return;
    if (current.type === 'multi') {
      const prev = Array.isArray(currentAnswer) ? currentAnswer : [];
      const next = prev.includes(optIdx) ? prev.filter((i) => i !== optIdx) : [...prev, optIdx];
      setAnswers((a) => ({ ...a, [current.id]: next }));
    } else {
      setAnswers((a) => ({ ...a, [current.id]: optIdx }));
    }
  }

  function handleCheck() {
    if (currentAnswer === undefined) return;
    setRevealed(true);
  }

  async function handleNext() {
    if (index + 1 < questionPool.length) {
      setIndex((i) => i + 1);
      setRevealed(false);
      return;
    }
    const graded = gradeQuiz(quiz, answers);
    await recordLocalQuizScore(quiz.id, graded.score);
    setSummary(graded);
  }

  function handleRetryWrong() {
    if (!summary) return;
    const wrongSet = new Set(summary.wrongIds);
    const subset = (quiz.questions || []).filter((q) => wrongSet.has(q.id));
    if (subset.length === 0) return;
    setQuestionPool(subset);
    setIndex(0);
    setRevealed(false);
    setSummary(null);
  }

  if (summary) {
    return (
      <AppShell>
        <div className="w-full max-w-[760px] mx-auto py-8 space-y-6">
          <Card className="p-6 space-y-3">
            <p className="text-[11px] uppercase tracking-wider text-accent-primary">Quiz results</p>
            <h1 className="font-display text-[26px] font-medium text-text-primary">{quiz.title}</h1>
            <p className="text-lg font-semibold text-text-primary">
              {summary.score}% ({summary.correct}/{summary.total}) —{' '}
              {summary.passed ? 'Passed' : `Need ${quiz.passMark}% to pass`}
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {summary.wrongIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleRetryWrong}
                  className="ca-btn-primary px-4 py-2 rounded-[var(--radius-sm)] text-sm font-medium cursor-pointer"
                >
                  Retry wrong questions ({summary.wrongIds.length})
                </button>
              )}
              <Link
                href="/academy"
                className="px-4 py-2 rounded-[var(--radius-sm)] border border-border-subtle text-sm no-underline text-text-primary"
              >
                Back to Academy
              </Link>
            </div>
          </Card>

          <Card className="p-6 space-y-3">
            <h2 className="text-[16px] font-semibold text-text-primary">Review links</h2>
            <ul className="space-y-2 text-sm">
              {summary.results.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {r.correct ? '✓' : '✗'} {r.id}: {r.explain}
                  </span>
                  {r.commandRef && (
                    <Link
                      href={`/command/${r.commandRef}`}
                      className="text-accent-primary hover:underline shrink-0"
                    >
                      Review {r.commandRef} &rarr;
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </AppShell>
    );
  }

  const isCorrect = current && revealed ? isQuestionCorrect(current, currentAnswer) : false;

  return (
    <AppShell>
      <div className="w-full max-w-[760px] mx-auto py-8 space-y-5">
        <div className="flex items-center justify-between text-xs text-text-muted">
          <span>{quiz.title}</span>
          <span>
            Question {index + 1} of {questionPool.length}
          </span>
        </div>

        <Card className="p-6 space-y-4">
          <span className="text-[10px] uppercase tracking-wider text-accent-primary">
            {current?.type}
          </span>
          <h1 className="text-[18px] font-semibold text-text-primary">{current?.prompt}</h1>

          {current?.code && (
            <pre className="p-3 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-xs overflow-x-auto">
              {current.code}
            </pre>
          )}

          <div className="space-y-2">
            {(current?.options || []).map((opt, optIdx) => {
              const selected =
                current.type === 'multi'
                  ? Array.isArray(currentAnswer) && currentAnswer.includes(optIdx)
                  : currentAnswer === optIdx;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => selectOption(optIdx)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-[var(--radius-sm)] border text-sm cursor-pointer ${
                    selected
                      ? 'border-accent-primary bg-accent-primary/10 text-text-primary'
                      : 'border-border-subtle bg-recessed text-text-secondary'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {revealed && (
            <Callout variant={isCorrect ? 'info' : 'danger'}>
              <strong>{isCorrect ? 'Correct.' : 'Not quite.'}</strong> {current.explain}{' '}
              {current.commandRef && (
                <Link href={`/command/${current.commandRef}`} className="underline">
                  Review {current.commandRef}
                </Link>
              )}
            </Callout>
          )}

          <div className="flex justify-end gap-2 pt-2">
            {!revealed ? (
              <button
                type="button"
                disabled={
                  currentAnswer === undefined ||
                  (Array.isArray(currentAnswer) && currentAnswer.length === 0)
                }
                onClick={handleCheck}
                className="ca-btn-primary px-4 py-2 rounded-[var(--radius-sm)] text-sm font-medium cursor-pointer disabled:opacity-50"
              >
                Check answer
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="ca-btn-primary px-4 py-2 rounded-[var(--radius-sm)] text-sm font-medium cursor-pointer"
              >
                {index + 1 < questionPool.length ? 'Next question →' : 'View results'}
              </button>
            )}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
