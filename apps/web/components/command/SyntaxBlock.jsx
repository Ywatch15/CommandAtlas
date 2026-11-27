'use client';
import TerminalBlock from '@/components/ui/TerminalBlock.jsx';

export default function SyntaxBlock({
  code,
  language = 'bash',
  title = 'Syntax',
  isPrimary = false,
}) {
  return (
    <TerminalBlock
      code={code}
      language={language}
      title={title}
      isPrimary={isPrimary}
      className="my-4"
    />
  );
}
