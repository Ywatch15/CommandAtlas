import TopNav from '@/components/layout/TopNav.jsx';
import SystemDesignLab from '../../src/system-design/SystemDesignLab.jsx';
import ShareSystemDesignBar from './ShareSystemDesignBar.jsx';

export const metadata = {
  title: 'System Design Lab · CommandAtlas',
  description:
    '30 interactive system-design blueprints (#01–#30) with traffic ramps, failure injection, quizzes, and CommandAtlas-grounded runbooks.',
};

export default function SystemDesignPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopNav />
      <ShareSystemDesignBar />
      <div style={{ flex: 1, minWidth: 0 }}>
        <SystemDesignLab />
      </div>
    </div>
  );
}
