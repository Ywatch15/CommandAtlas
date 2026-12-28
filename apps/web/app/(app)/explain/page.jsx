import TopNav from '@/components/layout/TopNav.jsx';
import Explain20Client from './Explain20Client.jsx';

export const metadata = {
  title: 'Explain Command 2.0 · CommandAtlas',
  description:
    'Paste a shell one-liner. Get a token-by-token breakdown, blast-radius score, and a safer rewrite — fully offline.',
};

export default function ExplainPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopNav />
      <div style={{ flex: 1, minWidth: 0 }}>
        <Explain20Client />
      </div>
    </div>
  );
}
