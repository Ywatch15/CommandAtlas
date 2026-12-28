import TopNav from '@/components/layout/TopNav.jsx';
import WarRoomView from '../../src/war-room/WarRoomView.jsx';

export const metadata = {
  title: 'Production Is Down — Incident War-Room · CommandAtlas',
  description:
    'Playable SRE terminal game: diagnose, isolate, fix and verify six production incidents, then export a shareable PNG postmortem card.',
};

export default function WarRoomPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopNav />
      <div style={{ flex: 1, minWidth: 0 }}>
        <WarRoomView />
      </div>
    </div>
  );
}
