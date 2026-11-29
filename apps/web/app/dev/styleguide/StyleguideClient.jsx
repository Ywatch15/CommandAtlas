'use client';
import { useState } from 'react';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import Chip from '@/components/ui/Chip.jsx';
import Tag from '@/components/ui/Tag.jsx';
import Kbd from '@/components/ui/Kbd.jsx';
import Callout from '@/components/ui/Callout.jsx';
import TerminalBlock from '@/components/ui/TerminalBlock.jsx';
import ProgressRing from '@/components/ui/ProgressRing.jsx';
import PathProgressBar from '@/components/learning/PathProgressBar.jsx';
import SectionTOC from '@/components/ui/SectionTOC.jsx';
import Tabs from '@/components/ui/Tabs.jsx';
import SegmentedControl from '@/components/ui/SegmentedControl.jsx';
import Tooltip from '@/components/ui/Tooltip.jsx';
import { Toast, showToast } from '@/components/ui/Toast.jsx';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/Dialog.jsx';
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/Sheet.jsx';
import { Skeleton, SkeletonText, SkeletonCard } from '@/components/ui/Skeleton.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import SortFilterBar from '@/components/common/SortFilterBar.jsx';
import AccordionHeader from '@/components/common/AccordionHeader.jsx';

const TOC_ITEMS = [
  { id: 'sg-tokens', label: 'Tokens & Surfaces' },
  { id: 'sg-type', label: 'Type & Spacing' },
  { id: 'sg-motion', label: 'Motion Utilities' },
  { id: 'sg-badges', label: 'Badges, Chips & Tags' },
  { id: 'sg-controls', label: 'Tabs, Segmented & Sort' },
  { id: 'sg-overlays', label: 'Tooltip, Toast, Dialog & Sheet' },
  { id: 'sg-content', label: 'Terminal, Callouts & States' },
];

