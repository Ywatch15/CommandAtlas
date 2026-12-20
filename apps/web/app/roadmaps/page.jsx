import AppShell from '@/components/layout/AppShell.jsx';
import RoleSkillTree from '@/components/RoleSkillTree.jsx';

export const metadata = {
  title: 'Role Skill Trees & Roadmaps | CommandAtlas',
  description: 'Interactive prerequisite skill trees for Backend SDE and DevOps/SRE tracks.',
};

export default function RoadmapsPage() {
  return (
    <AppShell>
      <div className="w-full max-w-[1040px] mx-auto pb-10">
        <RoleSkillTree />
      </div>
    </AppShell>
  );
}
