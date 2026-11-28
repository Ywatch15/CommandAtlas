import AppShell from '@/components/layout/AppShell.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';

export const metadata = {
  title: 'Page Not Found (404) — CommandAtlas',
  robots: { index: false, follow: false },
};

export default function NotFoundPage() {
  return (
    <AppShell>
      <div className="w-full max-w-[680px] mx-auto py-10 sm:py-16">
        <EmptyState
          code="HTTP 404 · ENOENT"
          title="Command or Page Not Found"
          message="The requested route does not exist in the CommandAtlas static corpus. Search by command name or browse categories offline."
          actionLabel="Return Home"
          href="/"
          secondaryActionLabel="Search Commands"
          secondaryHref="/search"
        />
      </div>
    </AppShell>
  );
}