export default function StyleguideClient() {
  const [staggerKey, setStaggerKey] = useState(0);
  const [expandOpen, setExpandOpen] = useState(true);
  const [accordionOpen, setAccordionOpen] = useState(true);
  const [segSingle, setSegSingle] = useState('speed');
  const [sortBy, setSortBy] = useState('topic');
  const [selectedDiffs, setSelectedDiffs] = useState(() => new Set(['beginner']));
  const [tags, setTags] = useState(['posix', 'streaming', 'pipes']);
  const [progressValue, setProgressValue] = useState(65);

  const toggleDiff = (d) => {
    setSelectedDiffs((prev) => {
      const next = new Set(prev);
      if (next.has(d)) next.delete(d);
      else next.add(d);
      return next;
    });
  };

  return (
    <AppShell>
      <div className="w-full max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_240px] gap-8 items-start">
        <div className="min-w-0 flex flex-col gap-12">
          <header className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Badge variant="accent">DEV ONLY</Badge>
              <Tag variant="violet">Excluded from sitemap.xml</Tag>
            </div>
            <h1 className="font-display text-[28px] sm:text-[32px] lg:text-[40px] font-medium tracking-[-0.025em] leading-[1.15] text-text-primary">
              CommandAtlas Design System
            </h1>
            <p className="text-[15px] text-text-secondary max-w-[72ch]">
              Live verification surface for stepped-dark tokens, motion utilities, and every shared
              UI primitive across default, interactive, loading, and semantic states.
            </p>
          </header>

          {/* 1. Surfaces & Tokens */}
          <section id="sg-tokens" className="scroll-mt-20 flex flex-col gap-4">
            <h2 className="font-display text-[20px] font-medium text-text-primary">
              Tokens &amp; Surfaces
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { name: 'Recessed (L1)', css: 'var(--bg-recessed)', hex: '#050506' },
                { name: 'Canvas / Base (L2)', css: 'var(--bg-canvas)', hex: '#0b0b0c' },
                { name: 'Surface / Elevated (L3)', css: 'var(--bg-elevated)', hex: '#18181b' },
                { name: 'Hover / Hi (L4)', css: 'var(--bg-hover)', hex: '#222226' },
              ].map((s) => (
                <Card key={s.name} className="p-3 flex flex-col gap-2">
                  <div
                    className="h-12 rounded-sm border border-border-section shadow-[inset_0_1px_0_var(--surface-hi)]"
                    style={{ backgroundColor: s.css }}
                  />
                  <span className="text-[13px] font-medium text-text-primary">{s.name}</span>
                  <code className="text-[11.5px] font-mono text-text-muted">{s.hex}</code>
                </Card>
              ))}
            </div>
          </section>

          {/* 2. Type Scale, Spacing & Radius */}
          <section id="sg-type" className="scroll-mt-20 flex flex-col gap-4">
            <h2 className="font-display text-[20px] font-medium text-text-primary">
              Type Scale, Spacing &amp; Radius
            </h2>
            <Card className="p-5 flex flex-col gap-4">
              <div className="font-display text-[32px] sm:text-[40px] font-medium tracking-[-0.025em] leading-tight text-text-primary">
                Display 40 / 32 — Tight tracking
              </div>
              <div className="font-display text-[28px] font-medium text-text-primary">
                Heading 1 — 28px
              </div>
              <div className="font-display text-[20px] font-medium text-text-primary">
                Heading 2 — 20px
              </div>
              <p className="text-[16px] sm:text-[15px] text-text-secondary max-w-[72ch]">
                Body 15px desktop / 16px mobile — max prose measure 72ch for comfortable scanning.
              </p>
              <div className="text-[13px] text-text-muted">
                Small 13px — metadata &amp; captions
              </div>
              <code className="font-mono text-[13.5px] text-accent-primary">
                Mono 13.5px — grep -rn --color=auto &quot;pattern&quot; ./src
              </code>
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border-subtle">
                <div className="px-3 py-2 bg-recessed border border-border-section rounded-sm text-[12px]">
                  Radius sm (6px)
                </div>
                <div className="px-3 py-2 bg-recessed border border-border-section rounded-md text-[12px]">
                  Radius md (10px)
                </div>
                <div className="px-3 py-2 bg-recessed border border-border-section rounded-lg text-[12px]">
                  Radius lg (14px)
                </div>
              </div>
            </Card>
          </section>

          {/* 3. Motion Utilities */}
          <section id="sg-motion" className="scroll-mt-20 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h2 className="font-display text-[20px] font-medium text-text-primary">
                Motion Utilities
              </h2>
              <button
                type="button"
                onClick={() => setStaggerKey((k) => k + 1)}
                className="ca-press min-h-[36px] px-3 py-1 rounded-sm bg-elevated border border-border-subtle hover:border-border-section text-[12.5px] font-medium text-text-primary cursor-pointer"
              >
                Replay Stagger &amp; Reveal
              </button>
            </div>

            <div key={staggerKey} className="ca-stagger grid grid-cols-2 sm:grid-cols-4 gap-3">
              {['grep', 'awk', 'sed', 'find'].map((cmd) => (
                <Card key={cmd} interactive className="ca-press p-3 text-center">
                  <code className="font-mono text-[13.5px] text-accent-primary">{cmd}</code>
                </Card>
              ))}
            </div>

            <Card className="p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[13.5px] font-medium text-text-primary">
                  Grid-Row Expand (0fr → 1fr)
                </span>
                <button
                  type="button"
                  onClick={() => setExpandOpen((v) => !v)}
                  aria-expanded={expandOpen}
                  className="ca-press min-h-[36px] px-3 py-1 rounded-sm bg-recessed border border-border-subtle text-[12.5px] text-accent-primary cursor-pointer"
                >
                  {expandOpen ? 'Collapse' : 'Expand'}
                </button>
              </div>
              <div className="ca-expand" data-open={expandOpen ? 'true' : 'false'}>
                <div className="ca-expand-inner">
                  <p className="text-[13px] text-text-secondary pt-1">
                    Animates <code>grid-template-rows</code> from <code>0fr</code> to{' '}
                    <code>1fr</code> and inner opacity cleanly without height thrashing.
                  </p>
                </div>
              </div>
            </Card>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-3">
                <Skeleton className="h-6 w-40" />
                <SkeletonCard />
              </div>
              <Card className="p-4 flex flex-col gap-3 justify-between">
                <div className="flex items-center justify-between gap-3">
                  <ProgressRing value={progressValue} label="Mastery" />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setProgressValue((v) => Math.max(0, v - 20))}
                      className="ca-press px-2.5 py-1 rounded-sm bg-recessed border border-border-subtle text-[12px] cursor-pointer"
                    >
                      -20%
                    </button>
                    <button
                      type="button"
                      onClick={() => setProgressValue((v) => Math.min(100, v + 20))}
                      className="ca-press px-2.5 py-1 rounded-sm bg-recessed border border-border-subtle text-[12px] cursor-pointer"
                    >
                      +20%
                    </button>
                  </div>
                </div>
                <PathProgressBar completedCount={Math.round(progressValue / 20)} totalCount={5} />
              </Card>
            </div>
          </section>

          {/* 4. Badges, Chips, Tags & Kbd */}
          <section id="sg-badges" className="scroll-mt-20 flex flex-col gap-4">
            <h2 className="font-display text-[20px] font-medium text-text-primary">
              Badges, Chips, Tags &amp; Kbd
            </h2>
            <Card className="p-5 flex flex-col gap-4">
              <div className="flex flex-wrap gap-2 items-center">
                <Badge>default</Badge>
                <Badge variant="accent">accent</Badge>
                <Badge variant="beginner">beginner</Badge>
                <Badge variant="intermediate">intermediate</Badge>
                <Badge variant="advanced">advanced</Badge>
                <Badge variant="os">linux</Badge>
                <Badge variant="shell">bash</Badge>
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                <Chip mono>grep</Chip>
                <Chip onClick={() => {}} active mono>
                  active chip
                </Chip>
                <Chip onClick={() => {}}>interactive chip</Chip>
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                {tags.map((t) => (
                  <Tag
                    key={t}
                    variant="accent"
                    mono
                    onRemove={() => setTags((prev) => prev.filter((x) => x !== t))}
                  >
                    #{t}
                  </Tag>
                ))}
                {tags.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setTags(['posix', 'streaming', 'pipes'])}
                    className="text-[12px] text-accent-primary underline cursor-pointer"
                  >
                    Restore tags
                  </button>
                )}
                <Tag variant="success">verified</Tag>
                <Tag variant="warn">caution</Tag>
                <Tag variant="danger">destructive</Tag>
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                <Kbd>⌘K</Kbd>
                <Kbd size="md">Shift + ?</Kbd>
                <Kbd>Esc</Kbd>
                <Kbd>j</Kbd>
                <Kbd>k</Kbd>
              </div>
            </Card>
          </section>

          {/* 5. Tabs, SegmentedControl, SortFilterBar & AccordionHeader */}
          <section id="sg-controls" className="scroll-mt-20 flex flex-col gap-4">
            <h2 className="font-display text-[20px] font-medium text-text-primary">
              Tabs, Segmented Control &amp; Toolbars
            </h2>
            <Card className="p-5 flex flex-col gap-6">
              <Tabs
                items={[
                  {
                    id: 'overview',
                    label: 'Overview',
                    badge: 3,
                    content: (
                      <p className="text-[14px] text-text-secondary">
                        Sliding underline transforms via GPU translateX + scaleX.
                      </p>
                    ),
                  },
                  {
                    id: 'flags',
                    label: 'Flags',
                    badge: 14,
                    content: (
                      <p className="text-[14px] text-text-secondary">
                        ArrowLeft / ArrowRight / Home / End navigate between tabs cleanly.
                      </p>
                    ),
                  },
                  {
                    id: 'examples',
                    label: 'Examples',
                    content: (
                      <p className="text-[14px] text-text-secondary">
                        Tab panels fade in with 4px vertical lift and respect reduced motion.
                      </p>
                    ),
                  },
                ]}
              />

              <div className="flex flex-wrap items-center gap-4">
                <SegmentedControl
                  value={segSingle}
                  onChange={setSegSingle}
                  ariaLabel="Persona mode"
                  options={[
                    { value: 'guide', label: 'Guided' },
                    { value: 'speed', label: 'Speed' },
                    { value: 'dense', label: 'Dense' },
                    { value: 'locked', label: 'Disabled', disabled: true },
                  ]}
                />
              </div>

              <SortFilterBar
                sortBy={sortBy}
                onSortChange={setSortBy}
                selectedDifficulties={selectedDiffs}
                onToggleDifficulty={toggleDiff}
                onExpandAll={() => setAccordionOpen(true)}
                onCollapseAll={() => setAccordionOpen(false)}
                className="mb-0"
              />

              <div className="ca-card overflow-hidden">
                <AccordionHeader
                  title="git-rebase"
                  isOpen={accordionOpen}
                  onToggle={() => setAccordionOpen((v) => !v)}
                  rightContent={<Badge variant="intermediate">Intermediate</Badge>}
                />
                <div className="ca-expand" data-open={accordionOpen ? 'true' : 'false'}>
                  <div className="ca-expand-inner">
                    <div className="p-4 border-t border-border-subtle text-[13.5px] text-text-secondary">
                      Reapply commits on top of another base tip.
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </section>

          {/* 6. Tooltip, Toast, Dialog & Sheet */}
          <section id="sg-overlays" className="scroll-mt-20 flex flex-col gap-4">
            <h2 className="font-display text-[20px] font-medium text-text-primary">
              Tooltip, Toast, Dialog &amp; Sheet
            </h2>
            <Card className="p-5 flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-3">
                <Tooltip content="Shortcut: Press c to copy primary syntax">
                  <button
                    type="button"
                    className="ca-press min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-sm bg-recessed border border-border-subtle text-[13px] text-text-primary cursor-pointer"
                  >
                    Hover or Focus Tooltip
                  </button>
                </Tooltip>

                <button
                  type="button"
                  onClick={() =>
                    showToast({
                      title: 'Command pack synced',
                      description: 'Offline search index is ready.',
                      variant: 'success',
                    })
                  }
                  className="ca-press ca-btn-primary min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-sm text-[13px] font-medium cursor-pointer"
                >
                  Trigger Live Toast
                </button>

                <Dialog>
                  <DialogTrigger asChild>
                    <button
                      type="button"
                      className="ca-press min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-sm bg-elevated border border-border-section text-[13px] text-text-primary cursor-pointer"
                    >
                      Open Dialog
                    </button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Modal Dialog Primitive</DialogTitle>
                      <DialogDescription>
                        Accessible Radix focus trap, Esc dismissal, and dark stepped surfaces.
                      </DialogDescription>
                    </DialogHeader>
                    <SkeletonText lines={2} />
                  </DialogContent>
                </Dialog>

                <Sheet>
                  <SheetTrigger asChild>
                    <button
                      type="button"
                      className="ca-press min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-sm bg-elevated border border-border-section text-[13px] text-text-primary cursor-pointer"
                    >
                      Open Side Sheet
                    </button>
                  </SheetTrigger>
                  <SheetContent side="right">
                    <SheetHeader>
                      <SheetTitle>Inspector Sheet</SheetTitle>
                      <SheetDescription>
                        Slide-over drawer supporting right, left, and bottom edges.
                      </SheetDescription>
                    </SheetHeader>
                    <div className="flex flex-col gap-3">
                      <Callout variant="info">
                        Safe-area inset padding preserves clearance on mobile devices.
                      </Callout>
                    </div>
                  </SheetContent>
                </Sheet>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Toast title="Default toast" description="Subtle border + highlight" />
                <Toast title="Success toast" variant="success" description="Saved to IndexedDB" />
                <Toast title="Warning toast" variant="warn" description="Offline mode active" />
              </div>
            </Card>
          </section>

          {/* 7. Terminal, Callouts & EmptyState */}
          <section id="sg-content" className="scroll-mt-20 flex flex-col gap-4">
            <h2 className="font-display text-[20px] font-medium text-text-primary">
              TerminalBlock, Callouts &amp; EmptyState
            </h2>
            <TerminalBlock
              title="grep — usage"
              code={
                '# Search recursively ignoring node_modules\ngrep -rn --exclude-dir=node_modules "TODO" ./apps'
              }
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Callout variant="info">Prefer ripgrep or bounded directory exclusions.</Callout>
              <Callout variant="warn">Large binary files may stall unindexed scans.</Callout>
              <Callout variant="danger">Never pipe untrusted remote scripts to sh.</Callout>
            </div>
            <EmptyState
              title="No matching entries"
              message="Clear active filters or browse another topic pack."
              actionLabel="Browse Categories"
              href="/categories"
            />
          </section>
        </div>

        <aside className="hidden lg:block sticky top-6 self-start">
          <Card className="p-4">
            <SectionTOC items={TOC_ITEMS} title="Styleguide Sections" />
          </Card>
        </aside>
      </div>
    </AppShell>
  );
}
