import AppShell from '@/components/layout/AppShell.jsx';
import SshTunnelSimulator from '@/sandboxes/SshTunnelSimulator.jsx';

export const metadata = {
  title: 'SSH Tunnel Simulator | CommandAtlas Sandboxes',
  description: 'Interactive SVG topology simulator for SSH -L, -R, and -D port forwarding.',
};

export default function SshTunnelPage() {
  return (
    <AppShell>
      <div className="w-full max-w-[1040px] mx-auto pb-10">
        <SshTunnelSimulator />
      </div>
    </AppShell>
  );
}
